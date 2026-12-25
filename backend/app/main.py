"""SEE AI backend: a small FastAPI server around the local vision model."""
import json
from contextlib import asynccontextmanager

from fastapi import FastAPI, File, Form, HTTPException, UploadFile, WebSocket, WebSocketDisconnect
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware

from .mirage_service import ImageError, service
from .tasks import LIVE_TASKS, TASKS

MAX_UPLOAD_BYTES = 25 * 1024 * 1024
MAX_FRAME_BYTES = 4 * 1024 * 1024


@asynccontextmanager
async def lifespan(_app: FastAPI):
    service.load()  # load the model once, at startup
    yield


app = FastAPI(title="SEE AI", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health():
    return {
        "ok": service.ready,
        "error": service.load_error,
        "tasks": {key: spec["label"] for key, spec in TASKS.items()},
        "live_tasks": list(LIVE_TASKS),
    }


@app.post("/api/analyze")
def analyze(task: str = Form(...), file: UploadFile = File(...)):
    # Plain `def` so FastAPI runs inference in a worker thread and the server stays responsive.
    if task not in TASKS:
        raise HTTPException(400, f"Unknown task '{task}'. Use one of: {', '.join(TASKS)}.")
    data = file.file.read(MAX_UPLOAD_BYTES + 1)
    if not data:
        raise HTTPException(400, "The uploaded file is empty.")
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(413, "Image is larger than 25 MB.")
    try:
        return service.analyze(data, task)
    except ImageError as exc:
        raise HTTPException(400, str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(503, str(exc)) from exc
    except Exception as exc:  # unexpected model error: report it, don't crash
        raise HTTPException(500, f"Analysis failed: {exc}") from exc


@app.websocket("/api/live")
async def live(ws: WebSocket):
    """Live mode.

    The browser sends a text message {"task": "detect" | "segment" | "ocr"} to choose the
    feature, then JPEG frames as binary messages. It sends the next frame only after it
    gets the answer to the previous one, so frames never pile up and every answer is
    about the most recent picture.
    """
    await ws.accept()
    task = "detect"
    try:
        while True:
            msg = await ws.receive()
            if msg["type"] == "websocket.disconnect":
                break
            if msg.get("text") is not None:
                try:
                    wanted = json.loads(msg["text"]).get("task")
                except (ValueError, AttributeError):
                    wanted = None
                if wanted in LIVE_TASKS:
                    task = wanted
                    await ws.send_json({"type": "config", "task": task})
                else:
                    await ws.send_json({"type": "error", "message": f"Unknown live task: {wanted}"})
                continue
            frame = msg.get("bytes")
            if not frame or len(frame) > MAX_FRAME_BYTES:
                await ws.send_json({"type": "error", "message": "Empty or oversized frame."})
                continue
            try:
                out = await run_in_threadpool(service.analyze_frame, frame, task)
                await ws.send_json({"type": "result", **out})
            except (ImageError, RuntimeError) as exc:
                await ws.send_json({"type": "error", "message": str(exc)})
            except Exception as exc:
                await ws.send_json({"type": "error", "message": f"Analysis failed: {exc}"})
    except WebSocketDisconnect:
        pass

# SEE AI: real-time computer vision that runs on your own computer

Point a camera at something, or drop in a photo, and SEE AI tells you what it sees.
It is built on **Mirage**, a small vision model by Cactus Compute, and runs locally with
**no cloud AI API, no API key and no image uploads**.

## What it can do

| Feature | Live camera | Photo | What you get |
|---|:---:|:---:|---|
| **Objects** | ✅ | ✅ | Names, boxes and confidence scores |
| **Outlines** | ✅ | ✅ | The shape of each object (segmentation) |
| **Text** | ✅ | ✅ | Reads visible Latin-script text (OCR) |
| **Scene** | – | ✅ | Setting, regions, and how objects relate to each other |

Live mode also has a camera picker, a confidence slider, mirroring, annotated snapshots, a list of
everything seen this session, and **Deep analyse**, which sends the current frame to Photo mode.

## Get started (Windows)

You need:

- [Python](https://www.python.org/downloads/) **3.11 or newer** (tick "Add Python to PATH" when installing)
- [Node.js](https://nodejs.org/) **20.19+ or 22.12+**
- Chrome or Edge, and a webcam for Live mode

1. **Download this repo:** click **Code → Download ZIP** and extract it, or use `git clone`.
2. **Double-click `start-backend.bat`.** Wait for `Application startup complete`.
3. **Double-click `start-frontend.bat`.** Leave both windows open.
4. **Open http://localhost:5173** and allow camera access.

The first start needs internet: it installs the packages and downloads the model weights (about 22 MB).
Later starts are much quicker. Close both windows to stop the app.

<details>
<summary><b>macOS / Linux (manual setup, not tested)</b></summary>

Terminal 1:

```bash
cd backend
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
CACTUS_TELEMETRY=0 .venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Terminal 2:

```bash
cd frontend
npm install
npm run dev
```

</details>

## How to use it

**Live mode**

1. Click **Start live view**.
2. Switch between **Objects**, **Outlines** and **Text**.
3. Raise **Min confidence** to hide uncertain guesses, or lower it to see more.
4. Save a snapshot, or click **Deep analyse** to study the current frame in Photo mode.

**Photo mode**

1. Drop in a photo, browse for one, or paste it with `Ctrl+V`.
2. Choose **Objects**, **Text**, **Outlines** or **Scene**.

**Using a real camera as a webcam:** many cameras can stream over USB, either directly or through the
maker's webcam software. Connect it, press the refresh button beside **Camera**, and select it.

## How I made it

1. **Tested the model first.** A small script, `backend/stage1_test.py`, runs Mirage on one photo and
   prints its raw output, so I could see exactly what it returns.
2. **Built a local server.** A FastAPI backend loads Mirage once and maps each feature to the model
   options it needs.
3. **Built the interface.** A React app draws the boxes, outlines and text on a canvas over the image.
4. **Made it live.** The browser streams camera frames to the backend over a WebSocket.

```text
Camera / photo  →  React app  →  FastAPI server  →  Mirage model
                       ↑                                 │
                       └──── boxes, outlines, text ──────┘
                    (all on your own computer)
```

**Why live mode feels smooth:** the model took roughly 1–2 seconds per frame on my laptop's CPU, so your
speed will vary. The browser sends a new 640px frame only after the last answer arrives, so frames never
queue up. The video keeps playing at full speed while the boxes glide between updates.

**Built with:** Mirage, Python, FastAPI, Uvicorn, Pillow, React, Vite, WebSocket and Canvas.

## For developers

```text
backend/
  app/main.py             API routes and the live WebSocket
  app/mirage_service.py   Loads Mirage and runs it on images
  app/tasks.py            Maps each feature to Mirage options
  stage1_test.py          Tests the model without the interface
frontend/src/
  live/                   Camera, frame streaming and box tracking
  photo/                  Photo analysis screen
  lib/                    API calls and canvas drawing
  components/             Shared interface and result cards
```

| Endpoint | Purpose |
|---|---|
| `GET /api/health` | Is the model ready? |
| `POST /api/analyze` | Analyse one image (`file`, plus `task`: `detect`, `ocr`, `segment` or `scene`) |
| `WebSocket /api/live` | Analyse camera frames |

Boxes are `[x1, y1, x2, y2]` on a **0–1000 scale** relative to the image size.

To see Mirage's raw output for your own photo, run `start-backend.bat` once, then:

```bat
backend\.venv\Scripts\python.exe backend\stage1_test.py "path\to\photo.jpg"
```

## Privacy

- Images and camera frames are processed on your computer and are not uploaded.
- The backend listens only on `127.0.0.1`, so other devices cannot reach it.
- The model package's usage telemetry is switched off by default.

## Limits

- It can miss things or get them wrong. Don't rely on it for safety, medical or security decisions.
- Text reading supports Latin script only.
- Speed depends on your computer.

## Troubleshooting

| Problem | Fix |
|---|---|
| **Engine offline** | Start `start-backend.bat` and wait for `Application startup complete` |
| **Engine failed to load** | Check your internet connection, then restart the backend (the first run downloads the model) |
| **Camera is busy** | Close Zoom, Teams, OBS or any other app using the camera |
| **Camera permission blocked** | Allow the camera from the icon in the browser's address bar |
| **`python` or `npm` not recognised** | Install Python or Node.js, then open a new window |

## Credits

- **Vision model:** [Mirage](https://huggingface.co/Cactus-Compute/mirage) by
  [Cactus Compute](https://cactuscompute.com), run through the Apache-2.0
  [`cactus-compute`](https://github.com/cactus-compute/cactus) package
- **Backend:** [FastAPI](https://fastapi.tiangolo.com/), [Uvicorn](https://uvicorn.dev/) and
  [Pillow](https://python-pillow.org/)
- **Frontend:** [React](https://react.dev/) and [Vite](https://vite.dev/)
- **Fonts:** Inter, Space Grotesk and JetBrains Mono, through [Fontsource](https://fontsource.org/)
- **App made by:** [@ojhaverse](https://github.com/ojhaverse)

This is an independent project and is not affiliated with Cactus Compute.

## License

The app code in this repo is released under the [MIT License](LICENSE).

**Mirage is not my work and is not covered by that license.** The model and the `cactus-compute` package
belong to Cactus Compute. They are not included in this repo; they are downloaded when you run the app.
They, and the other libraries and fonts listed above, keep their own licenses.

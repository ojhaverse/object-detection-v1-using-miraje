"""Stage 1: load Mirage locally and analyse one photo. Prints the raw output."""
import json
import os
import sys
import time

# Turn off the package's anonymous usage counters (nothing about images is sent either way).
os.environ.setdefault("CACTUS_TELEMETRY", "0")

import cactus

image = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), "..", "samples", "street.jpg")

print(f"cactus-compute {cactus.__version__}")
t = time.perf_counter()
vision = cactus.Mirage()  # first run downloads the engine + weights into ~/.cache/cactus
print(f"Mirage loaded from {vision.weights} in {time.perf_counter() - t:.1f}s")

t = time.perf_counter()
result = vision.describe(image, fields=["bbox", "score", "mask"], mask_format="polygons")
print(f"Inference took {time.perf_counter() - t:.2f}s\n")
print(json.dumps(result, indent=2, ensure_ascii=False))

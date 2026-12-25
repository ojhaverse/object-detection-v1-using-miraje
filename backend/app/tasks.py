"""SEE AI features, each mapped to real options of Mirage.describe().

Valid option names were checked against cactus-compute 4.4.1:
  sections: scene, objects, regions, text, relations, events, reasoning
  fields:   bbox, score, mask, position, description, count
  mask_format: largest, merged, polygons, bitmap
"""

# Photo mode: the four full features.
TASKS = {
    "detect": {
        "label": "Object Detection",
        "options": {"sections": ["objects"], "fields": ["bbox", "score", "position"]},
    },
    "ocr": {
        "label": "Text Reading",
        "options": {"sections": ["text"], "fields": ["bbox", "score"]},
    },
    "segment": {
        "label": "Segmentation",
        "options": {
            "sections": ["objects"],
            "fields": ["bbox", "score", "mask"],
            "mask_format": "polygons",
        },
    },
    "scene": {
        "label": "Scene Understanding",
        "options": {
            "sections": ["scene", "objects", "regions", "relations", "events", "reasoning"],
            "fields": ["bbox", "position", "description", "count"],
        },
    },
}

# Live mode: the lightest option sets, run on every camera frame.
LIVE_TASKS = {
    "detect": {"sections": ["objects"], "fields": ["bbox", "score"]},
    "segment": {"sections": ["objects"], "fields": ["bbox", "score", "mask"], "mask_format": "polygons"},
    "ocr": {"sections": ["text"], "fields": ["bbox", "score"]},
}

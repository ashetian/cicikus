#!/usr/bin/env python3
"""
Generate a real 3D clay/toy budgie (.glb) using NVIDIA NIM microsoft/trellis API.
Reads NVIDIA_API_KEY from .env or environment variables.
Saves the resulting GLB mesh to public/models/budgie.glb.
"""

import base64
import io
import os
import sys
from pathlib import Path

import requests
from PIL import Image

PROJECT_ROOT = Path(__file__).resolve().parent.parent
ENV_FILE = PROJECT_ROOT / ".env"
REF_IMAGE = PROJECT_ROOT / "public" / "ref_budgie.png"
OUT_GLB = PROJECT_ROOT / "public" / "models" / "budgie.glb"

NIM_TRELLIS_URL = "https://ai.api.nvidia.com/v1/genai/microsoft/trellis"


def load_api_key() -> str:
    key = os.environ.get("NVIDIA_API_KEY", "").strip()
    if key:
        return key
    if ENV_FILE.exists():
        for raw_line in ENV_FILE.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            if k.strip() == "NVIDIA_API_KEY":
                val = v.strip().strip('"').strip("'")
                if val:
                    return val
    return ""


def call_trellis(api_key: str, payload: dict, label: str) -> bytes | None:
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Accept": "application/json",
        "Content-Type": "application/json",
    }
    print(f"[NIM TRELLIS] Requesting 3D model ({label})...")
    resp = requests.post(NIM_TRELLIS_URL, headers=headers, json=payload, timeout=120)
    print(f"[NIM TRELLIS] HTTP {resp.status_code}")
    if resp.status_code != 200:
        print(f"[NIM TRELLIS] Error body: {resp.text[:300]}")
        return None
    data = resp.json()
    artifacts = data.get("artifacts") or []
    if not artifacts:
        print(f"[NIM TRELLIS] Empty artifacts. Full response: {str(data)[:300]}")
        return None
    art = artifacts[0]
    b64 = art.get("base64") or art.get("glb") or art.get("data")
    if not b64:
        print(f"[NIM TRELLIS] Unexpected artifact keys: {list(art.keys())}")
        return None
    glb_bytes = base64.b64decode(b64)
    print(f"[NIM TRELLIS] Received GLB: {len(glb_bytes) / 1024:.1f} KB")
    return glb_bytes


def main() -> None:
    api_key = load_api_key()
    if not api_key:
        print("ERROR: NVIDIA_API_KEY not found in .env or environment.", file=sys.stderr)
        sys.exit(1)

    OUT_GLB.parent.mkdir(parents=True, exist_ok=True)

    glb_bytes = call_trellis(
        api_key,
        {
            "prompt": (
                "Cute chubby 3D clay toy art sky-blue and white budgie parakeet figurine "
                "with big glossy black eyes, tiny yellow beak, soft matte polymer clay texture, "
                "standing upright, designer vinyl toy"
            ),
        },
        label="text-to-3D clay budgie",
    )

    if not glb_bytes:
        print("ERROR: Failed to generate GLB from NVIDIA NIM Trellis.", file=sys.stderr)
        sys.exit(1)

    OUT_GLB.write_bytes(glb_bytes)
    print(f"[DONE] Saved 3D budgie model -> {OUT_GLB} ({len(glb_bytes) / 1024:.1f} KB)")


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""
NVIDIA NIM API (FLUX.1-schnell) + RMBG-1.4 + FFmpeg Ping-Pong Video Pipeline.
Generates 5 distinct 3D clay/toy art budgie action keyframes directly via
NVIDIA NIM (`https://ai.api.nvidia.com/v1/genai/black-forest-labs/flux.1-schnell`),
isolates each clay figurine cleanly onto exact #F4F1EA cream background using
RMBG-1.4, and renders silky-smooth 512x512 24fps seamless ping-pong loops
(.mp4 H.264 + .webm VP9) into public/videos/.
"""

import base64
import concurrent.futures
import io
import math
import os
import subprocess
import sys
import tempfile
from pathlib import Path

import cv2
import numpy as np
import requests
import torch
from PIL import Image, ImageDraw, ImageFilter
from torchvision import transforms
from transformers import AutoModelForImageSegmentation

PROJECT_ROOT = Path(__file__).resolve().parent.parent
REF_IMAGE = PROJECT_ROOT / "public" / "ref_budgie.png"
NIM_RAW_DIR = PROJECT_ROOT / "public" / "nim_keyframes"
OUT_DIR = PROJECT_ROOT / "public" / "videos"
ENV_FILE = PROJECT_ROOT / ".env"

BG_HEX = "#F4F1EA"
BG_RGB = (244, 241, 234)

NIM_FLUX_SCHNELL_URL = "https://ai.api.nvidia.com/v1/genai/black-forest-labs/flux.1-schnell"

BASE_STYLE = (
    "Cute chubby 3D clay toy art sky-blue and white budgie parakeet figurine "
    "with big glossy black eyes and tiny yellow beak, soft matte polymer clay "
    "texture, designer vinyl toy, centered full body on a completely plain solid "
    "flat pastel cream background #F4F1EA, soft studio lighting, no text, no frame"
)

ACTIONS = {
    "idle": (
        f"{BASE_STYLE}, tilting its head curiously to the side with puffed chest "
        "feathers, adorable calm expression"
    ),
    "dj_headbang": (
        f"{BASE_STYLE}, wearing chunky lime-green DJ headphones on its head, "
        "bouncing joyfully with tiny wings raised up in a techno dance pose"
    ),
    "millet_frenzy": (
        f"{BASE_STYLE}, leaning eagerly forward and downward with wide joyful "
        "eyes pecking happily at tiny golden millet seeds on the ground"
    ),
    "mirror_kiss": (
        f"{BASE_STYLE}, leaning super close forward right into the camera lens "
        "with huge dilated adorable eyes, playful loving expression"
    ),
    "puff_shock": (
        f"{BASE_STYLE}, hilariously shocked gasp with giant wide eyes, puffed up "
        "into an oversized super round fluffy balloon ball shape"
    ),
}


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


def generate_nim_keyframe(api_key: str, action: str, prompt: str, out_path: Path) -> bool:
    """Call NVIDIA NIM FLUX.1-schnell to generate a 768x768 3D clay budgie keyframe."""
    if not api_key:
        return False

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Accept": "application/json",
        "Content-Type": "application/json",
    }
    payload = {
        "prompt": prompt,
        "width": 768,
        "height": 768,
        "steps": 4,
    }

    for attempt in range(2):
        try:
            print(f"  [NIM FLUX] Generating '{action}' (attempt {attempt + 1})...")
            resp = requests.post(
                NIM_FLUX_SCHNELL_URL,
                headers=headers,
                json=payload,
                timeout=90,
            )
            if resp.status_code != 200:
                print(f"  [NIM FLUX] HTTP {resp.status_code} for '{action}': {resp.text[:200]}")
                continue
            data = resp.json()
            img_b64 = data.get("image") or (data.get("artifacts", [{}])[0].get("base64"))
            if not img_b64:
                print(f"  [NIM FLUX] Missing image payload for '{action}'.")
                continue
            raw_bytes = base64.b64decode(img_b64)
            img = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
            img.save(out_path, "PNG")
            print(f"  [NIM FLUX] Success! Saved {out_path.name} ({img.size[0]}x{img.size[1]})")
            return True
        except Exception as exc:
            print(f"  [NIM FLUX] Error for '{action}': {exc}")
    return False


class BudgieSegmenter:
    def __init__(self) -> None:
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        print(f"[RMBG] Loading local RMBG-1.4 on {self.device}...")
        self.model = (
            AutoModelForImageSegmentation.from_pretrained(
                "briaai/RMBG-1.4", trust_remote_code=True
            )
            .to(self.device)
            .eval()
        )
        self.tf = transforms.Compose(
            [
                transforms.Resize((1024, 1024)),
                transforms.ToTensor(),
                transforms.Normalize([0.5, 0.5, 0.5], [1.0, 1.0, 1.0]),
            ]
        )

    def isolate(self, img_path: Path) -> Image.Image:
        img = Image.open(img_path).convert("RGB")
        inp = self.tf(img).unsqueeze(0).to(self.device)
        with torch.no_grad():
            res = self.model(inp)
            out = res[0][0] if isinstance(res, (list, tuple)) else res
            while isinstance(out, (list, tuple)):
                out = out[0]
            pred = out[0].squeeze().float().cpu()
            pred = (pred - pred.min()) / (pred.max() - pred.min() + 1e-8)

        mask_pil = transforms.ToPILImage()(pred).resize(img.size, Image.Resampling.LANCZOS)
        mask_arr = np.clip((np.array(mask_pil).astype(np.float32) / 255.0 - 0.18) / 0.72, 0.0, 1.0)
        alpha_u8 = (mask_arr * 255).astype(np.uint8)
        mask_clean = Image.fromarray(alpha_u8, mode="L").filter(ImageFilter.GaussianBlur(0.5))

        rgba = img.convert("RGBA")
        rgba.putalpha(mask_clean)
        bbox = mask_clean.point(lambda p: 255 if p > 50 else 0).getbbox()
        return rgba.crop(bbox) if bbox else rgba

    def close(self) -> None:
        del self.model
        if torch.cuda.is_available():
            torch.cuda.empty_cache()


def save_studio_still(bird_crop: Image.Image, out_path: Path) -> None:
    """Save a crisp 512x512 studio still on exact #F4F1EA background."""
    size = 512
    target = int(size * 0.74)
    bw, bh = bird_crop.size
    scale = min(target / bw, target / bh)
    nw, nh = int(bw * scale), int(bh * scale)
    resized = bird_crop.resize((nw, nh), Image.Resampling.LANCZOS)

    canvas = Image.new("RGBA", (size, size), (*BG_RGB, 255))
    shadow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    sdraw = ImageDraw.Draw(shadow)
    ox = (size - nw) // 2
    oy = (size - nh) // 2 + 8
    sw = int(nw * 0.54)
    sh = 22
    sdraw.ellipse(
        [(size - sw) // 2, oy + nh - 16, (size + sw) // 2, oy + nh - 16 + sh],
        fill=(20, 20, 19, 30),
    )
    shadow = shadow.filter(ImageFilter.GaussianBlur(10))
    canvas = Image.alpha_composite(canvas, shadow)
    canvas.paste(resized, (ox, oy), resized)
    canvas.convert("RGB").save(out_path, "PNG")


def render_clay_motion_clip(bird_crop: Image.Image, action: str, raw_mp4_path: Path) -> None:
    """Animate an isolated NIM 3D clay budgie keyframe into 49 frames at 512x512 24fps."""
    size = 512
    num_frames = 49
    fps = 24

    # Fit base bird sprite into 72% of 512x512 so motion never clips edges
    target = int(size * 0.70)
    bw0, bh0 = bird_crop.size
    fit_scale = min(target / bw0, target / bh0)
    base_sprite = bird_crop.resize(
        (max(16, int(bw0 * fit_scale)), max(16, int(bh0 * fit_scale))),
        Image.Resampling.LANCZOS,
    )
    bw, bh = base_sprite.size
    cx_base = size // 2
    cy_base = size // 2 + 8

    fourcc = cv2.VideoWriter_fourcc(*"mp4v")
    writer = cv2.VideoWriter(str(raw_mp4_path), fourcc, fps, (size, size))

    for i in range(num_frames):
        t = i / (num_frames - 1)
        wave1 = math.sin(t * math.pi)

        sx, sy = 1.0, 1.0
        angle = 0.0
        dx, dy = 0.0, 0.0

        if action == "idle":
            sx = 1.0 + 0.025 * wave1
            sy = 1.0 + 0.032 * math.sin(t * math.pi * 2)
            angle = 5.0 * math.sin(t * math.pi * 1.5)
            dy = -5.0 * wave1
        elif action == "dj_headbang":
            beat = abs(math.sin(t * math.pi * 4))
            sx = 1.0 + 0.09 * (1.0 - beat)
            sy = 1.0 - 0.10 * (1.0 - beat) + 0.05 * beat
            angle = -13.0 * math.sin(t * math.pi * 4)
            dy = 20.0 * (1.0 - beat) - 10.0 * beat
            dx = 8.0 * math.sin(t * math.pi * 2)
        elif action == "millet_frenzy":
            peck = max(0.0, math.sin(t * math.pi * 6))
            angle = 16.0 * peck
            dx = -10.0 * peck
            dy = 22.0 * peck
            sx = 1.0 + 0.06 * peck
            sy = 1.0 - 0.06 * peck
        elif action == "mirror_kiss":
            lean = math.sin(t * math.pi)
            tap = max(0.0, math.sin(t * math.pi * 4)) * lean
            scale = 1.0 + 0.22 * lean + 0.05 * tap
            sx = scale
            sy = scale * (1.0 - 0.03 * tap)
            angle = 5.5 * math.sin(t * math.pi * 2)
            dy = -6.0 * lean + 6.0 * tap
        elif action == "puff_shock":
            puff = math.sin(t * math.pi) ** 0.75
            jitter = math.sin(t * math.pi * 12) * 3.0 * puff
            sx = 1.0 + 0.25 * puff
            sy = 1.0 + 0.22 * puff
            angle = jitter
            dy = -12.0 * puff

        frame = Image.new("RGBA", (size, size), (*BG_RGB, 255))

        shadow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        sdraw = ImageDraw.Draw(shadow)
        sw = int(bw * 0.56 * sx)
        sh = max(12, int(22 * (1.0 - dy / 180.0)))
        sx0 = int(cx_base + dx - sw // 2)
        sy0 = int(cy_base + bh // 2 - 14)
        sdraw.ellipse([sx0, sy0, sx0 + sw, sy0 + sh], fill=(20, 20, 19, 30))
        shadow = shadow.filter(ImageFilter.GaussianBlur(10))
        frame = Image.alpha_composite(frame, shadow)

        new_w = max(16, int(bw * sx))
        new_h = max(16, int(bh * sy))
        scaled = base_sprite.resize((new_w, new_h), Image.Resampling.LANCZOS)
        rotated = scaled.rotate(angle, resample=Image.Resampling.BICUBIC, expand=True)

        px = int(cx_base + dx - rotated.width // 2)
        py = int(cy_base + dy - rotated.height // 2)
        frame.paste(rotated, (px, py), rotated)

        bgr = cv2.cvtColor(np.array(frame.convert("RGB")), cv2.COLOR_RGB2BGR)
        writer.write(bgr)

    writer.release()


def encode_ping_pong(raw_mp4: Path, out_mp4: Path, out_webm: Path) -> None:
    """Create seamless forward+reverse ping-pong loops in H.264 MP4 and VP9 WebM."""
    filter_complex = (
        "[0:v]scale=512:512:force_original_aspect_ratio=decrease,"
        "pad=512:512:(ow-iw)/2:(oh-ih)/2:color=#F4F1EA,fps=24,split=2[f][r];"
        "[r]reverse,trim=start_frame=1,setpts=PTS-STARTPTS[rev];"
        "[f][rev]concat=n=2:v=1:a=0,format=yuv420p[v]"
    )

    subprocess.run(
        [
            "ffmpeg", "-y", "-loglevel", "error",
            "-i", str(raw_mp4),
            "-filter_complex", filter_complex,
            "-map", "[v]",
            "-c:v", "libx264", "-preset", "medium", "-crf", "20",
            "-movflags", "+faststart",
            "-an", str(out_mp4),
        ],
        check=True,
    )

    subprocess.run(
        [
            "ffmpeg", "-y", "-loglevel", "error",
            "-i", str(out_mp4),
            "-c:v", "libvpx-vp9", "-crf", "30", "-b:v", "0",
            "-deadline", "good", "-cpu-used", "4",
            "-an", str(out_webm),
        ],
        check=True,
    )


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    NIM_RAW_DIR.mkdir(parents=True, exist_ok=True)
    api_key = load_api_key()
    if not api_key:
        print("ERROR: NVIDIA_API_KEY not found in .env or environment.", file=sys.stderr)
        sys.exit(1)

    print(f"[INFO] Calling NVIDIA NIM FLUX.1-schnell for {len(ACTIONS)} 3D clay budgie actions...")

    # Generate all 5 NIM keyframes in parallel
    results: dict[str, Path] = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as ex:
        fut_map = {
            ex.submit(
                generate_nim_keyframe,
                api_key,
                action,
                prompt,
                NIM_RAW_DIR / f"{action}.png",
            ): action
            for action, prompt in ACTIONS.items()
        }
        for fut in concurrent.futures.as_completed(fut_map):
            action = fut_map[fut]
            ok = fut.result()
            results[action] = (
                NIM_RAW_DIR / f"{action}.png" if ok else REF_IMAGE
            )

    segmenter = BudgieSegmenter()
    try:
        with tempfile.TemporaryDirectory() as tmpdir:
            tmp = Path(tmpdir)
            for action in ACTIONS:
                src = results[action]
                print(f"  [PROCESS] Isolating '{action}' from {src.name} onto #F4F1EA...")
                bird_rgba = segmenter.isolate(src)
                if action == "idle" and src != REF_IMAGE:
                    save_studio_still(bird_rgba, REF_IMAGE)
                    print(f"  [SYNC] Updated {REF_IMAGE.name} with NIM 3D clay budgie!")

                raw_mp4 = tmp / f"{action}_raw.mp4"
                out_mp4 = OUT_DIR / f"{action}.mp4"
                out_webm = OUT_DIR / f"{action}.webm"
                render_clay_motion_clip(bird_rgba, action, raw_mp4)
                print(f"  [FFMPEG] Encoding seamless ping-pong -> {out_mp4.name} & {out_webm.name}")
                encode_ping_pong(raw_mp4, out_mp4, out_webm)
    finally:
        segmenter.close()

    print(f"\n[DONE] All 5 NVIDIA NIM 3D clay budgie videos saved to {OUT_DIR}")


if __name__ == "__main__":
    main()

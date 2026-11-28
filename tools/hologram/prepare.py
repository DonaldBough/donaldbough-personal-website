"""Build the hologram textures from one portrait, without shipping the models."""

import argparse
import hashlib
import urllib.request
from pathlib import Path

import numpy as np
import onnxruntime as ort
import torch
from PIL import Image, ImageOps
from transformers import AutoImageProcessor, AutoModelForDepthEstimation


DEPTH_MODEL = "depth-anything/Depth-Anything-V2-Small-hf"
MASK_NAME = "u2net_human_seg.onnx"
MASK_URL = f"https://github.com/danielgatis/rembg/releases/download/v0.0.0/{MASK_NAME}"
MASK_MD5 = "c09ddc2e0104f800e3e1bb4652583d1f"


def human_mask(image):
    model = Path.home() / ".cache" / "hologram-models" / MASK_NAME
    if not model.exists():
        model.parent.mkdir(parents=True, exist_ok=True)
        urllib.request.urlretrieve(MASK_URL, model)
    if hashlib.md5(model.read_bytes()).hexdigest() != MASK_MD5:
        raise ValueError(f"Unexpected segmentation model checksum: {model}")

    options = ort.SessionOptions()
    options.intra_op_num_threads = 2
    session = ort.InferenceSession(str(model), options, providers=["CPUExecutionProvider"])
    pixels = np.asarray(image.resize((320, 320), Image.Resampling.LANCZOS), dtype=np.float32)
    pixels /= max(pixels.max(), 1)
    pixels = (pixels - np.float32([0.485, 0.456, 0.406])) / np.float32([0.229, 0.224, 0.225])
    prediction = session.run(None, {session.get_inputs()[0].name: pixels.transpose(2, 0, 1)[None]})[0][0, 0]
    prediction = (prediction - prediction.min()) / max(np.ptp(prediction), 1e-6)
    return Image.fromarray(np.uint8(prediction * 255)).resize(image.size, Image.Resampling.BILINEAR)


def relative_depth(image, mask):
    processor = AutoImageProcessor.from_pretrained(DEPTH_MODEL, use_fast=False)
    model = AutoModelForDepthEstimation.from_pretrained(DEPTH_MODEL).eval()
    with torch.inference_mode():
        outputs = model(**processor(images=image, return_tensors="pt"))
        depth = processor.post_process_depth_estimation(outputs, target_sizes=[image.size[::-1]])[0]["predicted_depth"].numpy()
    foreground = depth[np.asarray(mask) >= 192]
    if not foreground.size:
        raise ValueError("No person found in the requested crop")
    far, near = np.percentile(foreground, (1, 99))
    normalized = np.clip((depth - far) / max(near - far, 1e-6), 0, 1)
    return Image.fromarray(np.uint8(np.rint(normalized * 255)))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("portrait", type=Path)
    parser.add_argument("--crop", type=int, nargs=4, required=True, metavar=("LEFT", "TOP", "RIGHT", "BOTTOM"))
    parser.add_argument("--output", type=Path, default=Path(__file__).resolve().parents[2] / "assets" / "hologram")
    args = parser.parse_args()

    torch.set_num_threads(2)
    with Image.open(args.portrait) as source:
        image = ImageOps.exif_transpose(source).convert("RGB")
    left, top, right, bottom = args.crop
    if not (0 <= left < right <= image.width and 0 <= top < bottom <= image.height):
        parser.error("--crop must be a nonempty rectangle within the oriented portrait")
    initial_crop = image.crop(args.crop)
    initial_crop.thumbnail((512, 512), Image.Resampling.LANCZOS)
    mask = human_mask(image).crop(args.crop).resize(initial_crop.size, Image.Resampling.LANCZOS)
    depth = relative_depth(initial_crop, mask)
    # Remove the unused background from the published color texture.
    color = Image.composite(initial_crop, Image.new("RGB", initial_crop.size), mask.point(lambda p: 255 if p >= 96 else 0))

    args.output.mkdir(parents=True, exist_ok=True)
    color.save(args.output / "color.jpg", quality=88, optimize=True)
    depth.save(args.output / "depth.png", optimize=True)
    mask.save(args.output / "mask.png", optimize=True)


if __name__ == "__main__":
    main()

"""Build the hologram textures from one portrait, without shipping the models."""

import argparse
import hashlib
import tempfile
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
INPAINT_MODEL = "stable-diffusion-v1-5/stable-diffusion-inpainting"
INPAINT_REVISION = "8a4288a76071f7280aedbdb3253bdb9e9d5d84bb"


def extend_portrait(image, seed, pants_waist=None):
    from diffusers import DPMSolverMultistepScheduler, StableDiffusionInpaintPipeline

    # Stable Diffusion invents a plausible completion from the prompt; it cannot recover Donald's actual legs from this photo.
    width, window_height, extension, overlap = 512, 576, 248, 36
    image = image.resize((width, round(width * image.height / image.width)), Image.Resampling.LANCZOS)
    canvas = Image.new("RGB", (width, image.height + extension))
    canvas.paste(image)
    top = canvas.height - window_height
    seam = image.height - top
    prompt = "Candid outdoor photograph of a standing man in pale pink chino shorts, two bare shins and two white low-top canvas sneakers resting flat on the ground, natural relaxed stance, seen from the front, in front of a fallen tree log, dappled natural sunlight"
    negative = "extra legs, bare feet, missing shoes, cut off feet, cartoon, deformity, long pants"
    start, feather = seam - overlap, overlap
    if pants_waist:
        xs, ys = zip(*pants_waist)
        if not all(top <= y < image.height for y in ys):
            raise ValueError("--pants-waist rows must be in the original image and within the outpaint window")
        start = np.interp(np.arange(width), xs, ys) - top
        feather = 4
        prompt = "Candid outdoor photograph, man wearing a white shirt over full-length dark navy straight-leg chinos down to white low-top canvas sneakers, both feet flat and shoulder-width apart in an even relaxed stance, front view, fallen tree log behind him, dappled natural sunlight"
        negative = "shorts, bare legs, exposed ankles, crossed legs, extra legs, missing shoes, cut off feet, deformity, cartoon"
    distance = np.broadcast_to(np.arange(window_height)[:, None] - start, (window_height, width))
    # White tells inpainting to redraw. Dark keeps the photo; the edge below is feathered when the result is pasted back.
    mask = Image.fromarray(np.uint8(distance >= 0) * 255)

    pipe = StableDiffusionInpaintPipeline.from_pretrained(
        INPAINT_MODEL, revision=INPAINT_REVISION, variant="fp16", torch_dtype=torch.float32, use_safetensors=True,
    )
    pipe.scheduler = DPMSolverMultistepScheduler.from_config(pipe.scheduler.config)
    generated = pipe(
        prompt=prompt,
        negative_prompt=negative,
        image=canvas.crop((0, top, width, canvas.height)),
        mask_image=mask,
        width=width,
        height=window_height,
        num_inference_steps=28,
        generator=torch.Generator().manual_seed(seed),
    ).images[0]
    transition = Image.fromarray(np.uint8(np.clip(distance / feather, 0, 1) * 255))
    canvas.paste(generated, (0, top), transition)
    return canvas


def mask_checksum(path):
    digest = hashlib.md5()
    with path.open("rb") as file:
        for chunk in iter(lambda: file.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def get_mask_model():
    model = Path.home() / ".cache" / "hologram-models" / MASK_NAME
    if model.exists():
        if mask_checksum(model) == MASK_MD5:
            return model
        model.unlink()

    model.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=model.parent, prefix=f"{model.name}.", suffix=".part", delete=False) as file:
        partial = Path(file.name)
    try:
        urllib.request.urlretrieve(MASK_URL, partial)
        if mask_checksum(partial) != MASK_MD5:
            raise ValueError(f"Unexpected segmentation model checksum: {model}")
        partial.replace(model)
    finally:
        partial.unlink(missing_ok=True)
    return model


def human_mask(image):
    # U²-Net separates the person from the background; depth is predicted by a different model below.
    model = get_mask_model()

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
    # Depth Anything V2 Small is the compact model; it estimates relative depth from one photo, not hidden sides.
    processor = AutoImageProcessor.from_pretrained(DEPTH_MODEL, use_fast=False)
    model = AutoModelForDepthEstimation.from_pretrained(DEPTH_MODEL).eval()
    with torch.inference_mode():
        outputs = model(**processor(images=image, return_tensors="pt"))
        depth = processor.post_process_depth_estimation(outputs, target_sizes=[image.size[::-1]])[0]["predicted_depth"].numpy()
    foreground = depth[np.asarray(mask) >= 192]
    if not foreground.size:
        raise ValueError("No person found in the requested crop")
    # Scale the person's near/far range to gray: brighter means nearer, but the values are not distances in meters.
    far, near = np.percentile(foreground, (1, 99))
    normalized = np.clip((depth - far) / max(near - far, 1e-6), 0, 1)
    return Image.fromarray(np.uint8(np.rint(normalized * 255)))


def waist_point(value):
    try:
        x, y = map(int, value.split(":"))
        return x, y
    except ValueError as error:
        raise argparse.ArgumentTypeError("expected a waist coordinate like 215:539") from error


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("portrait", type=Path)
    parser.add_argument("--crop", type=int, nargs=4, metavar=("LEFT", "TOP", "RIGHT", "BOTTOM"))
    parser.add_argument("--outpaint", type=Path, metavar="EXTENDED_JPG", help="Extend the original portrait downward and save the result")
    parser.add_argument("--pants-waist", type=waist_point, nargs="+", metavar="X:Y",
                        help="Replace shorts with pants below this waistline, in 512-pixel-wide input coordinates")
    parser.add_argument("--seed", type=int, default=17, help="Random seed for --outpaint")
    parser.add_argument("--output", type=Path, default=Path(__file__).resolve().parents[2] / "assets" / "hologram")
    args = parser.parse_args()

    if args.pants_waist:
        xs = [point[0] for point in args.pants_waist]
        if not args.outpaint or xs != sorted(set(xs)) or not (0 <= xs[0] < xs[-1] < 512):
            parser.error("--pants-waist requires --outpaint and at least two points with increasing x from 0 to 511")

    if args.outpaint is not None:
        original = args.portrait.resolve()
        extended = args.outpaint.resolve()
        if original == extended or (original.is_file() and extended.is_file() and original.samefile(extended)):
            parser.error("--outpaint must point to a different file than the input portrait")

    with Image.open(args.portrait) as source:
        image = ImageOps.exif_transpose(source).convert("RGB")
    if args.outpaint:
        torch.set_num_threads(6)
        image = extend_portrait(image, args.seed, args.pants_waist)
        args.outpaint.parent.mkdir(parents=True, exist_ok=True)
        image.save(args.outpaint, quality=95)

    torch.set_num_threads(2)
    mask = human_mask(image)
    crop = args.crop or mask.point(lambda p: 255 if p >= 97 else 0).getbbox()
    if crop is None:
        raise ValueError("No person found in the portrait")
    left, top, right, bottom = crop
    if not (0 <= left < right <= image.width and 0 <= top < bottom <= image.height):
        parser.error("--crop must be a nonempty rectangle within the prepared portrait")
    initial_crop = image.crop(crop)
    initial_crop.thumbnail((768, 768), Image.Resampling.LANCZOS)
    mask = mask.crop(crop).resize(initial_crop.size, Image.Resampling.LANCZOS)
    depth = relative_depth(initial_crop, mask)
    # Remove the unused background from the published color texture.
    color = Image.composite(initial_crop, Image.new("RGB", initial_crop.size), mask.point(lambda p: 255 if p >= 96 else 0))

    args.output.mkdir(parents=True, exist_ok=True)
    color.save(args.output / "color.jpg", quality=88, optimize=True)
    depth.save(args.output / "depth.png", optimize=True)
    mask.save(args.output / "mask.png", optimize=True)


if __name__ == "__main__":
    main()

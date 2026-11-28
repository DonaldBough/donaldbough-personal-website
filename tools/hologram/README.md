# Rebuilding the hologram textures

This is an offline tool. The site only loads the three generated images under
`assets/hologram/`; it does not ship the source portrait, model weights, or Python.

```sh
python3 -m venv ~/.cache/hologram-venv
source ~/.cache/hologram-venv/bin/activate
pip install torch==2.6.0 --index-url https://download.pytorch.org/whl/cpu
pip install transformers==4.53.3 onnxruntime==1.22.1 Pillow
pip install diffusers==0.35.2 accelerate==1.10.1
python tools/hologram/prepare.py /path/to/IMG_4109.jpeg \
  --outpaint ~/hologram-shots/extended.jpg --seed 17 \
  --pants-waist 170:530 195:537 215:540 245:542 275:543 295:541 315:538 335:532 349:525
```

The optional CPU outpaint step uses Stable Diffusion 1.5 Inpainting to extend
the bottom of the photo and blend the seam. `--pants-waist` marks points along
the shirt hem as `X:Y` pairs after resizing the original to 512 pixels wide.
The inpainting mask covers only pixels below that line so the face and upper
body stay untouched. Keep the generated review image outside the repo.
To use an already extended or full-body photo,
pass it as the input and omit `--outpaint` (Diffusers and Accelerate are not
needed in that case).

Depth Anything V2 Small and U²-Net human segmentation generate the aligned
color, relative depth (lighter is nearer), and foreground-mask textures. The
script crops to the foreground by default; use `--crop LEFT TOP RIGHT BOTTOM`
to override it in the prepared image's pixel coordinates. Model weights are
downloaded into the home cache.

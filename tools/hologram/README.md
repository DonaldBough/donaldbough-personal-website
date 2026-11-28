# Rebuilding the hologram textures

This is an offline tool. The site only loads the three generated images under
`assets/hologram/`; it does not ship the source portrait, model weights, or Python.

```sh
python3 -m venv ~/.cache/hologram-venv
source ~/.cache/hologram-venv/bin/activate
pip install torch==2.6.0 --index-url https://download.pytorch.org/whl/cpu
pip install transformers==4.53.3 onnxruntime==1.22.1 Pillow
python tools/hologram/prepare.py /path/to/IMG_4108.jpeg --crop 115 65 885 1020
```

The first run downloads Depth Anything V2 Small and the U²-Net human
segmentation model into your home cache. For a different portrait, choose a
crop around the head and torso. The three aligned outputs are the cropped
color, relative depth (lighter is nearer), and a grayscale foreground mask.

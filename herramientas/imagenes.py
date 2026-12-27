"""Convierte las capturas que hace probar.mjs a los formatos de la página."""
from pathlib import Path
from PIL import Image

IMG = Path(__file__).parent.parent / "img"
for name in ("home", "home-m", "home-en", "home-en-m"):
    source = IMG / f"{name}.png"
    Image.open(source).convert("RGB").save(IMG / f"{name}.webp", quality=86, method=6)
    source.unlink()
for name in ("portada.png", "portada-en.png"):
    Image.open(IMG / name).convert("RGB").quantize(96).save(IMG / name, optimize=True)

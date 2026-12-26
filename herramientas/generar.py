"""Regenera la demo, que solo sirve para hacer las capturas, y los datos de versiones.

python3 herramientas/generar.py RUTA_AL_CODIGO_DEL_LAUNCHER   (con `npm ci` hecho; necesita Pillow)
"""
import base64, html, io, json, re, shutil, subprocess, sys, tempfile, urllib.parse, urllib.request
from pathlib import Path
from PIL import Image

WEB = Path(__file__).parent.parent
launcher = Path(sys.argv[1]).resolve()


def get(url):
    request = urllib.request.Request(url, headers={"User-Agent": "sky-launcher-web"})
    return urllib.request.urlopen(request, timeout=30).read()


def search(facets):
    query = urllib.parse.urlencode({"limit": 24, "index": "downloads", "facets": json.dumps(facets)})
    return json.loads(get(f"https://api.modrinth.com/v2/search?{query}"))["hits"]


icons = {}


def project(hit):
    if hit["icon_url"]:
        try:
            image = Image.open(io.BytesIO(get(hit["icon_url"]))).convert("RGBA").resize((96, 96))
            out = io.BytesIO()
            image.save(out, "WEBP", quality=80)
            icons[hit["project_id"]] = "data:image/webp;base64," + base64.b64encode(out.getvalue()).decode()
        except Exception as error:
            print("sin icono:", hit["title"], error)
    return {"id": hit["project_id"], "title": hit["title"], "description": hit["description"], "author": hit["author"],
            "downloads": hit["downloads"], "icon": None, "url": f"https://modrinth.com/{hit['project_type']}/{hit['slug']}"}


manifest = json.loads(get("https://piston-meta.mojang.com/mc/game/version_manifest_v2.json"))
versions = [{"id": v["id"], "type": v["type"], "releaseTime": v["releaseTime"]} for v in manifest["versions"]]
data = {
    "mods": [project(h) for h in search([["project_type:mod"], ["categories:fabric"], ["versions:1.21.1"]])],
    "packs": [project(h) for h in search([["project_type:modpack"]])[:12]],
    "versions": {"latest": manifest["latest"], "versions": versions},
    "icons": icons,
    "skin": list((WEB / "img/skin.png").read_bytes()),
}

types = {"release": 0, "snapshot": 1, "old_beta": 2, "old_alpha": 3}
rows = [[v["id"], types[v["type"]], v["releaseTime"][:10]] for v in reversed(versions)]
(WEB / "versiones.js").write_text("window.VERSIONES = " + json.dumps(rows, separators=(",", ":")) + ";\n")

demo = WEB / "demo"
shutil.rmtree(demo, ignore_errors=True)
demo.mkdir()
with tempfile.TemporaryDirectory() as out:
    subprocess.run(["npx", "vite", "build", "--outDir", out, "--emptyOutDir", "--base", "./", "--assetsInlineLimit", "7000"],
                   cwd=launcher, check=True, stdout=subprocess.DEVNULL)
    assets = Path(out) / "assets"
    script = next(assets.glob("index-*.js")).read_text()
    # Sin módulos: así la demo también se abre desde un archivo o un marco aislado.
    assert "import.meta" not in script and not re.search(r"(^|;)(import|export)\b[^(]", script), "el paquete ya no es un único archivo"
    (demo / "launcher.js").write_text("(async()=>{" + script + "\n})();")
    style = next(assets.glob("index-*.css")).read_text()
    # Solo las letras latinas, que ya están en fonts/.
    faces = re.findall(r"@font-face\s*\{[^}]*\}", style)
    for face in faces:
        style = style.replace(face, "")
    ours = "".join(f'@font-face{{font-family:{family} Variable;src:url(../fonts/{name}.woff2) format("woff2");font-weight:{weight};font-display:swap}}'
                   for family, name, weight in [("Onest", "onest", "100 900"), ("Pixelify Sans", "pixelify-sans", "400 700")])
    (demo / "launcher.css").write_text(ours + style)
(demo / "datos.js").write_text("window.DEMO_DATA = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n")
shutil.copy(WEB / "herramientas/demo.js", demo / "demo.js")
(demo / "index.html").write_text("""<!DOCTYPE html>
<html lang="es" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=540">
<meta name="robots" content="noindex">
<title>Demo de Sky Launcher</title>
<link rel="icon" href="../img/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="launcher.css">
</head>
<body>
<div id="root"></div>
<script src="datos.js"></script>
<script src="demo.js"></script>
<script src="launcher.js"></script>
</body>
</html>
""")
print(len(versions), "versiones;", len(icons), "iconos")

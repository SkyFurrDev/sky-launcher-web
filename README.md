# Página web de Sky Launcher

HTML, CSS y JavaScript sin compilación. Para verla: `python3 -m http.server 4201` en esta carpeta y http://localhost:4201.

- `index.html`: textos en español. `ingles.js` los cambia por los ingleses en la misma dirección, según el navegador o el botón de arriba; si cambias un texto, cámbialo también allí. Los de las partes interactivas están en `pagina.js`. El apartado «Descarga» dice qué conviene saber; hay que actualizarlo con cada versión del launcher.
- `version.json`: la versión que se ofrece. El launcher la lee al abrirse y avisa si es más nueva que la suya, así que se cambia en cada publicación, junto con las descargas. El launcher se fía de esa dirección: no hay que renunciar nunca al nombre de usuario de GitHub, porque quien lo cogiera podría anunciar una versión falsa.
- Descargas: el instalador y el zip están en la publicación (Release) de cada versión, con la etiqueta `vX.Y.Z`, y los tres enlaces de `index.html` apuntan a ella. Hay que crearla antes de cambiar los enlaces. Su descripción está en `publicaciones/`. GitHub cuenta esas descargas y la página muestra la suma de todas las versiones.
- `style.css` y `pagina.js`: diseño, con la paleta del launcher, y las partes interactivas.
- `demo/`: la interfaz real del launcher con un backend simulado (`herramientas/demo.js`), solo para hacer las capturas. Se genera y no se sube.
- `versiones.js`: lista de versiones de Mojang. También se genera.

## Con cada versión nueva del launcher

```sh
python3 herramientas/generar.py ../sky-launcher   # demo y versiones; necesita npm ci hecho allí
python3 -m http.server 4201 &
node herramientas/probar.mjs                      # recorre la página y el launcher simulado, y rehace las capturas
python3 herramientas/imagenes.py
```

Si el launcher tiene órdenes nuevas, `probar.mjs` falla con «Sin simular» y hay que añadirlas a `herramientas/demo.js`. `herramientas/dibujar.py` rehace los dibujos en pixel art. Hacen falta Playwright y Pillow.

Se publica con GitHub Pages desde la rama `main`, carpeta raíz. Las fuentes (Onest y Pixelify Sans) tienen licencia OFL, incluida en `fonts/`. Los iconos de los mods son de sus autores.

Sky Launcher no es un producto oficial de Minecraft ni está aprobado por Mojang o Microsoft, ni asociado con ellos.

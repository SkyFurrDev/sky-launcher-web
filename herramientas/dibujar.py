"""Dibuja en pixel art los decorados de la página: python3 herramientas/dibujar.py (necesita Pillow)."""
import math, random
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).parent.parent / "img"
WHITE, PALE, LILAC, VIOLET = "#f5f3ff", "#c4b5fd", "#a78bfa", "#8b5cf6"
SKY, DUSK, NIGHT, DEEP = "#6d28d9", "#46199b", "#26104f", "#1b0b3b"
LIGHT, FIRE = "#fbbf24", "#f97316"


def save(image, name):
    image.quantize(64).save(OUT / name, optimize=True)


def canvas(w, h):
    image = Image.new("RGBA", (w, h))
    return image, ImageDraw.Draw(image)


def moon(size=150):
    image, d = canvas(size, size)
    r = size // 2
    for y in range(size):
        for x in range(size):
            dx, dy = x - r + 0.5, y - r + 0.5
            if math.hypot(dx, dy) > r:
                continue
            # Borde en sombra abajo a la derecha, con trama en vez de degradado.
            shade = math.hypot(dx + 9, dy + 9)
            dark = shade > r + 4 or (shade > r - 1 and (x + y) % 2 == 0)
            d.point((x, y), "#7c3aed" if dark else VIOLET)
    for cx, cy, cr in [(38, 52, 11), (62, 104, 15), (104, 38, 8), (30, 88, 5), (112, 88, 10), (82, 26, 4), (90, 126, 6)]:
        for y in range(cy - cr, cy + cr + 1):
            for x in range(cx - cr, cx + cr + 1):
                if math.hypot(x - cx, y - cy) <= cr:
                    rim = math.hypot(x - cx + 1.5, y - cy + 1.5) > cr
                    d.point((x, y), LILAC if rim else "#7c3aed")
    save(image, "luna.png")


def clouds(name, color, edge, seed, height, bumps):
    """Banda que se repite cada 320 píxeles."""
    w = 320
    rnd = random.Random(seed)
    image, d = canvas(w, height)
    blobs = []
    for i in range(bumps):
        r = rnd.randint(height // 5, height // 2)
        blobs.append((i * w / bumps + rnd.randint(-6, 6), height - rnd.randint(4, height // 3), r))
    # Rejilla de 2 píxeles: bordes escalonados, como las nubes del launcher.
    def inside(x, y):
        x, y = x // 2 * 2, y // 2 * 2
        return y >= height - 14 or any(
            math.hypot((x - bx + k) * 0.8, y - by) < r for bx, by, r in blobs for k in (-w, 0, w))
    for y in range(height):
        for x in range(w):
            if inside(x, y):
                d.point((x, y), color if inside(x, y - 4) else edge)
    save(image, name)


def tree(d, x, y, r=8):
    d.rectangle((x - 1, y - 7, x + 1, y), NIGHT)
    cy = y - 7 - r + 2
    for py in range(cy - r, cy + r + 1):
        for px in range(x - r, x + r + 1):
            k = math.hypot(px - x, (py - cy) * 1.15)
            if k < r:
                lit = math.hypot(px - x + 3, py - cy + 3) < r * 0.62
                dark = math.hypot(px - x + 2, py - cy + 2) > r * 0.98
                d.point((px, py), PALE if lit and (px + py) % 3 else "#7c3aed" if dark else LILAC)


def pine(d, x, y, h=20):
    """Simétrico alrededor de los píxeles x - 1 y x, que son el tronco. Se ve entero sobre cualquiera de los cielos."""
    d.rectangle((x - 1, y - 3, x, y), NIGHT)
    for i in range(h):
        half = int((i % 6) * 0.7 + i * 0.28)
        row = y - 3 - h + i
        d.line((x - 1 - half, row, x + half, row), "#7c3aed")
        d.line((x + half // 3, row, x + half, row), "#371378")


def tuft(d, x, y):
    d.point([(x - 2, y - 1), (x - 1, y), (x, y - 2), (x, y - 1), (x, y), (x + 1, y), (x + 2, y - 1)], LILAC)


def house(d, x, y):
    d.rectangle((x, y - 11, x + 19, y), WHITE)
    d.rectangle((x + 13, y - 11, x + 19, y), "#d6ccf5")
    for i in range(9):
        d.line((x - 3 + i, y - 12 - i, x + 22 - i, y - 12 - i), DUSK if i % 3 else "#5b21b6")
    d.rectangle((x + 15, y - 22, x + 17, y - 15), "#d6ccf5")
    d.rectangle((x + 3, y - 8, x + 7, y - 4), LIGHT)
    d.line((x + 5, y - 8, x + 5, y - 4), DUSK)
    d.rectangle((x + 11, y - 7, x + 14, y), NIGHT)


def island(w, depth, seed, top=0, pad=34):
    """Isla flotante: hierba arriba y roca que acaba en pico. `pad` deja sitio a lo que lleve encima."""
    rnd = random.Random(seed)
    image, d = canvas(w, pad + depth + 6)
    jag, bottoms = 0, []
    for x in range(w):
        u = (x - w / 2 + 0.5) / (w / 2)
        if x % 3 == 0:
            jag = rnd.randint(-4, 4)
        bottoms.append(pad + 5 + max(0, int((depth - 6) * (1 - abs(u) ** 1.35) + jag * (1 - abs(u)))))
    for x, bottom in enumerate(bottoms):
        u = (x - w / 2 + 0.5) / (w / 2)
        # El borde llega hasta la columna de al lado, para que el contorno no tenga huecos.
        edge = min(bottoms[max(0, x - 1):x + 2])
        for y in range(pad, bottom + 1):
            k = (y - pad) / depth
            sunny = u < 0.25 - k * 0.4
            if y - pad < 2:
                color = PALE
            elif y - pad < 5 + (x * 7 % 5 in (0, 3)):
                color = LILAC if (x + y) % 4 else VIOLET
            elif y > min(edge, bottom - 2):
                color = NIGHT
            elif x % 11 < 5 and (y // 4 + x // 11) % 3 == 0:
                color = "#7434da" if sunny else DUSK
            else:
                color = "#5b21b6" if sunny else "#371378"
            d.point((x, y), color)
    return image, d


def scenes():
    image, d = island(104, 40, 3)
    house(d, 40, 33)
    tree(d, 20, 33, 9)
    pine(d, 76, 33, 22)
    pine(d, 87, 33, 15)
    save(image, "isla-casa.png")
    image, d = island(44, 20, 8, pad=28)
    tree(d, 21, 27, 8)
    save(image, "isla-arbol.png")
    image, d = island(240, 52, 5, pad=40)
    tree(d, 14, 39, 10)
    pine(d, 216, 39, 27)
    pine(d, 230, 39, 18)
    tree(d, 200, 39, 7)
    for x in (32, 45, 97, 161):
        tuft(d, x, 39)
    # Leña de la hoguera; el fuego va aparte porque se mueve.
    d.rectangle((113, 38, 127, 39), NIGHT)
    d.rectangle((115, 37, 125, 37), "#371378")
    save(image, "isla-grupo.png")


def fire():
    frames = [
        ["......o.....", ".....oo.....", "..o..ooo....", "..oo.oyoo...", ".ooooyyoo.o.", ".ooyyyyyooo.", "oooyyyyyyooo", "ooyywwyyyyoo", "ooyywwwyyyoo", ".ooywwwwyoo."],
        ["....o.......", "....oo...o..", "...ooo..oo..", "..ooyoo.oo..", ".ooyyyooooo.", ".ooyyyyyyoo.", "ooyyyyyyyyoo", "ooyyywwyyyoo", "ooyywwwwyyoo", ".oyywwwyyoo."],
    ]
    image, d = canvas(24, 10)
    for f, rows in enumerate(frames):
        for y, row in enumerate(rows):
            for x, c in enumerate(row):
                if c != ".":
                    d.point((f * 12 + x, y), {"o": FIRE, "y": LIGHT, "w": "#fff7d6"}[c])
    save(image, "fuego.png")


BODY = """
...hhhh...
..hhhhhh..
..hhhhhh..
..hsssss..
..hseses..
..ssssss..
...ssss...
..tttttt..
.tttttttt.
.ttTTTTtt.
.st.TT.ts.
.stttttts.
...pppp...
...pppp...
...p..p...
...p..p...
..bb..bb..
""".strip().split("\n")

PEOPLE = [  # pelo, piel, camiseta, sombra, pantalón
    ("#f5f3ff", "#f2c9a5", "#8b5cf6", "#6d28d9", "#1b0b3b"),
    ("#1b0b3b", "#b97a56", "#fbbf24", "#d99a0b", "#371378"),
    ("#c2410c", "#fbdcc4", "#4ade80", "#22a95a", "#1b0b3b"),
    ("#3b2417", "#8a5638", "#f87171", "#d14b4b", "#f5f3ff"),
    ("#f4c95d", "#fbdcc4", "#38bdf8", "#1b8fc4", "#371378"),
    ("#ec4899", "#f2c9a5", "#f5f3ff", "#c4b5fd", "#1b0b3b"),
    ("#1b0b3b", "#e0a67e", "#fb923c", "#d0691a", "#26104f"),
    ("#4ade80", "#b97a56", "#1b0b3b", "#371378", "#a78bfa"),
]


def people():
    image, d = canvas(80, 17)
    for i, (hair, skin, shirt, shade, legs) in enumerate(PEOPLE):
        colors = {"h": hair, "s": skin, "e": "#1b0b3b", "t": shirt, "T": shade, "p": legs, "b": "#0e0a14"}
        for y, row in enumerate(BODY):
            for x, c in enumerate(row):
                if c != ".":
                    # Pelo largo en la mitad de la gente.
                    d.point((i * 10 + x, y), colors[c])
        if i % 2:
            d.rectangle((i * 10 + 2, 5, i * 10 + 2, 8), hair)
            d.rectangle((i * 10 + 7, 2, i * 10 + 8, 7), hair)
    save(image, "gente.png")



FACE = """
hhhhhhhh hhhhhhhh hhshhssh hsssssss swessews ssssssss sssmmsss ssssssss
""".split()
HOOD = """
vwvvvvwv vvvvvvvv vV....Vv v......v v......v v......v vV....Vv vvV..Vvv
""".split()
TORSO = """
VvvssvvV vvvVVvvv vvvwwwvv vvwvvvwv vvwvvvvv vvvwwwvv vvvvvvwv vvwvvvwv vvvwwwvv vvvvvvvv vVVVVVVv VvvvvvvV
""".split()
ARM = "vvvv vvvv vvvv vvvV vvvV vvvV vvvV vvvV VVVV ssss ssss ssss".split()
LEG = "pppp pppp pppp pppP pppP pppP pppP pppP pppp wwww wwww llll".split()


def skin():
    """La skin de ejemplo (formato de Minecraft, 64×64) y el personaje de frente que sale en la página."""
    colors = {"h": WHITE, "s": "#f2c9a5", "m": "#c98d6b", "w": "#ffffff", "e": DUSK, "v": VIOLET, "V": SKY,
              "p": DUSK, "P": NIGHT, "l": PALE}
    image, d = canvas(64, 64)
    for box, color in [((0, 0, 31, 15), WHITE), ((16, 16, 39, 31), VIOLET), ((40, 16, 55, 31), VIOLET),
                       ((32, 48, 47, 63), VIOLET), ((0, 16, 15, 31), DUSK), ((16, 48, 31, 63), DUSK),
                       ((40, 0, 47, 7), VIOLET), ((32, 8, 39, 15), VIOLET), ((48, 8, 63, 15), VIOLET)]:
        d.rectangle(box, color)
    figure, front = canvas(16, 32)
    for rows, u, v, x, y in [(FACE, 8, 8, 4, 0), (TORSO, 20, 20, 4, 8), (ARM, 44, 20, 0, 8), (ARM, 36, 52, 12, 8),
                             (LEG, 4, 20, 4, 20), (LEG, 20, 52, 8, 20), (HOOD, 40, 8, 4, 0)]:
        for j, row in enumerate(rows):
            for i, c in enumerate(row):
                if c != ".":
                    d.point((u + i, v + j), colors[c])
                    front.point((x + i, y + j), colors[c])
    save(image, "skin.png")
    save(figure, "personaje.png")


moon()
clouds("nubes-lejos.png", "#7c3aed", "#8b5cf6", 4, 46, 14)
clouds("nubes-cerca.png", VIOLET, LILAC, 11, 40, 12)
clouds("nubes-atardecer.png", DUSK, "#5b21b6", 21, 34, 14)
clouds("nubes-noche.png", NIGHT, "#371378", 33, 34, 13)
clouds("nubes-fondo.png", "#0e0a14", "#1f152c", 52, 34, 13)
scenes()
fire()
people()
skin()

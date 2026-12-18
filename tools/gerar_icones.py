"""Gera os ícones do app (halter lilás em fundo escuro).

Uso (na pasta do projeto):  python tools/gerar_icones.py
Requer: pip install pillow
"""
from pathlib import Path
from PIL import Image, ImageDraw

FUNDO = (18, 18, 20, 255)        # #121214
DESTAQUE = (183, 156, 255, 255)  # #b79cff
PASTA = Path(__file__).resolve().parent.parent / "www" / "icons"
ESCALA = 4  # desenha maior e reduz, para bordas suaves


def halter(d: ImageDraw.ImageDraw, cx: float, cy: float, largura: float):
    """Desenha um halter horizontal centrado em (cx, cy) com a largura total dada."""
    u = largura / 20  # unidade
    r = u * 0.9
    # barra central
    d.rounded_rectangle([cx - 6 * u, cy - 1 * u, cx + 6 * u, cy + 1 * u], radius=u, fill=DESTAQUE)
    for lado in (-1, 1):
        # anilha grande
        x0 = cx + lado * 6 * u
        x1 = cx + lado * 8.6 * u
        d.rounded_rectangle([min(x0, x1), cy - 5.5 * u, max(x0, x1), cy + 5.5 * u], radius=r, fill=DESTAQUE)
        # anilha pequena
        x0 = cx + lado * 9.2 * u
        x1 = cx + lado * 10.8 * u
        d.rounded_rectangle([min(x0, x1), cy - 3.6 * u, max(x0, x1), cy + 3.6 * u], radius=r, fill=DESTAQUE)


def icone(tamanho: int, mascaravel: bool) -> Image.Image:
    t = tamanho * ESCALA
    img = Image.new("RGBA", (t, t), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if mascaravel:
        # fundo inteiro; o Android recorta no formato dele (zona segura = 80% central)
        d.rectangle([0, 0, t, t], fill=FUNDO)
        halter(d, t / 2, t / 2, t * 0.56)
    else:
        d.rounded_rectangle([0, 0, t - 1, t - 1], radius=t * 0.22, fill=FUNDO)
        halter(d, t / 2, t / 2, t * 0.72)
    return img.resize((tamanho, tamanho), Image.LANCZOS)


def main():
    PASTA.mkdir(parents=True, exist_ok=True)
    icone(192, False).save(PASTA / "icon-192.png", optimize=True)
    icone(512, False).save(PASTA / "icon-512.png", optimize=True)
    icone(512, True).save(PASTA / "maskable-512.png", optimize=True)
    print("Ícones gerados em", PASTA)


if __name__ == "__main__":
    main()

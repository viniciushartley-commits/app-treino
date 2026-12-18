"""Atualiza a lista de arquivos guardados offline em www/sw.js (tudo que está em www/).

Uso (na pasta do projeto):  python tools/atualizar_sw.py
Rode antes de publicar, sempre que criar ou apagar arquivos do app.
"""
import re
from pathlib import Path

WWW = Path(__file__).resolve().parent.parent / "www"
SW = WWW / "sw.js"
IGNORAR = {"sw.js"}


def main():
    arquivos = sorted(
        p.relative_to(WWW).as_posix()
        for p in WWW.rglob("*")
        if p.is_file() and p.relative_to(WWW).as_posix() not in IGNORAR
    )
    linhas = ["  './',"] + [f"  '{a}'," for a in arquivos]
    texto = SW.read_text(encoding="utf-8")
    novo, n = re.subn(
        r"const ARQUIVOS = \[\n.*?\n\];",
        "const ARQUIVOS = [\n" + "\n".join(linhas) + "\n];",
        texto,
        flags=re.S,
    )
    if n != 1:
        raise SystemExit("Não achei a lista ARQUIVOS em sw.js")
    SW.write_text(novo, encoding="utf-8", newline="\n")
    print(f"sw.js: {len(arquivos)} arquivos na lista offline")


if __name__ == "__main__":
    main()

"""Gera www/data/exercicios.json a partir do free-exercise-db + tools/curadoria.py.

Uso (na pasta do projeto):  python -I tools/preparar_exercicios.py
Baixa o banco (versão fixa) para tools/_cache/ na primeira vez.
"""
import json
import sys
import urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "tools"))
from curadoria import EXERCICIOS, PRINCIPAIS  # noqa: E402

# Versão fixa do free-exercise-db (commit). Mudar aqui atualiza textos e imagens.
COMMIT = "1970b4a8326c2e2f65d289aca7f9b7420fddf48e"
URL_JSON = f"https://raw.githubusercontent.com/yuhonas/free-exercise-db/{COMMIT}/dist/exercises.json"
URL_IMAGENS = f"https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@{COMMIT}/exercises/"

CACHE = RAIZ / "tools" / "_cache" / "fedb" / "exercises.json"
SAIDA = RAIZ / "www" / "data" / "exercicios.json"

GRUPOS = {
    "peito": "Peito",
    "costas": "Costas",
    "ombros": "Ombros",
    "biceps": "Bíceps",
    "triceps": "Tríceps",
    "quadriceps": "Quadríceps",
    "posterior": "Posterior de coxa",
    "gluteos": "Glúteos",
    "adutores": "Adutores",
    "panturrilha": "Panturrilha",
    "abdomen": "Abdômen",
    "cardio": "Cardio",
}

EQUIPAMENTOS = {
    "maquina": "Máquina",
    "halteres": "Halteres",
    "barra": "Barra",
    "polia": "Cabo/polia",
    "peso-corporal": "Peso do corpo",
    "kettlebell": "Kettlebell",
    "cardio": "Aparelho de cardio",
}

EQUIP_ORIGINAL = {
    "machine": "maquina",
    "dumbbell": "halteres",
    "barbell": "barra",
    "e-z curl bar": "barra",
    "cable": "polia",
    "body only": "peso-corporal",
    "kettlebells": "kettlebell",
}

MUSCULOS = {
    "abdominals": "Abdômen",
    "abductors": "Abdutores",
    "adductors": "Adutores",
    "biceps": "Bíceps",
    "calves": "Panturrilha",
    "chest": "Peito",
    "forearms": "Antebraço",
    "glutes": "Glúteos",
    "hamstrings": "Posterior de coxa",
    "lats": "Dorsal",
    "lower back": "Lombar",
    "middle back": "Meio das costas",
    "neck": "Pescoço",
    "quadriceps": "Quadríceps",
    "shoulders": "Ombros",
    "traps": "Trapézio",
    "triceps": "Tríceps",
}

NIVEL = {"beginner": 1, "intermediate": 2, "expert": 3}


def carregar_banco():
    if not CACHE.exists():
        CACHE.parent.mkdir(parents=True, exist_ok=True)
        print("Baixando", URL_JSON)
        with urllib.request.urlopen(URL_JSON) as r:
            CACHE.write_bytes(r.read())
    return {x["id"]: x for x in json.loads(CACHE.read_text(encoding="utf-8"))}


def main():
    banco = carregar_banco()
    erros, saida, vistos = [], [], set()

    for linha in EXERCICIOS:
        id_, nome, grupo, dica = linha[:4]
        equip = linha[4] if len(linha) > 4 else None
        if id_ in vistos:
            erros.append(f"repetido: {id_}")
            continue
        vistos.add(id_)
        x = banco.get(id_)
        if not x:
            erros.append(f"não existe no banco: {id_}")
            continue
        if len(x["images"]) < 2:
            erros.append(f"sem 2 imagens: {id_}")
            continue
        if grupo not in GRUPOS:
            erros.append(f"grupo inválido: {id_} -> {grupo}")
            continue
        equip = equip or EQUIP_ORIGINAL.get(x["equipment"])
        if equip not in EQUIPAMENTOS:
            erros.append(f"equipamento sem tradução: {id_} ({x['equipment']})")
            continue
        item = {
            "id": id_,
            "nome": nome,
            "grupo": grupo,
            "equip": equip,
            "nivel": NIVEL.get(x["level"], 2),
            "composto": x.get("mechanic") == "compound",
            "musc": [MUSCULOS[m] for m in x["primaryMuscles"] if m in MUSCULOS],
            "sec": [MUSCULOS[m] for m in x["secondaryMuscles"] if m in MUSCULOS],
            "dica": dica,
            "img": x["images"][:2],
        }
        if id_ in PRINCIPAIS:
            item["base"] = True
        saida.append(item)

    for p in PRINCIPAIS - vistos:
        erros.append(f"PRINCIPAIS cita id fora da lista: {p}")

    if erros:
        print("ERROS:\n  " + "\n  ".join(erros))
        sys.exit(1)

    dados = {
        "fonte": "free-exercise-db (github.com/yuhonas/free-exercise-db), textos em domínio público (Unlicense), traduzidos",
        "imagens": URL_IMAGENS,
        "grupos": GRUPOS,
        "equipamentos": EQUIPAMENTOS,
        "exercicios": saida,
    }
    SAIDA.parent.mkdir(parents=True, exist_ok=True)
    SAIDA.write_text(json.dumps(dados, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    por_grupo = {}
    for e in saida:
        por_grupo[e["grupo"]] = por_grupo.get(e["grupo"], 0) + 1
    print(f"{len(saida)} exercícios -> {SAIDA} ({SAIDA.stat().st_size // 1024} KB)")
    print("  " + ", ".join(f"{GRUPOS[g]}: {n}" for g, n in por_grupo.items()))


if __name__ == "__main__":
    main()

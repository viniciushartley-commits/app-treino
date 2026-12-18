// Biblioteca de exercícios (www/data/exercicios.json, gerado por tools/preparar_exercicios.py).

let carregado = null;

export function carregarExercicios() {
  if (!carregado) {
    carregado = fetch('data/exercicios.json')
      .then((r) => r.json())
      .then((d) => {
        d.porId = new Map(d.exercicios.map((e) => [e.id, e]));
        return d;
      });
  }
  return carregado;
}

export async function exercicio(id) {
  return (await carregarExercicios()).porId.get(id);
}

export function urlsImagens(dados, ex) {
  return ex.img.map((p) => dados.imagens + p);
}

// Exercícios equivalentes (mesmo grupo muscular) para a troca.
export function equivalentes(dados, ex) {
  return dados.exercicios.filter((e) => e.grupo === ex.grupo && e.id !== ex.id);
}

import { h } from '../ui.js';
import { carregarExercicios } from '../dados.js';
import { listaExercicios } from '../componentes/exercicios.js';
import { aoMudarEstado, baixarTodas } from '../imagens.js';

export const titulo = 'Exercícios';

let desligar = null;

export async function mostrar(el) {
  const dados = await carregarExercicios();
  const faixa = h('div');
  desligar = aoMudarEstado((s) => faixa.replaceChildren(faixaImagens(s)));
  el.append(faixa, listaExercicios(dados, { modo: 'ver' }).el);
}

export function sair() {
  desligar?.();
  desligar = null;
}

export function faixaImagens(s) {
  if (!s.total || (s.baixadas >= s.total && !s.baixando)) return '';
  const pct = Math.round((s.baixadas / s.total) * 100);
  if (s.baixando) {
    return h('div.cartao.faixa-imagens',
      h('p', `Baixando animações para usar sem internet: ${pct}%`),
      h('div.barra', h('div.barra-cheia', { style: { width: pct + '%' } }))
    );
  }
  return h('div.cartao.faixa-imagens',
    h('p', `${s.total - s.baixadas} imagens ainda não estão no celular.`),
    h('button.botao', { onclick: () => baixarTodas() }, 'Baixar agora')
  );
}

// Montagem automática: questionário -> prévia (com troca de exercícios) -> salvar.
import { h, icone, abrirFolha, avisar } from '../ui.js';
import { db } from '../db.js';
import { carregarExercicios } from '../dados.js';
import { listarTreinos, criarTreino, apagarTreino, blocos, nomeBloco } from '../treinos.js';
import { gerarTreinos, resumoPlano, NIVEIS } from '../gerador.js';
import { miniatura, mostrarDetalhe } from '../componentes/exercicios.js';
import { abrirTroca } from './editar.js';

export const titulo = 'Montar automático';
export const aba = 'treinos';

const PADRAO = { nivel: 1, dias: 3, tempo: 60, enfase: 'equilibrado' };

export async function mostrar(el, _p, { eAtual }) {
  const dados = await carregarExercicios();
  const respostas = { ...PADRAO, ...((await db.ler('config', 'questionario')) || {}) };
  if (!eAtual()) return;

  // ---------- Questionário ----------
  function opcoes(rotulo, chave, lista) {
    const grupo = h('div.opcoes', { role: 'radiogroup', 'aria-label': rotulo });
    const desenhar = () => grupo.replaceChildren(...lista.map(([valor, texto, sub]) =>
      h('button.opcao', {
        type: 'button', role: 'radio',
        'aria-checked': String(respostas[chave] === valor),
        onclick: () => { respostas[chave] = valor; desenhar(); atualizarResumo(); },
      }, h('span.opcao-texto', texto), sub ? h('span.opcao-sub', sub) : null)
    ));
    desenhar();
    return h('section.pergunta', h('h3', rotulo), grupo);
  }

  const resumo = h('p.secundario.resumo-plano');
  function atualizarResumo() {
    const p = resumoPlano(respostas);
    resumo.textContent =
      `${p.nEx} exercícios por treino em ${p.agrupar === 2 ? 'bi-sets' : 'circuitos de 3'}, ` +
      `${p.series} séries de 12–15 repetições, descanso de ${p.descanso} s e ${p.cardio} min de cardio no fim.`;
  }

  function questionario() {
    el.replaceChildren(
      h('p.secundario', 'Foco em emagrecer e definir. Responda e o app monta uma divisão de treinos para você.'),
      opcoes('Seu nível', 'nivel', [
        [1, 'Iniciante', 'Treina há menos de 6 meses'],
        [2, 'Intermediária', '6 meses a 2 anos'],
        [3, 'Avançada', 'Mais de 2 anos'],
      ]),
      opcoes('Dias por semana', 'dias', [2, 3, 4, 5, 6].map((n) => [n, String(n)])),
      opcoes('Tempo por treino', 'tempo', [30, 45, 60, 75, 90].map((n) => [n, `${n} min`])),
      opcoes('Ênfase', 'enfase', [
        ['equilibrado', 'Corpo equilibrado'],
        ['inferiores', 'Mais pernas e glúteos'],
      ]),
      h('div.cartao', resumo),
      h('button.botao.principal', { onclick: () => { db.gravar('config', { ...respostas }, 'questionario'); previa(gerarTreinos(dados, respostas)); } },
        icone('raio'), 'Montar meus treinos')
    );
    atualizarResumo();
    window.scrollTo(0, 0);
  }

  // ---------- Prévia ----------
  function previa(treinos) {
    const cartoes = h('div');
    const desenhar = () => cartoes.replaceChildren(...treinos.map((t) => cartaoPrevia(t, desenhar)));
    desenhar();
    el.replaceChildren(
      h('p.secundario', `${NIVEIS[respostas.nivel].nome} · ${respostas.dias} dias · ${respostas.tempo} min. Toque em "Trocar" para mudar qualquer exercício por outro do mesmo músculo.`),
      cartoes,
      h('button.botao.principal', { onclick: () => salvar(treinos) }, icone('check'), 'Salvar estes treinos'),
      h('button.botao', { onclick: () => previa(gerarTreinos(dados, respostas)) }, icone('trocar'), 'Gerar outra combinação'),
      h('button.botao.fantasma', { onclick: questionario }, 'Mudar respostas')
    );
    window.scrollTo(0, 0);
  }

  function cartaoPrevia(t, redesenhar) {
    const grupos = blocos(t.itens);
    return h('article.cartao.cartao-previa',
      h('h3', t.nome),
      ...grupos.map((b) => h('div.bloco-previa' + (b.length > 1 ? '.em-bloco' : ''),
        b.length > 1 ? h('span.bloco-rotulo', nomeBloco(b.length)) : null,
        ...b.map((it) => {
          const ex = dados.porId.get(it.exId);
          const cardio = ex.grupo === 'cardio';
          return h('div.linha-previa',
            miniatura(dados, ex),
            h('button.item-nome', { type: 'button', onclick: () => mostrarDetalhe(dados, ex) },
              h('span.item-ex-nome', ex.nome),
              h('span.item-ex-info', cardio ? `${it.minutos} min` : `${it.series} × ${it.reps}`)
            ),
            h('button.botao.pequeno.botao-trocar', {
              type: 'button',
              onclick: () => abrirTroca(dados, ex, (novo) => { it.exId = novo.id; redesenhar(); }, t.itens.map((x) => x.exId)),
            }, 'Trocar')
          );
        })
      ))
    );
  }

  async function salvar(treinos) {
    const existentes = await listarTreinos();
    const gravar = async (substituir) => {
      if (substituir) for (const t of existentes) await apagarTreino(t.id);
      for (const t of treinos) await criarTreino({ nome: t.nome, itens: t.itens });
      avisar(`${treinos.length} treinos salvos`);
      location.hash = '#treinos';
    };
    if (!existentes.length) return gravar(false);
    const f = abrirFolha([
      h('p', `Você já tem ${existentes.length} treino${existentes.length > 1 ? 's' : ''}. O que fazer com ${existentes.length > 1 ? 'eles' : 'ele'}?`),
      h('button.botao.principal', { onclick: () => { f.fechar(); gravar(false); } }, 'Manter e adicionar os novos'),
      h('button.botao.perigo', { onclick: () => { f.fechar(); gravar(true); } }, 'Substituir pelos novos'),
      h('p.secundario', 'O histórico de cargas é mantido nos dois casos.'),
    ], { titulo: 'Salvar treinos' });
  }

  questionario();
}

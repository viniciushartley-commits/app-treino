// Montagem manual: editar um treino (nome, exercícios, ordem, séries, reps, carga, descanso, bi-sets).
import { h, icone, abrirFolha, campoNumero, avisar } from '../ui.js';
import { carregarExercicios } from '../dados.js';
import { obterTreino, salvarTreino, novoItem, blocos, nomeBloco } from '../treinos.js';
import { listaExercicios, miniatura, mostrarDetalhe } from '../componentes/exercicios.js';
import { ativarArrastar } from '../componentes/arrastar.js';

export const titulo = 'Editar treino';
export const aba = 'treinos';

let treino = null;
let timerSalvar = null;

function salvarDepois() {
  clearTimeout(timerSalvar);
  timerSalvar = setTimeout(() => salvarTreino(treino), 400);
}

export function sair() {
  if (timerSalvar && treino) {
    clearTimeout(timerSalvar);
    salvarTreino(treino);
  }
  timerSalvar = null;
}

export async function mostrar(el, [id]) {
  const [dados, t] = await Promise.all([carregarExercicios(), obterTreino(id)]);
  if (!t) {
    el.append(h('div.vazio', h('h2', 'Treino não encontrado'), h('a.botao', { href: '#treinos' }, 'Voltar')));
    return;
  }
  treino = t;

  const nome = h('input.campo-nome', {
    type: 'text',
    value: t.nome,
    maxlength: '40',
    'aria-label': 'Nome do treino',
    placeholder: 'Nome do treino',
    oninput: () => { treino.nome = nome.value.trim() || 'Treino'; salvarDepois(); },
  });

  const lista = h('ul.lista-itens');
  const vazio = h('p.secundario.vazio-itens', 'Nenhum exercício ainda. Toque em "Adicionar exercícios".');

  function desenhar() {
    if (treino.itens[0]) treino.itens[0].junto = false;
    const tamanhoBloco = new Map();
    for (const b of blocos(treino.itens)) for (const it of b) tamanhoBloco.set(it.uid, b.length);
    lista.replaceChildren(...treino.itens.map((it, i) => itemEl(it, i, tamanhoBloco.get(it.uid))));
    vazio.hidden = treino.itens.length > 0;
  }

  function itemEl(it, i, nBloco) {
    const ex = dados.porId.get(it.exId);
    if (!ex) return h('li', { dataset: { id: it.uid } }, 'Exercício removido da biblioteca');
    const cardio = ex.grupo === 'cardio';

    const campos = cardio
      ? h('div.item-campos',
          campoNumero({ rotulo: 'Minutos', valor: it.minutos ?? 20, min: 1, max: 180, aoMudar: (v) => { it.minutos = v ?? 20; salvarDepois(); } })
        )
      : h('div.item-campos',
          campoNumero({ rotulo: 'Séries', valor: it.series, min: 1, max: 10, aoMudar: (v) => { it.series = v ?? 1; salvarDepois(); } }),
          h('label.campo-numero',
            h('span.rotulo', 'Repetições'),
            h('input.numero.reps', {
              type: 'text', value: it.reps ?? '', maxlength: '12', placeholder: '12-15',
              'aria-label': 'Repetições',
              oninput: (e) => { it.reps = e.target.value.trim(); salvarDepois(); },
            })
          ),
          campoNumero({ rotulo: 'Carga (kg)', valor: it.carga, min: 0, max: 500, passo: 1, decimais: true, aoMudar: (v) => { it.carga = v; salvarDepois(); } }),
          campoNumero({ rotulo: 'Descanso (s)', valor: it.descanso, min: 0, max: 600, passo: 5, aoMudar: (v) => { it.descanso = v ?? 0; salvarDepois(); } })
        );

    const juntar = i > 0
      ? h('button.chip.chip-junto', {
          type: 'button',
          'aria-pressed': String(!!it.junto),
          onclick: () => { it.junto = !it.junto; salvarDepois(); desenhar(); },
        }, icone('link'), it.junto ? `${nomeBloco(nBloco)} com o anterior` : 'Fazer junto com o anterior')
      : null;

    return h('li.item-treino' + (it.junto ? '.junto' : '') + (nBloco > 1 ? '.em-bloco' : ''), { dataset: { id: it.uid } },
      juntar,
      h('div.item-cab',
        h('span.alca', { 'aria-label': 'Arrastar para reordenar', role: 'button' }, icone('arrastar')),
        miniatura(dados, ex),
        h('button.item-nome', { type: 'button', onclick: () => mostrarDetalhe(dados, ex) },
          h('span.item-ex-nome', `${i + 1}. ${ex.nome}`),
          h('span.item-ex-info', dados.grupos[ex.grupo])
        ),
        h('button.botao-icone', { 'aria-label': `Opções de ${ex.nome}`, onclick: () => menuItem(it, ex) }, icone('menu'))
      ),
      campos
    );
  }

  function menuItem(it, ex) {
    const f = abrirFolha([
      h('button.botao', { onclick: () => { f.fechar(); trocar(it, ex); } }, icone('trocar'), 'Trocar por outro equivalente'),
      h('button.botao', { onclick: () => { f.fechar(); mostrarDetalhe(dados, ex); } }, icone('buscar'), 'Ver exercício'),
      h('button.botao.perigo', {
        onclick: () => {
          treino.itens = treino.itens.filter((x) => x.uid !== it.uid);
          f.fechar();
          salvarDepois();
          desenhar();
          avisar('Exercício removido');
        },
      }, icone('lixo'), 'Remover do treino'),
    ], { titulo: ex.nome });
  }

  function trocar(it, ex) {
    abrirTroca(dados, ex, (novo) => {
      it.exId = novo.id;
      if (novo.grupo === 'cardio') it.minutos ??= 20;
      salvarDepois();
      desenhar();
      avisar(`Trocado por ${novo.nome}`);
    }, treino.itens.map((x) => x.exId));
  }

  function adicionar() {
    const botao = h('button.botao.principal', { disabled: true }, 'Escolha exercícios');
    let escolhidos = [];
    const comp = listaExercicios(dados, {
      modo: 'escolher',
      multi: true,
      aoMudarSelecao: (ids) => {
        escolhidos = ids;
        botao.disabled = !ids.length;
        botao.textContent = ids.length ? `Adicionar ${ids.length} exercício${ids.length > 1 ? 's' : ''}` : 'Escolha exercícios';
      },
    });
    const f = abrirFolha([comp.el, h('div.rodape-fixo', botao)], { titulo: 'Adicionar exercícios', cheia: true });
    botao.onclick = async () => {
      for (const exId of escolhidos) treino.itens.push(await novoItem(dados.porId.get(exId)));
      f.fechar();
      salvarDepois();
      desenhar();
      avisar(`${escolhidos.length} adicionado${escolhidos.length > 1 ? 's' : ''}`);
    };
  }

  ativarArrastar(lista, {
    alca: '.alca',
    aoSoltar: (ids) => {
      const porUid = new Map(treino.itens.map((x) => [x.uid, x]));
      treino.itens = ids.map((u) => porUid.get(u)).filter(Boolean);
      salvarDepois();
      desenhar();
    },
  });

  desenhar();
  el.append(
    h('label.rotulo-campo', { for: 'nome-treino' }, 'Nome do treino'),
    Object.assign(nome, { id: 'nome-treino' }),
    h('p.secundario.ajuda', 'Arraste pela alça ⋮⋮ para mudar a ordem. "Fazer junto com o anterior" cria bi-sets e circuitos.'),
    lista,
    vazio,
    h('button.botao', { onclick: adicionar }, icone('mais'), 'Adicionar exercícios'),
    h('a.botao.principal', { href: '#treinos', onclick: () => sair() }, icone('check'), 'Concluir')
  );
}

// Lista de exercícios equivalentes (mesmo grupo muscular) para trocar.
export function abrirTroca(dados, ex, aoEscolher, jaNoTreino = []) {
  const comp = listaExercicios(dados, {
    modo: 'escolher',
    grupo: ex.grupo,
    excluir: [ex.id, ...jaNoTreino],
    aoEscolher: (novo) => { f.fechar(); aoEscolher(novo); },
  });
  const f = abrirFolha(
    [h('p.secundario', `Trocar "${ex.nome}" por outro exercício de ${dados.grupos[ex.grupo]}:`), comp.el],
    { titulo: 'Trocar exercício', cheia: true }
  );
}

// Componentes da biblioteca: animação, miniatura, detalhe e lista com filtros.
import { h, icone, normalizar, abrirFolha } from '../ui.js';
import { urlsImagens } from '../dados.js';

function imagem(src, alt) {
  const img = h('img', { src, alt, crossorigin: 'anonymous', decoding: 'async', draggable: 'false' });
  img.addEventListener('error', () => img.closest('.anim, .mini')?.classList.add('sem-imagem'), { once: true });
  return img;
}

// As duas fotos (posição inicial e final) alternando formam a animação.
export function animacao(dados, ex, { classe = '' } = {}) {
  const [a, b] = urlsImagens(dados, ex);
  return h('div.anim' + (classe ? '.' + classe : ''),
    imagem(a, `${ex.nome}: posição inicial`),
    imagem(b, ''),
    h('span.anim-falha', 'Imagem ainda não baixada')
  );
}

export function miniatura(dados, ex) {
  const [a] = urlsImagens(dados, ex);
  const img = imagem(a, '');
  img.loading = 'lazy';
  return h('div.mini', img);
}

export function etiquetas(dados, ex) {
  return h('div.etiquetas',
    h('span.etiqueta-p.destaque-etq', dados.grupos[ex.grupo]),
    h('span.etiqueta-p', dados.equipamentos[ex.equip])
  );
}

export function conteudoDetalhe(dados, ex) {
  const outros = [...new Set([...ex.musc, ...ex.sec])].filter((m) => m !== dados.grupos[ex.grupo]);
  return [
    animacao(dados, ex, { classe: 'grande' }),
    h('h2.detalhe-nome', ex.nome),
    etiquetas(dados, ex),
    h('div.cartao.dica', h('strong', 'Dica: '), ex.dica),
    outros.length ? h('p.secundario', 'Também trabalha: ' + outros.join(', ')) : null,
  ];
}

export function mostrarDetalhe(dados, ex, extras = []) {
  return abrirFolha([...conteudoDetalhe(dados, ex), ...extras], { titulo: 'Exercício' });
}

// Lista com busca e filtros.
//   modo 'ver'      -> toque abre o detalhe
//   modo 'escolher' -> toque marca/desmarca (multi) ou escolhe (único)
export function listaExercicios(dados, {
  modo = 'ver',
  multi = false,
  grupo = '',
  equip = '',
  excluir = [],
  aoEscolher,
  aoMudarSelecao,
} = {}) {
  const estado = { grupo, equip, busca: '' };
  const selecionados = [];
  const excluidos = new Set(excluir);

  const busca = h('input.busca', {
    type: 'search',
    placeholder: 'Buscar exercício',
    'aria-label': 'Buscar exercício',
    oninput: () => { estado.busca = normalizar(busca.value.trim()); desenhar(); },
  });

  function chips(rotulo, opcoes, chave) {
    const linha = h('div.chips', { role: 'group', 'aria-label': rotulo });
    const desenharChips = () => {
      linha.replaceChildren(
        ...[['', 'Todos'], ...Object.entries(opcoes)].map(([valor, nome]) =>
          h('button.chip', {
            type: 'button',
            'aria-pressed': String(estado[chave] === valor),
            onclick: () => { estado[chave] = valor; desenharChips(); desenhar(); },
          }, nome)
        )
      );
    };
    desenharChips();
    return h('div.filtro', h('span.filtro-rotulo', rotulo), linha);
  }

  const contador = h('p.secundario.contador');
  const lista = h('ul.lista-ex');

  function desenhar() {
    const itens = dados.exercicios.filter((e) =>
      !excluidos.has(e.id) &&
      (!estado.grupo || e.grupo === estado.grupo) &&
      (!estado.equip || e.equip === estado.equip) &&
      (!estado.busca || normalizar(e.nome).includes(estado.busca))
    );
    contador.textContent = `${itens.length} exercício${itens.length === 1 ? '' : 's'}`;
    lista.replaceChildren(...itens.map(item));
    if (!itens.length) lista.append(h('li.vazio-lista', 'Nenhum exercício com esses filtros.'));
  }

  function item(ex) {
    const marcado = selecionados.includes(ex.id);
    const li = h('li.item-ex' + (marcado ? '.marcado' : ''),
      h('button.item-ex-botao', {
        type: 'button',
        'aria-pressed': modo === 'escolher' && multi ? String(marcado) : null,
        onclick: () => tocar(ex, li),
      },
        miniatura(dados, ex),
        h('span.item-ex-texto',
          h('span.item-ex-nome', ex.nome),
          h('span.item-ex-info', `${dados.grupos[ex.grupo]} · ${dados.equipamentos[ex.equip]}`)
        ),
        modo === 'escolher' && multi
          ? h('span.marcador', marcado ? icone('check') : null)
          : null
      ),
      modo === 'escolher'
        ? h('button.botao-icone.ver', { type: 'button', 'aria-label': `Ver ${ex.nome}`, onclick: () => mostrarDetalhe(dados, ex) }, icone('buscar'))
        : null
    );
    return li;
  }

  function tocar(ex, li) {
    if (modo === 'ver') return mostrarDetalhe(dados, ex);
    if (!multi) return aoEscolher?.(ex);
    const i = selecionados.indexOf(ex.id);
    if (i >= 0) selecionados.splice(i, 1);
    else selecionados.push(ex.id);
    li.replaceWith(item(ex));
    aoMudarSelecao?.([...selecionados]);
  }

  desenhar();
  return {
    el: h('div.lista-exercicios',
      h('div.busca-caixa', icone('buscar'), busca),
      chips('Músculo', dados.grupos, 'grupo'),
      chips('Equipamento', dados.equipamentos, 'equip'),
      contador,
      lista
    ),
    selecionados: () => [...selecionados],
  };
}

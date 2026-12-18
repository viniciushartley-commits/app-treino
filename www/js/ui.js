// Pequenos utilitários de interface.

// Cria elementos: h('div.cartao', {onclick}, 'texto', filho...)
export function h(seletor, props, ...filhos) {
  const [tag, ...classes] = seletor.split('.');
  const el = document.createElement(tag || 'div');
  if (classes.length) el.className = classes.join(' ');
  if (props && (typeof props !== 'object' || props instanceof Node || Array.isArray(props))) {
    filhos.unshift(props);
    props = null;
  }
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k in el && k !== 'list' && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const f of filhos.flat(Infinity)) {
    if (f === null || f === undefined || f === false) continue;
    el.append(f instanceof Node ? f : document.createTextNode(String(f)));
  }
  return el;
}

// Ícones simples (SVG inline, sem dependências).
const ICONES = {
  voltar: 'M15.4 5.4 14 4l-8 8 8 8 1.4-1.4L8.8 12z',
  fechar: 'M18.3 7.1 16.9 5.7 12 10.6 7.1 5.7 5.7 7.1l4.9 4.9-4.9 4.9 1.4 1.4 4.9-4.9 4.9 4.9 1.4-1.4-4.9-4.9z',
  mais: 'M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z',
  menos: 'M5 11h14v2H5z',
  buscar: 'M10 4a6 6 0 0 1 4.8 9.6l4.6 4.6-1.4 1.4-4.6-4.6A6 6 0 1 1 10 4zm0 2a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  check: 'M9.5 16.2 5.3 12l-1.4 1.4 5.6 5.6L20.1 8.4 18.7 7z',
  arrastar: 'M8 6h2v2H8zM14 6h2v2h-2zM8 11h2v2H8zM14 11h2v2h-2zM8 16h2v2H8zM14 16h2v2h-2z',
  trocar: 'M7 7h10.2l-2.6-2.6L16 3l5 5-5 5-1.4-1.4 2.6-2.6H7zM17 17H6.8l2.6 2.6L8 21l-5-5 5-5 1.4 1.4L6.8 15H17z',
  lixo: 'M9 3h6l1 1h4v2H4V4h4zM6 8h12l-1 13H7z',
  editar: 'M4 17.2V20h2.8l8.3-8.3-2.8-2.8zM19.7 7.3a1 1 0 0 0 0-1.4l-1.6-1.6a1 1 0 0 0-1.4 0l-1.3 1.3 2.8 2.8z',
  copiar: 'M8 3h11v13h-2V5H8zM5 7h10v14H5z',
  play: 'M8 5v14l11-7z',
  pause: 'M7 5h4v14H7zM13 5h4v14h-4z',
  menu: 'M12 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm0 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm0 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  link: 'M3.9 12a3.1 3.1 0 0 1 3.1-3.1h4V7H7a5 5 0 0 0 0 10h4v-1.9H7A3.1 3.1 0 0 1 3.9 12zM8 13h8v-2H8zm9-6h-4v1.9h4a3.1 3.1 0 0 1 0 6.2h-4V17h4a5 5 0 0 0 0-10z',
  raio: 'M11 21h-1l1-7H7.5c-.6 0-.6-.3-.4-.7L13 3h1l-1 7h3.5c.5 0 .6.3.4.7z',
};

export function icone(nome, classe = 'icone') {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', classe);
  const p = document.createElementNS(ns, 'path');
  p.setAttribute('d', ICONES[nome] || '');
  svg.append(p);
  return svg;
}

// Texto sem acentos e minúsculo, para busca.
export function normalizar(t) {
  return String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

// ===== Folha (janela que sobe de baixo). O botão "voltar" do Android fecha a folha. =====
const pilha = [];
let voltasPendentes = 0;      // history.back() chamados por nós e ainda não concluídos
const empilharDepois = [];    // pushState adiados até essas voltas terminarem

function empilharHistorico(id) {
  if (voltasPendentes) empilharDepois.push(id);
  else history.pushState({ ...(history.state || {}), folha: id }, '');
}

window.addEventListener('popstate', () => {
  if (voltasPendentes) {
    voltasPendentes--;
    if (!voltasPendentes) {
      while (empilharDepois.length) {
        history.pushState({ ...(history.state || {}), folha: empilharDepois.shift() }, '');
      }
    }
    return;
  }
  const topo = pilha[pilha.length - 1];
  if (topo && history.state?.folha !== topo.id) topo.fechar(true);
});

export function abrirFolha(conteudo, { titulo = '', cheia = false, aoFechar } = {}) {
  const id = Date.now() + Math.random();
  const corpo = h('div.folha-corpo', conteudo);
  const caixa = h(
    'div.folha' + (cheia ? '.cheia' : ''),
    { role: 'dialog', 'aria-modal': 'true', 'aria-label': titulo || 'Janela' },
    h('div.folha-topo',
      h('h2', titulo),
      h('button.botao-icone', { 'aria-label': 'Fechar', onclick: () => folha.fechar() }, icone('fechar'))
    ),
    corpo
  );
  const fundo = h('div.folha-fundo', { onclick: (e) => e.target === fundo && folha.fechar() }, caixa);
  document.body.append(fundo);
  document.body.classList.add('com-folha');
  requestAnimationFrame(() => fundo.classList.add('aberta'));

  empilharHistorico(id);

  const folha = {
    id,
    corpo,
    caixa,
    fechado: false,
    fechar(porVoltar = false) {
      if (folha.fechado) return;
      folha.fechado = true;
      pilha.splice(pilha.indexOf(folha), 1);
      fundo.remove();
      if (!pilha.length) document.body.classList.remove('com-folha');
      if (!porVoltar) {
        const adiado = empilharDepois.indexOf(id);
        if (adiado >= 0) empilharDepois.splice(adiado, 1); // fechou antes de entrar no histórico
        else if (history.state?.folha === id) { voltasPendentes++; history.back(); }
      }
      aoFechar?.();
    },
  };
  pilha.push(folha);
  return folha;
}

export function fecharTodasFolhas() {
  while (pilha.length) pilha[pilha.length - 1].fechar(true);
}

// Pergunta com botões grandes. Retorna true/false.
export function confirmar(texto, { sim = 'Confirmar', nao = 'Cancelar', perigo = false } = {}) {
  return new Promise((resolve) => {
    let resposta = false;
    const f = abrirFolha(
      [
        h('p', texto),
        h('button.botao' + (perigo ? '.perigo-cheio' : '.principal'), { onclick: () => { resposta = true; f.fechar(); } }, sim),
        h('button.botao.fantasma', { onclick: () => f.fechar() }, nao),
      ],
      { titulo: '', aoFechar: () => resolve(resposta) }
    );
  });
}

// Aviso rápido na parte de baixo.
let timerAviso;
export function avisar(texto, ms = 2500) {
  let el = document.getElementById('aviso-rapido');
  if (!el) {
    el = h('div.aviso-rapido', { id: 'aviso-rapido', role: 'status', 'aria-live': 'polite' });
    document.body.append(el);
  }
  el.textContent = texto;
  el.classList.add('visivel');
  clearTimeout(timerAviso);
  timerAviso = setTimeout(() => el.classList.remove('visivel'), ms);
}

// Campo numérico com botões − e + grandes.
export function campoNumero({ valor, min = 0, max = 999, passo = 1, rotulo, sufixo = '', aoMudar, decimais = false }) {
  const entrada = h('input.numero', {
    type: 'text',
    inputmode: decimais ? 'decimal' : 'numeric',
    value: valor ?? '',
    'aria-label': rotulo,
    placeholder: '–',
  });
  const ler = () => {
    const t = entrada.value.replace(',', '.').trim();
    if (t === '') return null;
    const n = Number(t);
    return Number.isFinite(n) ? n : null;
  };
  const definir = (n) => {
    if (n === null) entrada.value = '';
    else {
      n = Math.min(max, Math.max(min, n));
      n = decimais ? Math.round(n * 100) / 100 : Math.round(n);
      entrada.value = String(n).replace('.', ',');
    }
    aoMudar?.(n === null ? null : Number(String(n)));
  };
  entrada.addEventListener('change', () => definir(ler()));
  entrada.addEventListener('focus', () => entrada.select());
  if (valor !== null && valor !== undefined && valor !== '') entrada.value = String(valor).replace('.', ',');
  return h('label.campo-numero',
    h('span.rotulo', rotulo),
    h('div.controle',
      h('button.botao-icone', { type: 'button', 'aria-label': `Diminuir ${rotulo}`, onclick: () => definir((ler() ?? 0) - passo) }, icone('menos')),
      entrada,
      h('button.botao-icone', { type: 'button', 'aria-label': `Aumentar ${rotulo}`, onclick: () => definir((ler() ?? 0) + passo) }, icone('mais')),
    ),
    sufixo ? h('span.sufixo', sufixo) : null
  );
}

export function formatarTempo(seg) {
  seg = Math.max(0, Math.round(seg));
  const m = Math.floor(seg / 60);
  const s = seg % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

// Duração longa: "1:05:09" (cronômetro) ou texto "1 h 05 min".
export function formatarRelogio(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hh = Math.floor(total / 3600);
  const mm = Math.floor((total % 3600) / 60);
  const ss = total % 60;
  const p = (n) => String(n).padStart(2, '0');
  return hh ? `${hh}:${p(mm)}:${p(ss)}` : `${p(mm)}:${p(ss)}`;
}

export function formatarDuracao(ms) {
  const min = Math.max(0, Math.round(ms / 60000));
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} min`;
}

export function formatarCarga(kg) {
  if (kg === null || kg === undefined || kg === '') return '';
  return `${String(kg).replace('.', ',')} kg`;
}

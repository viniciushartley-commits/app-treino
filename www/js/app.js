// Ponto de entrada: navegação entre telas e registro do modo offline.
import { pedirArmazenamentoPersistente } from './db.js';
import { fecharTodasFolhas } from './ui.js';
import { contar, baixarTodas } from './imagens.js';
import * as treinos from './telas/treinos.js';
import * as biblioteca from './telas/biblioteca.js';
import * as cronometro from './telas/cronometro.js';
import * as ajustes from './telas/ajustes.js';

// Rotas: #nome/parametro1/parametro2
const telas = { treinos, biblioteca, cronometro, ajustes };
const ABA_INICIAL = 'treinos';

export function registrarTela(nome, modulo) {
  telas[nome] = modulo;
}

const elTela = document.getElementById('tela');
const elTitulo = document.getElementById('titulo');
let telaAtual = null;
let geracao = 0;

async function mostrar() {
  const [nome, ...params] = location.hash.slice(1).split('/').map(decodeURIComponent);
  const tela = telas[nome] || telas[ABA_INICIAL];
  const minha = ++geracao;

  fecharTodasFolhas();
  try { telaAtual?.sair?.(); } catch (e) { console.error(e); }
  telaAtual = tela;

  const aba = tela.aba || (telas[nome] ? nome : ABA_INICIAL);
  document.querySelectorAll('.abas a').forEach((a) => {
    if (a.dataset.aba === aba) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  document.body.classList.toggle('sem-abas', !!tela.semAbas);

  const titulo = typeof tela.titulo === 'function' ? '' : tela.titulo;
  elTitulo.textContent = titulo;
  document.title = titulo ? `${titulo} · Treino` : 'Treino';
  elTela.replaceChildren();
  window.scrollTo(0, 0);
  try {
    await tela.mostrar(elTela, params, { definirTitulo, eAtual: () => minha === geracao });
  } catch (e) {
    console.error(e);
    elTela.textContent = 'Algo deu errado ao abrir esta tela. Feche e abra o app de novo.';
  }
}

function definirTitulo(t) {
  elTitulo.textContent = t;
  document.title = `${t} · Treino`;
}

window.addEventListener('hashchange', mostrar);

// Telas que não ficam nas abas (carregadas depois para não atrasar a abertura).
const extras = [
  ['editar', './telas/editar.js'],
  ['treinar', './telas/treinar.js'],
  ['montar', './telas/montar.js'],
];
Promise.all(
  extras.map(([nome, caminho]) => import(caminho).then((m) => registrarTela(nome, m)).catch(() => {}))
).finally(mostrar);

// ===== Modo offline (service worker) =====
const elAviso = document.getElementById('aviso');

function avisarNovaVersao(sw) {
  elAviso.innerHTML = '';
  const texto = document.createElement('span');
  texto.textContent = 'Nova versão disponível';
  const botao = document.createElement('button');
  botao.className = 'botao principal';
  botao.textContent = 'Atualizar';
  botao.onclick = () => sw.postMessage({ tipo: 'atualizar' });
  elAviso.append(texto, botao);
  elAviso.hidden = false;
}

if ('serviceWorker' in navigator) {
  let recarregando = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (recarregando || !window.__temControlador) return;
    recarregando = true;
    location.reload();
  });
  window.__temControlador = !!navigator.serviceWorker.controller;

  navigator.serviceWorker.register('sw.js').then((reg) => {
    if (reg.waiting && navigator.serviceWorker.controller) avisarNovaVersao(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const novo = reg.installing;
      novo?.addEventListener('statechange', () => {
        if (novo.state === 'installed' && navigator.serviceWorker.controller) avisarNovaVersao(novo);
      });
    });
    // Procura atualização sempre que o app volta para a frente.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') reg.update().catch(() => {});
    });
  }).catch(() => {});
}

pedirArmazenamentoPersistente();

// Baixa as imagens dos exercícios em segundo plano (só as que faltam).
contar().then((s) => {
  if (s.baixadas < s.total && navigator.onLine) baixarTodas();
}).catch(() => {});

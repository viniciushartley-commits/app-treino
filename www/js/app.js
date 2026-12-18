// Ponto de entrada: navegação entre abas e registro do modo offline.
import { pedirArmazenamentoPersistente } from './db.js';
import * as treinos from './telas/treinos.js';
import * as biblioteca from './telas/biblioteca.js';
import * as cronometro from './telas/cronometro.js';
import * as ajustes from './telas/ajustes.js';

const telas = { treinos, biblioteca, cronometro, ajustes };
const ABA_INICIAL = 'treinos';

const elTela = document.getElementById('tela');
const elTitulo = document.getElementById('titulo');
let telaAtual = null;

async function mostrar() {
  const nome = location.hash.slice(1).split('/')[0] || ABA_INICIAL;
  const tela = telas[nome] || telas[ABA_INICIAL];

  telaAtual?.sair?.();
  telaAtual = tela;

  document.querySelectorAll('.abas a').forEach((a) => {
    if (a.dataset.aba === nome) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });

  elTitulo.textContent = tela.titulo;
  document.title = `${tela.titulo} · Treino`;
  elTela.replaceChildren();
  window.scrollTo(0, 0);
  await tela.mostrar(elTela);
}

window.addEventListener('hashchange', mostrar);
mostrar();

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
    if (recarregando) return;
    recarregando = true;
    location.reload();
  });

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
  });
}

pedirArmazenamentoPersistente();

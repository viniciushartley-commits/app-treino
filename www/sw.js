// Service worker: guarda o app no celular para funcionar sem internet.
importScripts('js/versao.js');

const CACHE_APP = `treino-app-${APP_VERSAO}`;
// Cache separado para as imagens dos exercícios (Etapa 2): não é apagado a cada versão.
const CACHE_IMAGENS = 'treino-imagens-v1';

// Tudo que o app precisa para abrir offline. Lista gerada por: python tools/atualizar_sw.py
const ARQUIVOS = [
  './',
  'css/app.css',
  'data/exercicios.json',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-512.png',
  'index.html',
  'js/alertas.js',
  'js/app.js',
  'js/backup.js',
  'js/componentes/arrastar.js',
  'js/componentes/exercicios.js',
  'js/config.js',
  'js/dados.js',
  'js/db.js',
  'js/gerador.js',
  'js/historico.js',
  'js/imagens.js',
  'js/telas/ajustes.js',
  'js/telas/biblioteca.js',
  'js/telas/cronometro.js',
  'js/telas/editar.js',
  'js/telas/montar.js',
  'js/telas/treinar.js',
  'js/telas/treinos.js',
  'js/treinos.js',
  'js/ui.js',
  'js/versao.js',
  'manifest.webmanifest',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    // cache: 'reload' evita pegar arquivos velhos do cache HTTP do navegador.
    caches.open(CACHE_APP).then((cache) =>
      cache.addAll(ARQUIVOS.map((url) => new Request(url, { cache: 'reload' })))
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((nomes) =>
      Promise.all(
        nomes
          .filter((n) => n.startsWith('treino-app-') && n !== CACHE_APP)
          .map((n) => caches.delete(n))
      )
    ).then(() => self.clients.claim())
  );
});

// O app pede para trocar de versão quando ela aperta "Atualizar".
self.addEventListener('message', (event) => {
  if (event.data?.tipo === 'atualizar') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  // Imagens dos exercícios: primeiro do celular; se não tiver, baixa e guarda.
  if (req.destination === 'image' && !req.url.startsWith(self.registration.scope)) {
    event.respondWith(
      caches.open(CACHE_IMAGENS).then(async (cache) => {
        const salvo = await cache.match(req);
        if (salvo) return salvo;
        const resp = await fetch(req);
        if (resp.ok || resp.type === 'opaque') cache.put(req, resp.clone());
        return resp;
      })
    );
    return;
  }

  if (!req.url.startsWith(self.registration.scope)) return;

  // No PC (localhost), para testar: busca a versão mais nova; sem servidor, usa a guardada.
  if (self.location.hostname === 'localhost' || self.location.hostname === '127.0.0.1') {
    event.respondWith(
      fetch(req).catch(() =>
        caches.match(req, { ignoreSearch: true }).then((salvo) =>
          salvo || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())
        )
      )
    );
    return;
  }

  // Arquivos do app: sempre do celular (rápido e offline).
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((salvo) => {
      if (salvo) return salvo;
      if (req.mode === 'navigate') return caches.match('index.html');
      return fetch(req);
    })
  );
});

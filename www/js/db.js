// Armazenamento local no celular (IndexedDB). Nada sai do aparelho.
// Lojas:
//   config    -> pares chave/valor (configurações, cronômetro etc.)
//   treinos   -> treinos montados (id = texto)
//   historico -> séries registradas (para "carga da última vez")

const NOME = 'app-treino';
const VERSAO_DB = 1;

let conexao = null;

function abrir() {
  if (conexao) return conexao;
  conexao = new Promise((resolve, reject) => {
    const req = indexedDB.open(NOME, VERSAO_DB);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('config')) db.createObjectStore('config');
      if (!db.objectStoreNames.contains('treinos')) db.createObjectStore('treinos', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('historico')) {
        const h = db.createObjectStore('historico', { keyPath: 'id', autoIncrement: true });
        h.createIndex('exercicio', 'exercicioId');
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return conexao;
}

function pedido(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function loja(nome, modo = 'readonly') {
  const db = await abrir();
  return db.transaction(nome, modo).objectStore(nome);
}

export const db = {
  async ler(nomeLoja, chave) {
    return pedido((await loja(nomeLoja)).get(chave));
  },
  async lerTodos(nomeLoja) {
    return pedido((await loja(nomeLoja)).getAll());
  },
  async gravar(nomeLoja, valor, chave) {
    const l = await loja(nomeLoja, 'readwrite');
    return pedido(chave === undefined ? l.put(valor) : l.put(valor, chave));
  },
  async apagar(nomeLoja, chave) {
    return pedido((await loja(nomeLoja, 'readwrite')).delete(chave));
  },
  async limpar(nomeLoja) {
    return pedido((await loja(nomeLoja, 'readwrite')).clear());
  },
};

// Pede ao navegador para não apagar os dados sozinho quando faltar espaço.
export async function pedirArmazenamentoPersistente() {
  if (!navigator.storage?.persist) return false;
  if (await navigator.storage.persisted()) return true;
  return navigator.storage.persist();
}

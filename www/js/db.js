// Armazenamento local no celular (IndexedDB). Nada sai do aparelho.
// Lojas:
//   config    -> pares chave/valor (configurações, cronômetro etc.)
//   treinos   -> treinos montados (id = texto)
//   historico -> séries registradas (para "carga da última vez")
//   sessoes   -> treinos concluídos (data, duração, séries feitas)

const NOME = 'app-treino';
const VERSAO_DB = 2;
export const LOJAS = ['config', 'treinos', 'historico', 'sessoes'];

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
        h.createIndex('exercicio', 'exId');
      } else {
        // Versão 1 criou o índice com outro campo (ainda sem dados): recria.
        const h = req.transaction.objectStore('historico');
        if (h.indexNames.contains('exercicio') && h.index('exercicio').keyPath !== 'exId') {
          h.deleteIndex('exercicio');
          h.createIndex('exercicio', 'exId');
        }
      }
      if (!db.objectStoreNames.contains('sessoes')) {
        db.createObjectStore('sessoes', { keyPath: 'id' }).createIndex('treino', 'treinoId');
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
  async porIndice(nomeLoja, indice, valor) {
    return pedido((await loja(nomeLoja)).index(indice).getAll(valor));
  },
  // Substitui todo o conteúdo de várias lojas numa só operação (usado na importação do backup).
  async substituirTudo(conteudo) {
    const banco = await abrir();
    const nomes = Object.keys(conteudo);
    return new Promise((resolve, reject) => {
      const tx = banco.transaction(nomes, 'readwrite');
      for (const nome of nomes) {
        const l = tx.objectStore(nome);
        l.clear();
        for (const item of conteudo[nome]) {
          if (nome === 'config') l.put(item.valor, item.chave);
          else l.put(item);
        }
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  },
  // Lê tudo (usado na exportação do backup).
  async exportarTudo() {
    const banco = await abrir();
    const res = {};
    await Promise.all(LOJAS.map(async (nome) => {
      if (nome === 'config') {
        const l = banco.transaction(nome).objectStore(nome);
        const [chaves, valores] = await Promise.all([pedido(l.getAllKeys()), pedido(l.getAll())]);
        res[nome] = chaves.map((chave, i) => ({ chave, valor: valores[i] }));
      } else {
        res[nome] = await pedido(banco.transaction(nome).objectStore(nome).getAll());
      }
    }));
    return res;
  },
};

// Pede ao navegador para não apagar os dados sozinho quando faltar espaço.
export async function pedirArmazenamentoPersistente() {
  if (!navigator.storage?.persist) return false;
  if (await navigator.storage.persisted()) return true;
  return navigator.storage.persist();
}

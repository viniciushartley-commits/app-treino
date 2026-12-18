// Download das imagens dos exercícios para o celular (opção B: não ficam no repositório).
// As imagens vêm do projeto original (free-exercise-db via jsDelivr) e são guardadas no
// Cache Storage; o service worker as entrega mesmo sem internet.
import { carregarExercicios, urlsImagens } from './dados.js';

export const CACHE_IMAGENS = 'treino-imagens-v1';
const SIMULTANEOS = 4;

const ouvintes = new Set();
let estadoAtual = { total: 0, baixadas: 0, baixando: false, erros: 0 };
let emAndamento = null;

function avisarOuvintes() {
  for (const fn of ouvintes) fn({ ...estadoAtual });
}

export function aoMudarEstado(fn) {
  ouvintes.add(fn);
  fn({ ...estadoAtual });
  return () => ouvintes.delete(fn);
}

async function todasUrls() {
  const dados = await carregarExercicios();
  return dados.exercicios.flatMap((ex) => urlsImagens(dados, ex));
}

export async function contar() {
  const urls = await todasUrls();
  const cache = await caches.open(CACHE_IMAGENS);
  const chaves = new Set((await cache.keys()).map((r) => r.url));
  estadoAtual.total = urls.length;
  estadoAtual.baixadas = urls.filter((u) => chaves.has(u)).length;
  avisarOuvintes();
  return { ...estadoAtual };
}

export function baixarTodas() {
  if (emAndamento) return emAndamento;
  emAndamento = (async () => {
    const urls = await todasUrls();
    const cache = await caches.open(CACHE_IMAGENS);
    const chaves = new Set((await cache.keys()).map((r) => r.url));
    const faltam = urls.filter((u) => !chaves.has(u));
    estadoAtual = { total: urls.length, baixadas: urls.length - faltam.length, baixando: faltam.length > 0, erros: 0 };
    avisarOuvintes();

    let i = 0;
    async function trabalhador() {
      while (i < faltam.length) {
        const url = faltam[i++];
        try {
          const resp = await fetch(url, { mode: 'cors' });
          if (!resp.ok) throw new Error(resp.status);
          await cache.put(url, resp);
          estadoAtual.baixadas++;
        } catch {
          estadoAtual.erros++;
        }
        avisarOuvintes();
      }
    }
    await Promise.all(Array.from({ length: SIMULTANEOS }, trabalhador));
    estadoAtual.baixando = false;
    avisarOuvintes();
    emAndamento = null;
    return { ...estadoAtual };
  })();
  return emAndamento;
}

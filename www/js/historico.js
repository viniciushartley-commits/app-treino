// Histórico: séries feitas, treino em andamento e treinos concluídos.
import { db } from './db.js';

// ----- Treino em andamento (sobrevive a fechar o app) -----
export function sessaoEmAndamento() {
  return db.ler('config', 'sessaoAtual');
}

export function salvarSessaoAtual(s) {
  return db.gravar('config', s, 'sessaoAtual');
}

export function limparSessaoAtual() {
  return db.apagar('config', 'sessaoAtual');
}

// ----- Séries -----
export async function registrarSerie({ exId, sessaoId, serie, carga, reps }) {
  return db.gravar('historico', { exId, sessaoId, serie, carga, reps, data: Date.now() });
}

export function apagarSerie(id) {
  return db.apagar('historico', id);
}

// Carga usada na última vez (de um treino anterior) neste exercício.
export async function ultimaCarga(exId, sessaoAtualId) {
  const regs = (await db.porIndice('historico', 'exercicio', exId))
    .filter((r) => r.sessaoId !== sessaoAtualId);
  if (!regs.length) return null;
  regs.sort((a, b) => b.data - a.data);
  const sessao = regs[0].sessaoId;
  const daSessao = regs.filter((r) => r.sessaoId === sessao);
  const comCarga = daSessao.filter((r) => r.carga !== null && r.carga !== undefined && r.carga !== '');
  const carga = comCarga.length ? Math.max(...comCarga.map((r) => Number(r.carga))) : null;
  return { carga, series: daSessao.length, data: regs[0].data };
}

// ----- Sessões concluídas -----
export function salvarSessao(s) {
  return db.gravar('sessoes', s);
}

export async function ultimaSessaoPorTreino() {
  const todas = await db.lerTodos('sessoes');
  const mapa = new Map();
  for (const s of todas) {
    const atual = mapa.get(s.treinoId);
    if (!atual || (s.fim || s.inicio) > (atual.fim || atual.inicio)) mapa.set(s.treinoId, s);
  }
  return mapa;
}

export async function listarSessoes() {
  return (await db.lerTodos('sessoes')).sort((a, b) => (b.fim || b.inicio) - (a.fim || a.inicio));
}

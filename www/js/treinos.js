// Treinos montados (guardados no celular).
// Formato:
//   { id, nome, criadoEm, atualizadoEm, ordem,
//     itens: [{ uid, exId, series, reps, carga, descanso, junto, minutos }] }
//   - junto: true = faz em sequência com o item anterior (bi-set / circuito)
//   - minutos: usado no lugar de séries/repetições nos exercícios de cardio
import { db } from './db.js';
import { obterConfig } from './config.js';

export function novoId() {
  return crypto.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
}

export async function listarTreinos() {
  const todos = await db.lerTodos('treinos');
  return todos.sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0) || a.criadoEm - b.criadoEm);
}

export function obterTreino(id) {
  return db.ler('treinos', id);
}

export async function salvarTreino(t) {
  t.atualizadoEm = Date.now();
  await db.gravar('treinos', t);
  return t;
}

export function apagarTreino(id) {
  return db.apagar('treinos', id);
}

async function proximaOrdem() {
  const todos = await db.lerTodos('treinos');
  return todos.reduce((m, t) => Math.max(m, t.ordem ?? 0), 0) + 1;
}

export async function criarTreino(dados = {}) {
  const todos = await listarTreinos();
  const letra = String.fromCharCode(65 + (todos.length % 26));
  const agora = Date.now();
  const t = {
    id: novoId(),
    nome: `Treino ${letra}`,
    itens: [],
    ...dados,
    criadoEm: agora,
    atualizadoEm: agora,
    ordem: await proximaOrdem(),
  };
  await db.gravar('treinos', t);
  return t;
}

export async function duplicarTreino(id) {
  const t = await obterTreino(id);
  if (!t) return null;
  return criarTreino({
    nome: `${t.nome} (cópia)`,
    itens: t.itens.map((i) => ({ ...i, uid: novoId() })),
  });
}

export async function novoItem(ex) {
  const cfg = await obterConfig();
  if (ex.grupo === 'cardio') {
    return { uid: novoId(), exId: ex.id, series: 1, reps: '', carga: null, descanso: 0, junto: false, minutos: 20 };
  }
  return {
    uid: novoId(),
    exId: ex.id,
    series: 3,
    reps: '12-15',
    carga: null,
    descanso: cfg.descanso,
    junto: false,
  };
}

// Agrupa itens seguidos marcados como "junto" (bi-set / circuito).
export function blocos(itens) {
  const res = [];
  for (const it of itens) {
    if (it.junto && res.length) res[res.length - 1].push(it);
    else res.push([it]);
  }
  return res;
}

export function nomeBloco(n) {
  if (n === 2) return 'Bi-set';
  if (n === 3) return 'Tri-set';
  return 'Circuito';
}

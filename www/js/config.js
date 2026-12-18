// Configurações do app (guardadas no celular).
import { db } from './db.js';

export const PADRAO = {
  descanso: 45,              // segundos de descanso padrão para exercícios novos
  mostrarUltimaCarga: true,  // mostrar "carga da última vez" no modo treino
  vibracao: true,            // vibrar no fim do descanso
  som: true,                 // bipe no fim do descanso
  ultimoBackup: null,        // data do último backup exportado
};

let cache = null;

export async function obterConfig() {
  if (!cache) cache = { ...PADRAO, ...((await db.ler('config', 'ajustes')) || {}) };
  return { ...cache };
}

// Os salvamentos entram numa fila para dois ajustes seguidos não se sobrescreverem.
let fila = Promise.resolve();

export function salvarConfig(parcial) {
  fila = fila.catch(() => {}).then(async () => {
    cache = { ...(await obterConfig()), ...parcial };
    await db.gravar('config', cache, 'ajustes');
    return { ...cache };
  });
  return fila;
}

export function esquecerConfig() {
  cache = null;
}

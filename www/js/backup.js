// Backup em arquivo: exportar e importar todos os dados do app.
import { db, LOJAS } from './db.js';
import { salvarConfig, esquecerConfig } from './config.js';

const APP = 'app-treino';
const FORMATO = 1;

function nomeArquivo() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `treino-backup-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.json`;
}

async function montarArquivo() {
  const dados = await db.exportarTudo();
  const conteudo = {
    app: APP,
    formato: FORMATO,
    versaoApp: window.APP_VERSAO,
    exportadoEm: new Date().toISOString(),
    dados,
  };
  const blob = new Blob([JSON.stringify(conteudo)], { type: 'application/json' });
  return { blob, nome: nomeArquivo(), resumo: resumir(dados) };
}

function resumir(dados) {
  return {
    treinos: dados.treinos?.length || 0,
    series: dados.historico?.length || 0,
    sessoes: dados.sessoes?.length || 0,
  };
}

async function marcarBackupFeito() {
  await salvarConfig({ ultimoBackup: Date.now() });
}

// Baixa o arquivo (vai para a pasta Downloads do celular).
export async function exportarBackup() {
  const { blob, nome, resumo } = await montarArquivo();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  await marcarBackupFeito();
  return { nome, ...resumo };
}

export function podeCompartilhar() {
  try {
    const f = new File(['{}'], 'teste.json', { type: 'application/json' });
    return !!navigator.canShare?.({ files: [f] });
  } catch {
    return false;
  }
}

// Abre o menu "Compartilhar" do Android (Drive, WhatsApp, e-mail...).
export async function compartilharBackup() {
  const { blob, nome, resumo } = await montarArquivo();
  const arquivo = new File([blob], nome, { type: 'application/json' });
  await navigator.share({ files: [arquivo], title: 'Backup do app de treino' });
  await marcarBackupFeito();
  return { nome, ...resumo };
}

// Lê e confere o arquivo. Não grava nada.
export async function lerBackup(arquivo) {
  if (arquivo.size > 50 * 1024 * 1024) throw new Error('Arquivo grande demais para ser um backup deste app.');
  let conteudo;
  try {
    conteudo = JSON.parse(await arquivo.text());
  } catch {
    throw new Error('Este arquivo não é um backup válido (não é JSON).');
  }
  if (conteudo?.app !== APP || !conteudo.dados) throw new Error('Este arquivo não é um backup deste app.');
  if (conteudo.formato > FORMATO) throw new Error('Este backup é de uma versão mais nova do app. Atualize o app e tente de novo.');
  const dados = {};
  for (const loja of LOJAS) {
    const lista = conteudo.dados[loja] ?? [];
    if (!Array.isArray(lista)) throw new Error('Backup danificado.');
    dados[loja] = lista;
  }
  for (const t of dados.treinos) {
    if (typeof t?.id !== 'string' || !Array.isArray(t.itens)) throw new Error('Backup danificado (treino inválido).');
  }
  for (const c of dados.config) {
    if (typeof c?.chave !== 'string') throw new Error('Backup danificado (configuração inválida).');
  }
  return { dados, resumo: resumir(dados), exportadoEm: conteudo.exportadoEm };
}

// Substitui tudo que está no celular pelo conteúdo do backup.
export async function aplicarBackup(dados) {
  // O treino em andamento não vem de outro aparelho.
  dados.config = dados.config.filter((c) => c.chave !== 'sessaoAtual');
  await db.substituirTudo(dados);
  esquecerConfig();
}

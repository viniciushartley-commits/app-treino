// Configurações, backup e informações do aparelho.
import { h, icone, campoNumero, confirmar, avisar, abrirFolha } from '../ui.js';
import { obterConfig, salvarConfig } from '../config.js';
import { listarTreinos, salvarTreino } from '../treinos.js';
import { contar, baixarTodas, aoMudarEstado } from '../imagens.js';
import { exportarBackup, compartilharBackup, podeCompartilhar, lerBackup, aplicarBackup } from '../backup.js';
import { liberarSom, bipe, vibrar } from '../alertas.js';

export const titulo = 'Ajustes';

let desligar = null;

export function sair() {
  desligar?.();
  desligar = null;
}

function chave(rotulo, descricao, valor, aoMudar) {
  const botao = h('button.chave', {
    type: 'button', role: 'switch', 'aria-checked': String(valor), 'aria-label': rotulo,
    onclick: () => {
      valor = !valor;
      botao.setAttribute('aria-checked', String(valor));
      aoMudar(valor);
    },
  }, h('span.chave-bolinha'));
  return h('div.linha-ajuste',
    h('div.linha-ajuste-texto', h('span', rotulo), descricao ? h('span.secundario', descricao) : null),
    botao
  );
}

function quando(ms) {
  if (!ms) return 'nunca';
  const dias = Math.floor((Date.now() - ms) / 86400000);
  const data = new Date(ms).toLocaleDateString('pt-BR');
  return dias === 0 ? `hoje (${data})` : dias === 1 ? `ontem (${data})` : `há ${dias} dias (${data})`;
}

export async function mostrar(el, _p, { eAtual }) {
  const cfg = await obterConfig();
  if (!eAtual()) return;

  // ---------- Treino ----------
  const secTreino = h('section.cartao',
    h('h3', 'Treino'),
    h('div.linha-ajuste.coluna',
      h('div.linha-ajuste-texto', h('span', 'Descanso padrão'), h('span.secundario', 'Usado nos exercícios que você adicionar daqui em diante.')),
      campoNumero({
        rotulo: 'Segundos', valor: cfg.descanso, min: 0, max: 300, passo: 5,
        aoMudar: (v) => { cfg.descanso = v ?? 0; salvarConfig({ descanso: cfg.descanso }); },
      }),
      h('button.botao.pequeno.fantasma', { onclick: aplicarDescansoEmTodos }, 'Usar este descanso em todos os treinos')
    ),
    chave('Carga da última vez', 'Mostra no modo treino quanto você usou da última vez.', cfg.mostrarUltimaCarga,
      (v) => salvarConfig({ mostrarUltimaCarga: v })),
    chave('Vibrar no fim do descanso', null, cfg.vibracao, (v) => { salvarConfig({ vibracao: v }); if (v) vibrar([200, 100, 200]); }),
    chave('Som no fim do descanso', null, cfg.som, (v) => { salvarConfig({ som: v }); if (v) { liberarSom(); bipe(); } }),
    h('div.linha-botoes',
      h('button.botao.pequeno', { onclick: () => vibrar([300, 150, 300]) }, 'Testar vibração'),
      h('button.botao.pequeno', { onclick: () => { liberarSom(); bipe(); } }, 'Testar som')
    )
  );

  async function aplicarDescansoEmTodos() {
    const ok = await confirmar(`Colocar ${cfg.descanso} s de descanso em todos os exercícios de todos os treinos (menos o cardio)?`, { sim: 'Aplicar' });
    if (!ok) return;
    const treinos = await listarTreinos();
    for (const t of treinos) {
      for (const it of t.itens) if (!it.minutos) it.descanso = cfg.descanso;
      await salvarTreino(t);
    }
    avisar('Descanso atualizado em todos os treinos');
  }

  // ---------- Backup ----------
  const textoBackup = h('p.secundario', `Último backup: ${quando(cfg.ultimoBackup)}`);
  const entradaArquivo = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: importar });
  const secBackup = h('section.cartao',
    h('h3', 'Backup'),
    h('p', 'Salve um arquivo com seus treinos e histórico. Use para não perder nada ao trocar de celular ou limpar os dados do navegador.'),
    textoBackup,
    h('button.botao.principal', { onclick: exportar }, icone('copiar'), 'Salvar backup no celular'),
    podeCompartilhar()
      ? h('button.botao', { onclick: compartilhar }, 'Enviar backup (Drive, WhatsApp...)')
      : null,
    h('button.botao', { onclick: () => entradaArquivo.click() }, 'Restaurar de um backup'),
    entradaArquivo
  );

  async function exportar() {
    try {
      const r = await exportarBackup();
      textoBackup.textContent = `Último backup: ${quando(Date.now())}`;
      avisar(`Backup salvo em Downloads: ${r.nome}`, 4000);
    } catch (e) {
      avisar('Não foi possível salvar o backup.');
      console.error(e);
    }
  }

  async function compartilhar() {
    try {
      await compartilharBackup();
      textoBackup.textContent = `Último backup: ${quando(Date.now())}`;
    } catch (e) {
      if (e?.name !== 'AbortError') avisar('Não foi possível enviar o backup.');
    }
  }

  async function importar() {
    const arquivo = entradaArquivo.files[0];
    entradaArquivo.value = '';
    if (!arquivo) return;
    let lido;
    try {
      lido = await lerBackup(arquivo);
    } catch (e) {
      abrirFolha([h('p', e.message)], { titulo: 'Não deu para restaurar' });
      return;
    }
    const r = lido.resumo;
    const data = lido.exportadoEm ? new Date(lido.exportadoEm).toLocaleString('pt-BR') : 'data desconhecida';
    const ok = await confirmar(
      `Backup de ${data}: ${r.treinos} treino(s), ${r.sessoes} treino(s) feitos e ${r.series} séries registradas. ` +
      'Restaurar vai SUBSTITUIR tudo o que está neste celular agora.',
      { sim: 'Substituir e restaurar', perigo: true }
    );
    if (!ok) return;
    await aplicarBackup(lido.dados);
    avisar('Backup restaurado');
    setTimeout(() => { location.hash = '#treinos'; location.reload(); }, 800);
  }

  // ---------- Animações ----------
  const estadoImagens = h('p.secundario');
  const botaoImagens = h('button.botao', { onclick: () => baixarTodas() }, 'Baixar animações agora');
  const secImagens = h('section.cartao',
    h('h3', 'Animações dos exercícios'),
    h('p', 'As fotos vêm do projeto original e ficam guardadas no celular para funcionar sem internet.'),
    estadoImagens,
    botaoImagens
  );
  desligar = aoMudarEstado((s) => {
    if (!s.total) { estadoImagens.textContent = 'Verificando…'; return; }
    const completo = s.baixadas >= s.total;
    estadoImagens.textContent = s.baixando
      ? `Baixando: ${s.baixadas} de ${s.total}`
      : completo ? `Todas no celular (${s.total} imagens)` : `${s.baixadas} de ${s.total} no celular${s.erros ? ' (sem internet?)' : ''}`;
    botaoImagens.hidden = completo || s.baixando;
  });
  contar();

  // ---------- Aparelho ----------
  const offline = !!navigator.serviceWorker?.controller;
  const instalado = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const persistente = (await navigator.storage?.persisted?.()) ?? false;
  const linha = (rotulo, valor, ok) => h('li', h('span', rotulo), h('span' + (ok === undefined ? '' : ok ? '.ok' : '.nao'), valor));
  const secAparelho = h('section.cartao',
    h('h3', 'Este aparelho'),
    h('ul.lista-info',
      linha('Funciona sem internet', offline ? 'Sim' : 'Ainda não', offline),
      linha('Instalado na tela inicial', instalado ? 'Sim' : 'Não', instalado),
      linha('Dados protegidos', persistente ? 'Sim' : 'Não', persistente),
      linha('Manter tela acesa', 'wakeLock' in navigator ? 'Suportado' : 'Não suportado', 'wakeLock' in navigator),
      linha('Vibração', 'vibrate' in navigator ? 'Suportada' : 'Não suportada', 'vibrate' in navigator)
    ),
    h('p.secundario.nota-aparelho', '"Funciona sem internet" vira "Sim" a partir da segunda abertura. "Dados protegidos" costuma virar "Sim" depois de instalar o app.')
  );

  const secSobre = h('section.cartao.sobre',
    h('h3', 'Sobre'),
    h('p.secundario', `Versão ${window.APP_VERSAO}. Seus dados ficam só neste celular.`),
    h('p.secundario', 'Exercícios: free-exercise-db (github.com/yuhonas/free-exercise-db). Textos em domínio público, traduzidos para o português. As fotos pertencem aos autores originais.')
  );

  el.append(secTreino, secBackup, secImagens, secAparelho, secSobre);
}

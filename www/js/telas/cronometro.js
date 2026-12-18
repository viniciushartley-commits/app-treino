// Cronômetro: o tempo é calculado pelo horário de início salvo, então continua certo
// mesmo se o app for fechado ou a tela bloqueada.
import { h, icone, confirmar, formatarRelogio } from '../ui.js';
import { db } from '../db.js';

export const titulo = 'Cronômetro';

const CHAVE = 'cronometro';
let relogio = null;

async function ler() {
  return (await db.ler('config', CHAVE)) || { inicio: null, acumulado: 0, primeiroInicio: null };
}

function gravar(c) {
  return db.gravar('config', c, CHAVE);
}

function decorrido(c) {
  return c.acumulado + (c.inicio ? Date.now() - c.inicio : 0);
}

function hora(ms) {
  return new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

export function sair() {
  clearInterval(relogio);
  relogio = null;
}

export async function mostrar(el) {
  let c = await ler();

  const visor = h('div.crono-visor', { role: 'timer', 'aria-live': 'off' });
  const estado = h('p.crono-estado');
  const botoes = h('div.crono-botoes');

  function desenhar() {
    const rodando = !!c.inicio;
    visor.classList.toggle('rodando', rodando);
    estado.textContent = rodando
      ? `Rodando desde as ${hora(c.primeiroInicio || c.inicio)}`
      : c.acumulado ? 'Parado' : 'Pronto para começar';

    if (rodando) {
      botoes.replaceChildren(
        h('button.botao.botao-crono.parar', { onclick: parar }, icone('pause'), 'Parar')
      );
    } else if (c.acumulado) {
      botoes.replaceChildren(
        h('button.botao.principal.botao-crono', { onclick: iniciar }, icone('play'), 'Continuar'),
        h('button.botao.fantasma', { onclick: zerar }, 'Zerar')
      );
    } else {
      botoes.replaceChildren(
        h('button.botao.principal.botao-crono', { onclick: iniciar }, icone('play'), 'Iniciar')
      );
    }
    tique();
  }

  function tique() {
    visor.textContent = formatarRelogio(decorrido(c));
  }

  async function iniciar() {
    const agora = Date.now();
    c = { ...c, inicio: agora, primeiroInicio: c.primeiroInicio || agora };
    await gravar(c);
    navigator.vibrate?.(30);
    desenhar();
  }

  async function parar() {
    c = { ...c, acumulado: decorrido(c), inicio: null };
    await gravar(c);
    navigator.vibrate?.(30);
    desenhar();
  }

  async function zerar() {
    if (!(await confirmar('Zerar o cronômetro?', { sim: 'Zerar' }))) return;
    c = { inicio: null, acumulado: 0, primeiroInicio: null };
    await gravar(c);
    desenhar();
  }

  el.append(
    h('div.crono',
      visor,
      estado,
      botoes,
      h('p.secundario.centro.crono-nota', 'Pode fechar o app ou bloquear a tela: o tempo continua contando.')
    )
  );
  desenhar();
  relogio = setInterval(tique, 200);
}

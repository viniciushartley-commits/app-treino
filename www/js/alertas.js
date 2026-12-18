// Vibração, som e tela acesa.

// ----- Som (bipe gerado na hora, sem arquivo) -----
let ctx = null;

// Precisa ser chamado num toque da usuária (o navegador só libera som depois de uma interação).
export function liberarSom() {
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
  } catch { /* sem som neste aparelho */ }
}

export function bipe({ vezes = 3, freq = 880, duracao = 0.15, intervalo = 0.22 } = {}) {
  if (!ctx) return;
  const agora = ctx.currentTime + 0.02;
  for (let i = 0; i < vezes; i++) {
    const osc = ctx.createOscillator();
    const ganho = ctx.createGain();
    const t = agora + i * intervalo;
    const f = i === vezes - 1 ? freq * 1.5 : freq;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, t);
    ganho.gain.setValueAtTime(0.0001, t);
    ganho.gain.exponentialRampToValueAtTime(0.4, t + 0.01);
    ganho.gain.exponentialRampToValueAtTime(0.0001, t + duracao);
    osc.connect(ganho).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duracao + 0.02);
  }
}

export function vibrar(padrao = [300, 150, 300, 150, 500]) {
  try { navigator.vibrate?.(padrao); } catch { /* sem vibração */ }
}

// ----- Tela acesa (Wake Lock) -----
let trava = null;
let querTelaAcesa = false;

async function pedirTrava() {
  if (!querTelaAcesa || !('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
  try {
    trava = await navigator.wakeLock.request('screen');
    trava.addEventListener('release', () => { trava = null; });
  } catch { /* aparelho recusou (ex.: bateria fraca) */ }
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && querTelaAcesa && !trava) pedirTrava();
});

export function manterTelaAcesa(ligar) {
  querTelaAcesa = ligar;
  if (ligar) pedirTrava();
  else if (trava) { trava.release().catch(() => {}); trava = null; }
}

export function telaAcesaAtiva() {
  return !!trava;
}

import { contar } from '../imagens.js';

export const titulo = 'Ajustes';

function linha(rotulo, valor, ok) {
  const cls = ok === undefined ? '' : ok ? 'ok' : 'nao';
  return `<li><span>${rotulo}</span><span class="${cls}">${valor}</span></li>`;
}

export async function mostrar(el) {
  const offline = !!navigator.serviceWorker?.controller;
  const instalado =
    matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const persistente = (await navigator.storage?.persisted?.()) ?? false;
  const wakeLock = 'wakeLock' in navigator;
  const vibra = 'vibrate' in navigator;
  const img = await contar().catch(() => ({ total: 0, baixadas: 0 }));
  const imgOk = img.total > 0 && img.baixadas >= img.total;

  el.innerHTML = `
    <div class="vazio" style="padding-top:16px;padding-bottom:24px">
      <span class="etiqueta">Em breve · Etapa 7</span>
      <p>Descanso padrão, carga anterior, vibração, som e backup ficarão aqui.</p>
    </div>

    <section class="cartao">
      <h3 style="margin-bottom:6px">Este aparelho</h3>
      <ul class="lista-info">
        ${linha('Versão do app', window.APP_VERSAO)}
        ${linha('Funciona sem internet', offline ? 'Sim' : 'Ainda não', offline)}
        ${linha('Animações no celular', `${img.baixadas} de ${img.total}`, imgOk)}
        ${linha('Instalado na tela inicial', instalado ? 'Sim' : 'Não', instalado)}
        ${linha('Dados protegidos', persistente ? 'Sim' : 'Não', persistente)}
        ${linha('Manter tela acesa', wakeLock ? 'Suportado' : 'Não suportado', wakeLock)}
        ${linha('Vibração', vibra ? 'Suportada' : 'Não suportada', vibra)}
      </ul>
    </section>

    <button class="botao" id="testar-vibracao">Testar vibração</button>
    <p class="secundario" style="margin-top:16px">
      "Funciona sem internet" vira "Sim" a partir da segunda vez que o app é aberto.
      "Dados protegidos" costuma virar "Sim" depois de instalar na tela inicial.
    </p>`;

  el.querySelector('#testar-vibracao').onclick = () => {
    if (!vibra) return alert('Este navegador não permite vibrar.');
    navigator.vibrate([200, 100, 200]);
  };
}

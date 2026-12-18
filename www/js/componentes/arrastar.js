// Reordenar itens de uma lista arrastando pela alça (funciona com dedo e mouse).
//   ativarArrastar(ul, { alca: '.alca', aoSoltar: (ids) => ... })
// Cada <li> precisa de data-id.
export function ativarArrastar(lista, { alca = '.alca', aoSoltar } = {}) {
  let item = null;
  let inicioY = 0;
  let ultimoY = 0;
  let rolagem = null;

  function aoMover(y) {
    ultimoY = y;
    let dy = y - inicioY;
    item.style.transform = `translateY(${dy}px)`;

    const prox = item.nextElementSibling;
    const ant = item.previousElementSibling;
    if (prox && dy > prox.offsetHeight / 2) {
      const antes = item.offsetTop;
      lista.insertBefore(prox, item);
      inicioY += item.offsetTop - antes;
    } else if (ant && dy < -ant.offsetHeight / 2) {
      const antes = item.offsetTop;
      lista.insertBefore(item, ant);
      inicioY += item.offsetTop - antes;
    }
    dy = y - inicioY;
    item.style.transform = `translateY(${dy}px)`;
  }

  function rolarSePreciso() {
    if (!item) return;
    const margem = 90;
    let passo = 0;
    if (ultimoY < margem) passo = -8;
    else if (ultimoY > innerHeight - margem) passo = 8;
    if (passo) {
      const antes = scrollY;
      scrollBy(0, passo);
      inicioY -= scrollY - antes;
      aoMover(ultimoY);
    }
    rolagem = requestAnimationFrame(rolarSePreciso);
  }

  lista.addEventListener('pointerdown', (e) => {
    const a = e.target.closest(alca);
    if (!a || !lista.contains(a)) return;
    e.preventDefault();
    item = a.closest('li');
    inicioY = e.clientY;
    ultimoY = e.clientY;
    a.setPointerCapture(e.pointerId);
    item.classList.add('arrastando');
    navigator.vibrate?.(15);
    rolagem = requestAnimationFrame(rolarSePreciso);

    const mover = (ev) => aoMover(ev.clientY);
    const soltar = () => {
      a.removeEventListener('pointermove', mover);
      a.removeEventListener('pointerup', soltar);
      a.removeEventListener('pointercancel', soltar);
      cancelAnimationFrame(rolagem);
      item.classList.remove('arrastando');
      item.style.transform = '';
      item = null;
      aoSoltar?.([...lista.children].map((li) => li.dataset.id).filter(Boolean));
    };
    a.addEventListener('pointermove', mover);
    a.addEventListener('pointerup', soltar);
    a.addEventListener('pointercancel', soltar);
  });
}

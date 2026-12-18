export const titulo = 'Cronômetro';

export function mostrar(el) {
  el.innerHTML = `
    <div class="vazio">
      <span class="etiqueta">Em breve · Etapa 5</span>
      <h2>Cronômetro do treino</h2>
      <p>Iniciar e parar, mostrando o tempo total. Continua certo mesmo com o app fechado ou a tela bloqueada.</p>
    </div>`;
}

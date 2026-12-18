// Modo treino: um exercício por vez, marcar séries, descanso automático com vibração e som.
import { h, icone, abrirFolha, confirmar, campoNumero, formatarTempo, formatarRelogio, formatarDuracao, formatarCarga } from '../ui.js';
import { carregarExercicios } from '../dados.js';
import { obterTreino, blocos, nomeBloco, novoId } from '../treinos.js';
import { obterConfig } from '../config.js';
import {
  sessaoEmAndamento, salvarSessaoAtual, limparSessaoAtual,
  registrarSerie, apagarSerie, ultimaCarga, salvarSessao,
} from '../historico.js';
import { animacao } from '../componentes/exercicios.js';
import { liberarSom, bipe, vibrar, manterTelaAcesa } from '../alertas.js';

export const titulo = 'Treino';
export const aba = 'treinos';
export const semAbas = true;

let relogio = null;

export function sair() {
  clearInterval(relogio);
  relogio = null;
  manterTelaAcesa(false);
}

// Salva o que foi feito como treino concluído (também usado ao encerrar antes do fim).
async function concluirSessao(s) {
  const series = Object.values(s.feitas || {}).reduce((n, f) => n + f.length, 0);
  const fim = Date.now();
  if (series > 0) {
    await salvarSessao({
      id: s.id,
      treinoId: s.treinoId,
      nome: s.nome,
      inicio: s.inicio,
      fim,
      series,
      exercicios: Object.values(s.feitas).filter((f) => f.length).length,
    });
  }
  await limparSessaoAtual();
  return { series, duracao: fim - s.inicio };
}

export async function mostrar(el, [id], { definirTitulo, eAtual }) {
  const [dados, treino, cfg, emAndamento] = await Promise.all([
    carregarExercicios(), obterTreino(id), obterConfig(), sessaoEmAndamento(),
  ]);
  if (!eAtual()) return;
  if (!treino) {
    el.append(h('div.vazio', h('h2', 'Treino não encontrado'), h('a.botao', { href: '#treinos' }, 'Voltar')));
    return;
  }
  if (!treino.itens.length) {
    el.append(h('div.vazio', h('h2', 'Este treino está vazio'), h('a.botao.principal', { href: `#editar/${treino.id}` }, 'Adicionar exercícios')));
    return;
  }
  definirTitulo(treino.nome);

  let s = emAndamento;
  if (s && s.treinoId !== treino.id) {
    const ok = await confirmar(
      `Você tem "${s.nome}" em andamento. Encerrar aquele (o que foi feito fica salvo) e começar "${treino.nome}"?`,
      { sim: 'Começar este', nao: 'Voltar' }
    );
    if (!ok) { location.hash = '#treinos'; return; }
    await concluirSessao(s);
    s = null;
  }
  if (!s) {
    s = { id: novoId(), treinoId: treino.id, nome: treino.nome, inicio: Date.now(), pos: 0, feitas: {}, cargas: {}, descanso: null, cardio: null };
  }
  s.feitas ||= {};
  s.cargas ||= {};
  const salvar = () => salvarSessaoAtual(s);
  await salvar();
  manterTelaAcesa(true);

  const ultimas = new Map();
  await Promise.all(treino.itens.map(async (it) => ultimas.set(it.exId, await ultimaCarga(it.exId, s.id))));

  const lista = blocos(treino.itens);
  const exDe = (it) => dados.porId.get(it.exId);
  const eCardio = (it) => exDe(it)?.grupo === 'cardio';
  const alvo = (it) => (eCardio(it) ? 1 : Math.max(1, it.series || 1));
  const feitasDe = (it) => s.feitas[it.uid] || [];
  const cargaAtual = (it) =>
    s.cargas[it.uid] ?? (cfg.mostrarUltimaCarga ? ultimas.get(it.exId)?.carga : null) ?? it.carga ?? null;

  // Próxima série a fazer no bloco (bi-set/circuito alterna os exercícios a cada rodada).
  function proxima(bloco) {
    const max = Math.max(...bloco.map(alvo));
    for (let r = 1; r <= max; r++) {
      for (const it of bloco) if (r <= alvo(it) && feitasDe(it).length < r) return { it, serie: r };
    }
    return null;
  }
  const blocoIncompleto = (i) => !!proxima(lista[i]);
  function proximoBlocoIncompleto(de) {
    for (let k = 1; k <= lista.length; k++) {
      const i = (de + k) % lista.length;
      if (blocoIncompleto(i)) return i;
    }
    return -1;
  }

  let foco = null;
  if (s.pos >= lista.length) s.pos = 0;

  // ---------- Desenho da tela ----------
  const tempoTotal = h('span.treino-tempo');
  const conteudo = h('div.treino');
  const camadaDescanso = h('div.descanso', { hidden: true });
  el.append(conteudo, camadaDescanso);

  function desenhar() {
    const bloco = lista[s.pos];
    const prox = proxima(bloco);
    const it = bloco.find((x) => x.uid === foco) || prox?.it || bloco[0];
    const ex = exDe(it);
    const feitos = lista.filter((_, i) => !blocoIncompleto(i)).length;

    conteudo.replaceChildren(...[
      h('div.treino-topo',
        h('button.botao-icone', { 'aria-label': 'Sair do treino', onclick: menuSair }, icone('fechar')),
        h('div.treino-progresso',
          h('span', `Exercício ${s.pos + 1} de ${lista.length}`),
          h('div.barra', h('div.barra-cheia', { style: { width: `${(feitos / lista.length) * 100}%` } }))
        ),
        tempoTotal
      ),
      bloco.length > 1
        ? h('div.abas-bloco',
            h('span.abas-bloco-nome', nomeBloco(bloco.length)),
            ...bloco.map((b, i) => h('button.chip', {
              'aria-pressed': String(b === it),
              onclick: () => { foco = b.uid; desenhar(); },
            }, `${String.fromCharCode(65 + i)}. ${exDe(b)?.nome ?? ''}`))
          )
        : null,
      ex ? animacao(dados, ex, { classe: 'grande' }) : null,
      h('h2.treino-nome', ex?.nome ?? 'Exercício removido'),
      ex ? h('details.treino-dica', h('summary', 'Dica de execução'), h('p', ex.dica)) : null,
      eCardio(it) ? parteCardio(it) : parteForca(it, bloco, prox),
      h('div.linha-botoes.treino-nav',
        h('button.botao.fantasma.pequeno', { disabled: s.pos === 0, onclick: () => irPara(s.pos - 1) }, '← Anterior'),
        h('button.botao.fantasma.pequeno', { disabled: s.pos === lista.length - 1, onclick: () => irPara(s.pos + 1) }, 'Pular →')
      ),
    ].filter(Boolean));
    atualizarTempo();
  }

  function parteForca(it, bloco, prox) {
    const n = alvo(it);
    const f = feitasDe(it);
    const ultima = ultimas.get(it.exId);
    const meta = [`${n} série${n > 1 ? 's' : ''}`, it.reps ? `${it.reps} reps` : '', it.descanso ? `descanso ${it.descanso} s` : 'sem descanso']
      .filter(Boolean).join(' · ');

    const bolinhas = h('div.series',
      ...Array.from({ length: n }, (_, i) => {
        const feita = i < f.length;
        const podeDesfazer = feita && i === f.length - 1;
        const proximaDela = i === f.length;
        return h('button.serie' + (feita ? '.feita' : ''), {
          'aria-label': feita ? `Série ${i + 1} feita${podeDesfazer ? ', toque para desfazer' : ''}` : `Série ${i + 1}`,
          onclick: () => { if (podeDesfazer) desmarcar(it); else if (proximaDela) marcar(it); },
        }, feita ? icone('check') : String(i + 1));
      })
    );

    let principal;
    if (f.length < n) {
      principal = h('button.botao.principal.botao-serie', { onclick: () => marcar(it) }, icone('check'), `Série ${f.length + 1} de ${n} feita`);
    } else if (prox) {
      principal = h('button.botao.principal.botao-serie', { onclick: () => { foco = prox.it.uid; desenhar(); } }, `Ir para ${exDe(prox.it)?.nome}`);
    } else {
      const destino = proximoBlocoIncompleto(s.pos);
      principal = destino >= 0
        ? h('button.botao.principal.botao-serie', { onclick: () => irPara(destino) }, 'Próximo exercício →')
        : h('button.botao.principal.botao-serie', { onclick: finalizar }, 'Finalizar treino');
    }

    return h('div.parte-forca',
      h('p.treino-meta', meta),
      cfg.mostrarUltimaCarga
        ? h('p.ultima-carga', ultima?.carga != null ? `Última vez: ${formatarCarga(ultima.carga)}` : 'Última vez: primeira vez neste exercício')
        : null,
      campoNumero({
        rotulo: 'Carga (kg)', valor: cargaAtual(it), min: 0, max: 500, passo: 1, decimais: true,
        aoMudar: (v) => { s.cargas[it.uid] = v; salvar(); },
      }),
      bolinhas,
      principal
    );
  }

  function parteCardio(it) {
    const min = it.minutos || 20;
    const feito = feitasDe(it).length > 0;
    const rodando = s.cardio?.uid === it.uid;
    const restante = h('div.cardio-restante');
    const botoes = feito
      ? [h('p.ok.centro', 'Cardio concluído ✓'), botaoAvancar()]
      : [
          rodando
            ? h('button.botao', { onclick: () => { s.cardio = null; salvar(); desenhar(); } }, icone('pause'), 'Parar contagem')
            : h('button.botao', { onclick: () => { liberarSom(); s.cardio = { uid: it.uid, fim: Date.now() + min * 60000 }; salvar(); desenhar(); } }, icone('play'), `Iniciar contagem de ${min} min`),
          h('button.botao.principal.botao-serie', { onclick: () => marcar(it) }, icone('check'), 'Cardio concluído'),
        ];
    return h('div.parte-cardio',
      h('p.treino-meta', `${min} minutos`),
      rodando ? restante : null,
      ...botoes
    );
  }

  function botaoAvancar() {
    const destino = proximoBlocoIncompleto(s.pos);
    return destino >= 0
      ? h('button.botao.principal.botao-serie', { onclick: () => irPara(destino) }, 'Próximo exercício →')
      : h('button.botao.principal.botao-serie', { onclick: finalizar }, 'Finalizar treino');
  }

  function irPara(i) {
    s.pos = Math.max(0, Math.min(lista.length - 1, i));
    foco = null;
    salvar();
    desenhar();
    window.scrollTo(0, 0);
  }

  // ---------- Séries ----------
  async function marcar(it) {
    liberarSom();
    const f = (s.feitas[it.uid] ||= []);
    const serie = f.length + 1;
    const carga = eCardio(it) ? null : cargaAtual(it);
    const reps = eCardio(it) ? `${it.minutos || 20} min` : it.reps;
    const regId = await registrarSerie({ exId: it.exId, sessaoId: s.id, serie, carga, reps });
    f.push({ serie, carga, regId });
    if (eCardio(it) && s.cardio?.uid === it.uid) s.cardio = null;
    if (cfg.vibracao) vibrar(40);

    const bloco = lista[s.pos];
    const prox = proxima(bloco);
    foco = null;
    if (!prox) {
      const destino = proximoBlocoIncompleto(s.pos);
      if (destino < 0) { await salvar(); return finalizar(); }
      s.pos = destino;
      const seguinte = proxima(lista[destino]);
      iniciarDescanso(it.descanso, seguinte);
    } else if (prox.serie > serie || prox.it === it) {
      iniciarDescanso(it.descanso, prox);
    }
    await salvar();
    desenhar();
  }

  async function desmarcar(it) {
    const f = feitasDe(it);
    const ultima = f.pop();
    if (ultima?.regId) await apagarSerie(ultima.regId);
    await salvar();
    desenhar();
  }

  // ---------- Descanso ----------
  function iniciarDescanso(seg, seguinte) {
    if (!seg) return;
    s.descanso = {
      fim: Date.now() + seg * 1000,
      total: seg,
      proximo: seguinte ? `${exDe(seguinte.it)?.nome} · série ${seguinte.serie}` : '',
    };
    desenharDescanso();
  }

  function ajustarDescanso(delta) {
    if (!s.descanso) return;
    s.descanso.fim = Math.max(Date.now() + 1000, s.descanso.fim + delta * 1000);
    s.descanso.total = Math.max(1, s.descanso.total + delta);
    salvar();
    tique();
  }

  function pularDescanso() {
    s.descanso = null;
    salvar();
    camadaDescanso.hidden = true;
  }

  const numeroDescanso = h('div.descanso-numero');
  const arco = (() => {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 120 120');
    svg.setAttribute('class', 'descanso-anel');
    svg.innerHTML = '<circle cx="60" cy="60" r="54" class="anel-fundo"/><circle cx="60" cy="60" r="54" class="anel-cheio" pathLength="100"/>';
    return svg;
  })();
  const proximoTexto = h('p.descanso-proximo');

  function desenharDescanso() {
    camadaDescanso.replaceChildren(
      h('p.descanso-titulo', 'Descanso'),
      h('div.descanso-relogio', arco, numeroDescanso),
      proximoTexto,
      h('div.linha-botoes',
        h('button.botao', { onclick: () => ajustarDescanso(-15) }, '−15 s'),
        h('button.botao', { onclick: () => ajustarDescanso(15) }, '+15 s')
      ),
      h('button.botao.principal', { onclick: pularDescanso }, 'Pular descanso')
    );
    camadaDescanso.hidden = false;
    tique();
  }

  function tique() {
    atualizarTempo();
    if (s.cardio) {
      const rest = (s.cardio.fim - Date.now()) / 1000;
      const alvoEl = conteudo.querySelector('.cardio-restante');
      if (alvoEl) alvoEl.textContent = formatarTempo(Math.max(0, rest));
      if (rest <= 0) {
        s.cardio = null;
        salvar();
        alertar();
        desenhar();
      }
    }
    if (!s.descanso) return;
    const restante = (s.descanso.fim - Date.now()) / 1000;
    if (camadaDescanso.hidden) desenharDescanso();
    numeroDescanso.textContent = formatarTempo(Math.ceil(Math.max(0, restante)));
    proximoTexto.textContent = s.descanso.proximo ? `Próximo: ${s.descanso.proximo}` : '';
    const pct = Math.max(0, Math.min(100, (restante / s.descanso.total) * 100));
    arco.querySelector('.anel-cheio').style.strokeDashoffset = String(100 - pct);
    if (restante <= 0) {
      s.descanso = null;
      salvar();
      alertar();
      numeroDescanso.textContent = 'Vai!';
      proximoTexto.textContent = 'Hora da próxima série';
      setTimeout(() => { if (!s.descanso) camadaDescanso.hidden = true; }, 1500);
    }
  }

  function alertar() {
    if (cfg.vibracao) vibrar();
    if (cfg.som) bipe();
  }

  function atualizarTempo() {
    tempoTotal.textContent = formatarRelogio(Date.now() - s.inicio);
  }

  // ---------- Sair / finalizar ----------
  function menuSair() {
    const f = abrirFolha([
      h('p', 'O que foi feito até agora fica salvo.'),
      h('a.botao', { href: '#treinos' }, 'Pausar e sair'),
      h('button.botao.perigo', { onclick: () => { f.fechar(); finalizar(); } }, 'Encerrar treino agora'),
      h('button.botao.fantasma', { onclick: () => f.fechar() }, 'Continuar treinando'),
    ], { titulo: 'Sair do treino?' });
  }

  async function finalizar() {
    clearInterval(relogio);
    camadaDescanso.hidden = true;
    const r = await concluirSessao(s);
    manterTelaAcesa(false);
    if (cfg.vibracao) vibrar([80, 60, 80]);
    conteudo.replaceChildren(
      h('div.vazio.fim-treino',
        h('span.etiqueta', r.series ? 'Treino concluído' : 'Nenhuma série registrada'),
        h('h2', r.series ? 'Mandou bem!' : 'Treino encerrado'),
        h('div.resumo-fim',
          h('div', h('strong', formatarDuracao(r.duracao)), h('span', 'duração')),
          h('div', h('strong', String(r.series)), h('span', 'séries feitas'))
        )
      ),
      h('a.botao.principal', { href: '#treinos' }, 'Voltar aos treinos')
    );
  }

  desenhar();
  if (s.descanso) desenharDescanso();
  relogio = setInterval(tique, 250);
}

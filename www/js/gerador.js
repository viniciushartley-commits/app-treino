// Montagem automática: foco em emagrecer e definir.
// 12–15 repetições, descanso curto, bi-sets (ou circuitos no avançado) e cardio no fim.
import { novoId } from './treinos.js';

// Modelos de dia: grupos musculares em ordem de prioridade.
// Os grupos são combinados de 2 em 2 (bi-set) ou de 3 em 3 (circuito), na ordem da lista.
const DIAS = {
  corpoA: { nome: 'Corpo todo', grupos: ['quadriceps', 'costas', 'peito', 'posterior', 'gluteos', 'ombros', 'abdomen', 'biceps', 'triceps', 'panturrilha'] },
  corpoB: { nome: 'Corpo todo', grupos: ['gluteos', 'peito', 'posterior', 'costas', 'quadriceps', 'ombros', 'abdomen', 'triceps', 'biceps', 'adutores'] },
  corpoC: { nome: 'Corpo todo', grupos: ['quadriceps', 'costas', 'gluteos', 'ombros', 'posterior', 'peito', 'abdomen', 'panturrilha', 'biceps', 'triceps'] },
  infQuad: { nome: 'Pernas e glúteos', grupos: ['quadriceps', 'gluteos', 'quadriceps', 'adutores', 'gluteos', 'panturrilha', 'abdomen', 'quadriceps', 'gluteos', 'abdomen'] },
  infPost: { nome: 'Posterior e glúteos', grupos: ['posterior', 'gluteos', 'posterior', 'gluteos', 'adutores', 'abdomen', 'panturrilha', 'posterior', 'gluteos', 'abdomen'] },
  supEmp: { nome: 'Peito, ombros e tríceps', grupos: ['peito', 'ombros', 'peito', 'triceps', 'ombros', 'abdomen', 'triceps', 'peito', 'ombros', 'abdomen'] },
  supPux: { nome: 'Costas e bíceps', grupos: ['costas', 'biceps', 'costas', 'ombros', 'costas', 'abdomen', 'biceps', 'costas', 'ombros', 'abdomen'] },
  sup: { nome: 'Superiores', grupos: ['peito', 'costas', 'ombros', 'costas', 'peito', 'abdomen', 'biceps', 'triceps', 'ombros', 'abdomen'] },
  gluteo: { nome: 'Glúteos e abdômen', grupos: ['gluteos', 'abdomen', 'gluteos', 'posterior', 'adutores', 'gluteos', 'abdomen', 'panturrilha', 'gluteos', 'abdomen'] },
};

function divisao(dias, nivel, enfase) {
  const inf = enfase === 'inferiores';
  switch (dias) {
    case 2: return inf ? ['corpoB', 'infQuad'] : ['corpoA', 'corpoB'];
    case 3: return nivel === 1 && !inf ? ['corpoA', 'corpoB', 'corpoC'] : ['infQuad', 'sup', 'infPost'];
    case 4: return inf ? ['infQuad', 'sup', 'infPost', 'gluteo'] : ['infQuad', 'supEmp', 'infPost', 'supPux'];
    case 5: return inf ? ['infQuad', 'supEmp', 'infPost', 'supPux', 'gluteo'] : ['infQuad', 'supEmp', 'infPost', 'supPux', 'corpoA'];
    default: return inf ? ['infQuad', 'supEmp', 'infPost', 'supPux', 'gluteo', 'infQuad'] : ['infQuad', 'supEmp', 'infPost', 'supPux', 'gluteo', 'corpoB'];
  }
}

export const NIVEIS = {
  1: { nome: 'Iniciante', series: 3, descanso: 45, agrupar: 2, minPorEx: 4 },
  2: { nome: 'Intermediária', series: 3, descanso: 40, agrupar: 2, minPorEx: 3.8 },
  3: { nome: 'Avançada', series: 4, descanso: 30, agrupar: 3, minPorEx: 3.7 },
};

function minutosCardio(tempo) {
  if (tempo <= 30) return 10;
  if (tempo <= 45) return 15;
  if (tempo <= 75) return 20;
  return 25;
}

const CARDIO_INICIANTE = ['Walking_Treadmill', 'Elliptical_Trainer', 'Bicycling_Stationary', 'Recumbent_Bike'];
const CARDIO_MAIS = ['Stairmaster', 'Jogging_Treadmill', 'Elliptical_Trainer', 'Rowing_Stationary', 'Bicycling_Stationary', 'Walking_Treadmill'];

const PRANCHAS = new Set(['Plank', 'Side_Bridge']);

// Plano: só a estrutura (para mostrar o resumo antes de gerar).
export function resumoPlano({ nivel, dias, tempo }) {
  const n = NIVEIS[nivel];
  const cardio = minutosCardio(tempo);
  const nEx = Math.max(4, Math.min(10, Math.floor((tempo - cardio - 5) / n.minPorEx)));
  return { ...n, cardio, nEx, dias };
}

export function gerarTreinos(dados, { nivel = 1, dias = 3, tempo = 60, enfase = 'equilibrado' }) {
  const plano = resumoPlano({ nivel, dias, tempo });
  const usos = new Map();
  const sortear = () => Math.random() * 1.5;

  function escolher(grupo, jaNoDia) {
    const candidatos = dados.exercicios.filter((e) =>
      e.grupo === grupo && !jaNoDia.has(e.id) && (nivel > 1 || e.nivel === 1)
    );
    if (!candidatos.length) return null;
    let melhor = null;
    let nota = -Infinity;
    for (const e of candidatos) {
      let n = sortear();
      if (e.base) n += 3;
      if (nivel === 1 && (e.equip === 'maquina' || e.equip === 'polia')) n += 1;
      if (nivel === 1 && e.equip === 'barra') n -= 1;
      n -= 2.5 * (usos.get(e.id) || 0);
      if (n > nota) { nota = n; melhor = e; }
    }
    usos.set(melhor.id, (usos.get(melhor.id) || 0) + 1);
    return melhor;
  }

  const modelos = divisao(dias, nivel, enfase);
  return modelos.map((chave, d) => {
    const modelo = DIAS[chave];
    const jaNoDia = new Set();
    const itens = [];
    for (const grupo of modelo.grupos.slice(0, plano.nEx)) {
      const ex = escolher(grupo, jaNoDia);
      if (!ex) continue;
      jaNoDia.add(ex.id);
      const posNoGrupo = itens.length % plano.agrupar;
      itens.push({
        uid: novoId(),
        exId: ex.id,
        series: plano.series,
        reps: PRANCHAS.has(ex.id) ? '30-40 s' : ex.grupo === 'abdomen' ? '15-20' : '12-15',
        carga: null,
        descanso: plano.descanso,
        junto: posNoGrupo > 0,
      });
    }
    // Cardio no fim
    const lista = nivel === 1 ? CARDIO_INICIANTE : CARDIO_MAIS;
    const cardioId = lista[d % lista.length];
    if (dados.porId.has(cardioId)) {
      itens.push({ uid: novoId(), exId: cardioId, series: 1, reps: '', carga: null, descanso: 0, junto: false, minutos: plano.cardio });
    }
    const letra = String.fromCharCode(65 + d);
    return { nome: `Treino ${letra} · ${modelo.nome}`, itens };
  });
}

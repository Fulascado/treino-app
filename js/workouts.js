// ============================================================
// workouts.js — os TREINOS (o que fazer, em que ordem, por quanto
// tempo) + transformação em "roteiro" linear para o player.
//
// Os exercícios vêm do catálogo (exercicios.js) pelo id.
// ============================================================

import { EXERCICIOS } from './exercicios.js';

/** Pega um exercício do catálogo, com campos extras (ex.: segundos). */
const ex = (id, extra = {}) => ({ id, ...EXERCICIOS[id], ...extra });

export const TREINOS = {
  minimo: {
    id: 'minimo-v1', nivel: 'minimo', emoji: '🔋', nome: 'Treino Mínimo',
    quando: 'Chegou destruído do trabalho',
    descricao: 'Corpo inteiro em 6 exercícios. Você não precisa pensar em nada: o app conduz tudo por voz.',
    aquecimento: [ex('corda-leve', { segundos: 60 }), ex('agachamento-livre', { segundos: 30 }), ex('rotacao-de-ombros', { segundos: 30 })],
    circuito: {
      voltas: 2, trabalho: 40, transicao: 20,
      exercicios: [ex('agachamento-goblet'), ex('flexao-de-braco'), ex('remada-curvada'), ex('avanco-alternado'), ex('desenvolvimento'), ex('prancha')],
    },
  },

  normal: {
    id: 'normal-v1', nivel: 'normal', emoji: '⚡', nome: 'Treino Normal',
    quando: 'Dia comum, energia ok',
    descricao: 'O treino padrão da semana: 8 exercícios em 3 voltas, cobrindo pernas, empurrar, puxar e abdômen.',
    aquecimento: [ex('corda-leve', { segundos: 60 }), ex('agachamento-livre', { segundos: 30 }), ex('rotacao-de-ombros', { segundos: 30 }), ex('polichinelo', { segundos: 45 })],
    circuito: {
      voltas: 3, trabalho: 40, transicao: 20,
      exercicios: [
        ex('agachamento-goblet'), ex('flexao-de-braco'), ex('remada-curvada'), ex('levantamento-terra-romeno'),
        ex('desenvolvimento'), ex('avanco-alternado'), ex('rosca-direta'), ex('prancha'),
      ],
    },
  },

  completo: {
    id: 'completo-v1', nivel: 'completo', emoji: '🔥', nome: 'Treino Completo',
    quando: 'Fim de semana ou dia com energia',
    descricao: '10 exercícios em 3 voltas, com séries mais longas (45s). É o que mais constrói músculo.',
    aquecimento: [
      ex('corda-leve', { segundos: 60 }), ex('agachamento-livre', { segundos: 30 }), ex('rotacao-de-ombros', { segundos: 30 }),
      ex('polichinelo', { segundos: 45 }), ex('corda-leve', { segundos: 60 }),
    ],
    circuito: {
      voltas: 3, trabalho: 45, transicao: 15,
      exercicios: [
        ex('agachamento-goblet'), ex('supino-no-chao'), ex('remada-curvada'), ex('levantamento-terra-romeno'), ex('desenvolvimento'),
        ex('avanco-alternado'), ex('flexao-de-braco'), ex('elevacao-pelvica'), ex('rosca-direta'), ex('prancha'),
      ],
    },
  },
};

/**
 * "Achata" a definição do treino numa lista linear de etapas.
 * O player só precisa saber andar numa lista — não conhece
 * voltas, circuitos ou aquecimento.
 */
export function montarRoteiro(treino) {
  const etapas = [];

  for (const e of treino.aquecimento) {
    etapas.push({ tipo: 'aquecimento', segundos: e.segundos, exercicio: e });
  }

  const { voltas, trabalho, transicao, exercicios } = treino.circuito;
  for (let v = 1; v <= voltas; v++) {
    exercicios.forEach((e, i) => {
      etapas.push({ tipo: 'transicao', segundos: transicao, exercicio: e, volta: v, totalVoltas: voltas, inicioDaVolta: i === 0 });
      etapas.push({ tipo: 'trabalho',  segundos: trabalho,  exercicio: e, volta: v, totalVoltas: voltas });
    });
  }

  etapas.forEach((etapa, i) => {
    const prox = etapas.slice(i + 1).find((e) => e.exercicio !== etapa.exercicio);
    etapa.proximo = prox ? prox.exercicio : null;
  });

  return etapas;
}

export const duracaoTotal = (roteiro) => roteiro.reduce((soma, e) => soma + e.segundos, 0);

/** Duração do treino em minutos (arredondada). */
export const minutosDoTreino = (treino) => Math.round(duracaoTotal(montarRoteiro(treino)) / 60);

/** Usa halteres? (para mostrar a montagem das anilhas) */
export const usaHalteres = (treino) => treino.circuito.exercicios.some((e) => e.carga);

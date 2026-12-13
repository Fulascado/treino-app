// ============================================================
// workouts.js — DADOS dos treinos + transformação em "roteiro".
//
// Separação importante: este arquivo diz O QUE fazer.
// O timer.js diz COMO tocar. Nenhum dos dois sabe da tela.
// Na Fase 6 estes dados saem daqui e passam a vir do store.js
// (editáveis pelo app), sem mudar o timer nem a tela.
// ============================================================

export const TREINO_MINIMO = {
  id: 'minimo-v1',
  nome: 'Treino Mínimo',
  nivel: 'minimo',

  aquecimento: [
    { nome: 'Corda leve',        segundos: 60, dica: 'Ritmo tranquilo, só para o corpo acordar.' },
    { nome: 'Agachamento livre', segundos: 30, dica: 'Sem peso. Desça até onde for confortável.' },
    { nome: 'Rotação de ombros', segundos: 30, dica: 'Círculos grandes, para frente e para trás.' },
  ],

  // Circuito por tempo = zero toques na tela.
  // Halteres montados UMA vez antes de começar (mesma carga para goblet,
  // remada e desenvolvimento) — nada de trocar anilha no meio.
  circuito: {
    voltas: 2,
    trabalho: 40,   // segundos fazendo o exercício
    transicao: 20,  // segundos para respirar e se posicionar
    exercicios: [
      { nome: 'Agachamento goblet', equipamento: '1 halter',      dica: 'Halter junto ao peito. Desça controlando, suba firme.' },
      { nome: 'Flexão de braço',    equipamento: 'tapete',        dica: 'Joelhos no chão se precisar. Corpo reto como uma tábua.' },
      { nome: 'Remada curvada',     equipamento: '2 halteres',    dica: 'Tronco inclinado, costas retas. Puxe os cotovelos para trás.' },
      { nome: 'Avanço alternado',   equipamento: 'peso corporal', dica: 'Passo largo. Joelho de trás quase encosta no chão.' },
      { nome: 'Desenvolvimento',    equipamento: '2 halteres',    dica: 'Empurre acima da cabeça sem arquear a lombar.' },
      { nome: 'Prancha',            equipamento: 'tapete',        dica: 'Abdômen e glúteos contraídos. Respire devagar.' },
    ],
  },
};

/**
 * "Achata" a definição do treino numa lista linear de etapas.
 * O player só precisa saber andar numa lista — não conhece
 * voltas, circuitos ou aquecimento. Isso deixa o motor simples
 * e permite criar qualquer formato de treino só mudando os dados.
 *
 * Cada etapa: { tipo, segundos, exercicio, volta?, totalVoltas?, inicioDaVolta?, proximo }
 */
export function montarRoteiro(treino) {
  const etapas = [];

  for (const ex of treino.aquecimento) {
    etapas.push({ tipo: 'aquecimento', segundos: ex.segundos, exercicio: ex });
  }

  const { voltas, trabalho, transicao, exercicios } = treino.circuito;
  for (let v = 1; v <= voltas; v++) {
    exercicios.forEach((ex, i) => {
      etapas.push({ tipo: 'transicao', segundos: transicao, exercicio: ex, volta: v, totalVoltas: voltas, inicioDaVolta: i === 0 });
      etapas.push({ tipo: 'trabalho',  segundos: trabalho,  exercicio: ex, volta: v, totalVoltas: voltas });
    });
  }

  // "Próximo" = o primeiro exercício diferente do atual mais adiante.
  etapas.forEach((etapa, i) => {
    const prox = etapas.slice(i + 1).find((e) => e.exercicio !== etapa.exercicio);
    etapa.proximo = prox ? prox.exercicio : null;
  });

  return etapas;
}

export const duracaoTotal = (roteiro) => roteiro.reduce((soma, e) => soma + e.segundos, 0);

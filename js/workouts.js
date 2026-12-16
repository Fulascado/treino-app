// ============================================================
// workouts.js — os TREINOS: o que fazer, em que ordem, por quanto
// tempo. Mais a transformação em "roteiro" linear para o player.
//
// v0.10:
//  - Os treinos são EDITÁVEIS no app. TREINOS_PADRAO é o ponto de
//    partida; a lista que vale vem do store via definirTreinos().
//  - Guardamos só ids e tempos ("forma compacta"). hidratar() junta
//    os textos do catálogo; adaptar() ajusta ao SEU perfil de treino
//    (equipamento, impacto, nível) sem mexer no treino salvo.
// ============================================================

import { EXERCICIOS, permitido, substitutos } from './exercicios.js';

const aq = (id, segundos) => ({ id, segundos });

export const TREINOS_PADRAO = [
  {
    id: 'minimo', nivel: 'minimo', emoji: '🔋', nome: 'Treino Mínimo',
    quando: 'Chegou destruído do trabalho',
    descricao: 'Corpo inteiro em 6 exercícios. Você não precisa pensar em nada: o app conduz tudo por voz.',
    aquecimento: [aq('corda-leve', 60), aq('agachamento-livre', 30), aq('rotacao-de-ombros', 30)],
    circuito: { voltas: 2, trabalho: 40, transicao: 20,
      exercicios: ['agachamento-goblet', 'flexao-de-braco', 'remada-curvada', 'avanco-alternado', 'desenvolvimento', 'prancha'] },
  },
  {
    id: 'normal', nivel: 'normal', emoji: '⚡', nome: 'Treino Normal',
    quando: 'Dia comum, energia ok',
    descricao: 'O treino padrão da semana: 8 exercícios em 3 voltas, cobrindo pernas, empurrar, puxar e abdômen.',
    aquecimento: [aq('corda-leve', 60), aq('agachamento-livre', 30), aq('rotacao-de-ombros', 30), aq('polichinelo', 45)],
    circuito: { voltas: 3, trabalho: 40, transicao: 20,
      exercicios: ['agachamento-goblet', 'flexao-de-braco', 'remada-curvada', 'levantamento-terra-romeno',
        'desenvolvimento', 'avanco-alternado', 'rosca-direta', 'prancha'] },
  },
  {
    id: 'completo', nivel: 'completo', emoji: '🔥', nome: 'Treino Completo',
    quando: 'Fim de semana ou dia com energia',
    descricao: '10 exercícios em 3 voltas, com séries mais longas (45s). É o que mais constrói músculo.',
    aquecimento: [aq('corda-leve', 60), aq('agachamento-livre', 30), aq('rotacao-de-ombros', 30), aq('polichinelo', 45), aq('corda-leve', 60)],
    circuito: { voltas: 3, trabalho: 45, transicao: 15,
      exercicios: ['agachamento-goblet', 'supino-no-chao', 'remada-curvada', 'levantamento-terra-romeno', 'desenvolvimento',
        'avanco-alternado', 'flexao-de-braco', 'elevacao-pelvica', 'rosca-direta', 'prancha'] },
  },
];

// ---------------- Lista atual (editável) ----------------

let treinos = structuredClone(TREINOS_PADRAO);

export function definirTreinos(lista) {
  treinos = lista?.length ? lista : structuredClone(TREINOS_PADRAO);
}
export const treinosAtuais = () => treinos;
export const buscarTreinoCompacto = (id) => treinos.find((t) => t.id === id);
export const padraoDe = (id) => TREINOS_PADRAO.find((t) => t.id === id);

/** Novo treino a partir de outro (para "Duplicar e editar"). */
export function duplicar(treino) {
  return {
    ...structuredClone(treino),
    id: `meu-${Date.now().toString(36)}`,
    nivel: 'personalizado', emoji: '⭐',
    nome: `${treino.nome} (meu)`,
    quando: 'Seu treino personalizado',
    descricao: `Criado a partir de "${treino.nome}".`,
  };
}

// ---------------- Hidratar e adaptar ----------------

/** Forma compacta -> objetos completos (nome, dica, passos...), como o player espera. */
export function hidratar(t) {
  return {
    ...t,
    aquecimento: t.aquecimento.filter((a) => EXERCICIOS[a.id]).map((a) => ({ id: a.id, ...EXERCICIOS[a.id], segundos: a.segundos })),
    circuito: { ...t.circuito, exercicios: t.circuito.exercicios.filter((id) => EXERCICIOS[id]).map((id) => ({ id, ...EXERCICIOS[id] })) },
  };
}

/**
 * Ajusta um treino ao perfil, sem alterar o salvo:
 *  1. nível iniciante: usa a versão mais fácil (regressão), se houver;
 *  2. sem equipamento / impacto proibido: troca por um substituto
 *     da mesma categoria que você consegue fazer.
 * Devolve { compacto, trocas: [{ de, para, motivo }] }.
 */
export function adaptar(t, perfilTreino) {
  const trocas = [];
  // Exercícios já usados: a troca escolhe um substituto que AINDA não está no treino.
  const usados = new Set([...t.aquecimento.map((a) => a.id), ...t.circuito.exercicios]);
  const ajustar = (id) => {
    let atual = id;
    let motivo = '';
    const regressao = EXERCICIOS[atual]?.regressao;
    if (perfilTreino?.nivel === 'iniciante' && regressao && permitido(regressao, perfilTreino)) {
      atual = regressao;
      motivo = 'nível iniciante';
    }
    if (!permitido(atual, perfilTreino)) {
      const opcoes = substitutos(atual, perfilTreino);
      // Só substitutos que ainda não estão no treino; sem nenhum novo, o exercício sai.
      const alt = opcoes.find((o) => !usados.has(o.id));
      if (!alt) return null; // nada possível: o exercício sai do treino
      motivo = EXERCICIOS[atual].impacto && perfilTreino?.evitarImpacto ? 'sem impacto' : 'equipamento';
      atual = alt.id;
    }
    if (atual !== id) {
      usados.add(atual);
      trocas.push({ de: EXERCICIOS[id].nome, para: EXERCICIOS[atual].nome, motivo });
    }
    return atual;
  };

  const compacto = structuredClone(t);
  compacto.aquecimento = t.aquecimento.map((a) => ({ ...a, id: ajustar(a.id) })).filter((a) => a.id);
  compacto.circuito.exercicios = t.circuito.exercicios.map(ajustar).filter(Boolean);
  return { compacto, trocas };
}

/** O treino pronto para usar: compacto -> adaptado -> hidratado. */
export function obterTreino(id, perfilTreino) {
  const t = buscarTreinoCompacto(id) ?? padraoDe(id);
  if (!t) return null;
  const { compacto, trocas } = adaptar(t, perfilTreino);
  return { ...hidratar(compacto), trocas };
}

// ---------------- Roteiro (o que o player toca) ----------------

// Opções do perfil (Ajustes › Seu treino). main.js e Ajustes chamam definirOpcoesRoteiro.
let opcoesRoteiro = { respiroAquecimento: 10 };
export function definirOpcoesRoteiro(op = {}) {
  opcoesRoteiro = { ...opcoesRoteiro, ...op };
}

/**
 * Sorteia a ordem do circuito, evitando dois exercícios da MESMA categoria
 * seguidos (ex.: dois de perna) quando dá. O aquecimento não muda: ele tem
 * uma ordem pensada (corda primeiro). Não altera o treino salvo.
 */
export function embaralharCircuito(treino, rng = Math.random) {
  const lista = treino.circuito.exercicios;
  if (lista.length < 3) return treino;
  const embaralhar = () => {
    const a = [...lista];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const repeticoes = (a) => a.reduce((n, e, i) => n + (i > 0 && e.categoria === a[i - 1].categoria ? 1 : 0), 0);
  let melhor = embaralhar();
  for (let t = 0; t < 30 && repeticoes(melhor) > 0; t++) {
    const outra = embaralhar();
    if (repeticoes(outra) < repeticoes(melhor)) melhor = outra;
  }
  return { ...treino, circuito: { ...treino.circuito, exercicios: melhor } };
}

/**
 * "Achata" a definição do treino numa lista linear de etapas.
 * O player só precisa saber andar numa lista.
 */
export function montarRoteiro(treino, { respiroAquecimento = opcoesRoteiro.respiroAquecimento } = {}) {
  const etapas = [];
  // 5 s para pôr o celular no chão antes do primeiro exercício.
  const primeiro = treino.aquecimento[0] ?? treino.circuito.exercicios[0];
  if (primeiro) etapas.push({ tipo: 'preparo', segundos: 5, exercicio: primeiro });
  treino.aquecimento.forEach((e, i) => {
    // Respiro entre os exercícios do aquecimento: o sargento anuncia o próximo
    // e dá tempo de lembrar a forma (o 1º já tem o "Prepare-se").
    const respiro = i > 0 && respiroAquecimento > 0;
    if (respiro) etapas.push({ tipo: 'transicao', aquecimento: true, segundos: respiroAquecimento, exercicio: e });
    etapas.push({ tipo: 'aquecimento', segundos: e.segundos, exercicio: e, anunciado: respiro });
  });

  const { voltas, trabalho, transicao, exercicios } = treino.circuito;
  for (let v = 1; v <= voltas; v++) {
    exercicios.forEach((e, i) => {
      etapas.push({ tipo: 'transicao', segundos: transicao, exercicio: e, volta: v, totalVoltas: voltas, inicioDaVolta: i === 0 });
      etapas.push({ tipo: 'trabalho', segundos: trabalho, exercicio: e, volta: v, totalVoltas: voltas });
    });
  }
  etapas.forEach((etapa, i) => {
    const prox = etapas.slice(i + 1).find((e) => e.exercicio !== etapa.exercicio);
    etapa.proximo = prox ? prox.exercicio : null;
  });
  return etapas;
}

export const duracaoTotal = (roteiro) => roteiro.reduce((soma, e) => soma + e.segundos, 0);
export const minutosDoTreino = (treino) => Math.round(duracaoTotal(montarRoteiro(treino)) / 60);
export const usaHalteres = (treino) => treino.circuito.exercicios.some((e) => e.carga);

/** Compatibilidade (validação e código antigo): os padrões já hidratados. */
export const TREINOS = Object.fromEntries(TREINOS_PADRAO.map((t) => [t.id, hidratar(t)]));

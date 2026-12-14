// ============================================================
// refeicoes.js — as SUAS refeições prontas (presets) + cálculos.
//
// Cada refeição tem GRUPOS. Cada grupo é de um tipo:
//   'uma'    -> escolhe UMA opção (ex.: mistura: frango OU sardinha)
//   'varias' -> marca quantas quiser (ex.: arroz + feijão + purê)
// "padrao: true" = o que vem marcado. Registrar sem mexer em nada
// grava exatamente o seu dia típico — um toque.
// ============================================================

import { ALIMENTOS, nutrientes } from './alimentos.js';

const op = (id, qtd = 1, padrao = false) => ({ id, qtd, padrao });

export const REFEICOES = [
  {
    id: 'acordar', nome: 'Ao acordar', emoji: '🌅',
    grupos: [
      { rotulo: 'Itens', tipo: 'varias', opcoes: [op('frutas-picadas', 1, true), op('mel', 1, true), op('iogurte-pote', 1, true)] },
    ],
  },
  {
    id: 'cafe-trabalho', nome: 'Café no trabalho', emoji: '☕',
    grupos: [
      { rotulo: 'Pão', tipo: 'varias', opcoes: [op('pao-de-forma', 2, true)] },
      { rotulo: 'Queijo', tipo: 'varias', opcoes: [op('queijo-mussarela', 1, true)] },
      { rotulo: 'Frios', tipo: 'uma', opcoes: [op('presunto', 2, true), op('peito-de-peru', 2), op('mortadela', 2)] },
      { rotulo: 'Bebida', tipo: 'varias', opcoes: [op('cafe-preto', 1, true), op('acucar', 2)] },
    ],
  },
  {
    id: 'almoco', nome: 'Almoço (marmita)', emoji: '🍱', pesavel: true,
    grupos: [
      { rotulo: 'Mistura', tipo: 'uma', opcoes: [op('frango', 1, true), op('carne-moida'), op('sardinha')] },
      { rotulo: 'Acompanhamentos', tipo: 'varias', opcoes: [op('arroz', 1, true), op('feijao', 1, true), op('pure-batata-doce'), op('pure-batata')] },
      { rotulo: 'Extras', tipo: 'varias', opcoes: [op('salada', 1, true), op('fruta', 1, true), op('suco', 1, true)] },
    ],
  },
  {
    id: 'lanche', nome: 'Lanche da tarde', emoji: '🥣',
    grupos: [
      { rotulo: 'Itens', tipo: 'varias', opcoes: [op('iogurte-caseiro', 1, true), op('frutas-picadas', 1, true)] },
    ],
  },
  {
    id: 'jantar', nome: 'Jantar', emoji: '🍽️', pesavel: true,
    grupos: [
      { rotulo: 'Base', tipo: 'varias', opcoes: [op('batata-cozida', 1, true), op('arroz', 0.5, true)] },
      { rotulo: 'Mistura', tipo: 'uma', opcoes: [op('sardinha', 1, true), op('frango'), op('carne-moida')] },
    ],
  },
];

/** Para fim de semana / comer fora: estimativas prontas. */
export const ESTIMATIVAS_RAPIDAS = [
  { nome: 'Prato feito caseiro', kcal: 650, proteina: 35 },
  { nome: 'Restaurante / marmitex', kcal: 800, proteina: 40 },
  { nome: 'Hambúrguer / lanche', kcal: 700, proteina: 30 },
  { nome: 'Pizza (3 fatias)', kcal: 750, proteina: 30 },
  { nome: 'Churrasco (prato)', kcal: 900, proteina: 55 },
  { nome: 'Petisco / porção', kcal: 500, proteina: 20 },
];

// Lista (e não objeto): em objetos o JS põe a chave "1" antes de "0.75",
// e os botões sairiam na ordem M, P, G.
/** Beliscos: café com açúcar, um doce, um pão de queijo... */
export const AJUSTES_RAPIDOS = [100, 200, 300];

export const PORCOES = [[0.75, 'P'], [1, 'M'], [1.5, 'G']];
export const rotuloPorcao = (fator) => PORCOES.find(([f]) => f === fator)?.[1] ?? '';

// ---------------- Cálculos ----------------

/** Seleção inicial: o que está marcado como padrão em cada grupo. */
export function selecaoPadrao(refeicao) {
  return refeicao.grupos.map((g) => new Set(g.opcoes.filter((o) => o.padrao).map((o) => o.id)));
}

/** Liga/desliga uma opção respeitando o tipo do grupo. */
export function alternar(selecao, indiceGrupo, grupo, id) {
  const atual = selecao[indiceGrupo];
  if (grupo.tipo === 'uma') {
    // Tocar no já escolhido desmarca (ex.: pão só com queijo, sem frio).
    selecao[indiceGrupo] = atual.has(id) ? new Set() : new Set([id]);
  } else if (atual.has(id)) {
    atual.delete(id);
  } else {
    atual.add(id);
  }
}

/**
 * Peso padrão (g) de um item nesta refeição:
 * o SEU peso salvo (pesosPadrao) ou a porção caseira do catálogo × qtd.
 */
export function gramasPadrao(refeicao, opcao, pesosPadrao = {}) {
  return pesosPadrao[refeicao.id]?.[opcao.id] ?? (ALIMENTOS[opcao.id]?.porcaoG ?? 0) * opcao.qtd;
}

/**
 * Itens escolhidos com kcal/proteína calculados a partir de GRAMAS.
 *  - gramas digitadas (pesou hoje) valem exatamente como estão;
 *  - senão: peso padrão × tamanho do prato (P/M/G).
 */
export function itensDaSelecao(refeicao, selecao, porcao = 1, { gramas = null, pesosPadrao = {} } = {}) {
  return refeicao.grupos.flatMap((g, i) =>
    g.opcoes.filter((o) => selecao[i].has(o.id)).flatMap((o) => {
      const a = ALIMENTOS[o.id];
      if (!a) { console.warn(`Alimento "${o.id}" não existe em alimentos.js`); return []; }
      const g = gramas?.[o.id] ?? gramasPadrao(refeicao, o, pesosPadrao) * porcao;
      const n = nutrientes(o.id, g);
      // 1 casa decimal: evita 99.75000000000001 no armazenamento.
      return [{ id: o.id, nome: a.nome, gramas: Math.round(g), kcal: umaCasa(n.kcal), proteina: umaCasa(n.proteina), conferir: Boolean(a.conferir) }];
    }));
}

const umaCasa = (n) => Math.round(n * 10) / 10;

export const somar = (itens) => ({
  kcal: Math.round(itens.reduce((s, i) => s + i.kcal, 0)),
  proteina: Math.round(itens.reduce((s, i) => s + i.proteina, 0)),
});

/**
 * Monta o registro que vai para o store. Guarda uma CÓPIA dos
 * valores ("snapshot"): se você mudar o catálogo depois, o
 * histórico continua mostrando o que valia naquele dia.
 */
export function montarRegistro(refeicao, selecao, porcao = 1, opcoes = {}) {
  const itens = itensDaSelecao(refeicao, selecao, porcao, opcoes);
  return { refeicaoId: refeicao.id, nome: refeicao.nome, porcao, pesado: Boolean(opcoes.gramas), itens, ...somar(itens) };
}

/** Para EDITAR um registro: reconstrói a seleção a partir dos itens salvos. */
export function selecaoDoRegistro(refeicao, registro) {
  const ids = new Set(registro.itens.map((i) => i.id));
  return refeicao.grupos.map((g) => new Set(g.opcoes.filter((o) => ids.has(o.id)).map((o) => o.id)));
}

export const buscarRefeicao = (id) => REFEICOES.find((r) => r.id === id);

/** Texto curto para opções: "2 fatias", "½ porção". */
export function textoQtd(qtd) {
  if (qtd === 0.5) return '½';
  if (qtd === 1) return '';
  return `${String(qtd).replace('.', ',')}×`;
}

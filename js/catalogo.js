// ============================================================
// catalogo.js — TODOS os alimentos num lugar só, com busca.
//
// Três origens, com ids que dizem de onde vieram:
//   'frango'      -> meus básicos (alimentos.js, curados à mão)
//   'taco-410'    -> TACO completa (js/dados/taco.js, ~590 itens)
//   'meu-xxxx'    -> alimentos que VOCÊ cadastrou pelo rótulo
//
// Este arquivo não acessa o armazenamento (para continuar testável
// no Node). Quem tem os alimentos personalizados chama
// definirPersonalizados() — ver main.js.
// ============================================================

import { ALIMENTOS } from './alimentos.js';
import { TACO, CATEGORIAS, MEDIDAS } from './dados/taco.js';

// TACO vira o mesmo formato dos outros: valores por 100 g.
const DA_TACO = Object.fromEntries(TACO.map(([id, nome, cat, kcal, proteina]) => [
  `taco-${id}`,
  { nome, categoria: CATEGORIAS[cat], porcao: '100 g', porcaoG: 100, kcal, proteina, fonte: 'TACO', idTaco: id },
]));

let personalizados = {};

/** Recebe a lista de alimentos cadastrados por você (do store). */
export function definirPersonalizados(lista = []) {
  personalizados = Object.fromEntries(lista.map((a) => [a.id, { ...a, fonte: 'rótulo (seu cadastro)' }]));
}

export function buscarAlimento(id) {
  return ALIMENTOS[id] ?? personalizados[id] ?? DA_TACO[id] ?? null;
}

/** kcal e proteína de uma quantidade em gramas. */
export function nutrientes(id, gramas) {
  const a = buscarAlimento(id);
  if (!a) return null;
  return { kcal: (a.kcal * gramas) / 100, proteina: (a.proteina * gramas) / 100 };
}

/** Medidas caseiras do IBGE para um alimento da TACO (concha, colher...). */
export function medidasCaseiras(id) {
  const a = buscarAlimento(id);
  const lista = a?.idTaco ? (MEDIDAS[a.idTaco] ?? []) : [];
  // As mais usadas no prato primeiro; colher de chá/sobremesa por último.
  const peso = (nome) => (/chá|sobremesa|guia/i.test(nome) ? 2 : /concha|arroz|escumadeira|unidade|fatia|filé|pedaço|prato raso/i.test(nome) ? 0 : 1);
  const vistos = new Set();
  return [...lista]
    .filter(([nome, g]) => !vistos.has(`${nome}|${g}`) && vistos.add(`${nome}|${g}`))
    .sort((x, y) => peso(x[0]) - peso(y[0]));
}

// ---------------- Busca ----------------

/** "Feijão, Carioca" -> "feijao carioca": sem acento, minúsculo. */
export const normalizar = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/**
 * Busca por palavras: "frango grelhado" acha "Frango, peito, sem pele, grelhado".
 * Ordem: seus alimentos > meus básicos > TACO; preparado antes de cru;
 * nome que COMEÇA com a busca antes; nomes curtos antes.
 */
export function buscar(texto, limite = 25) {
  const palavras = normalizar(texto).split(/[\s,]+/).filter((p) => p.length > 1);
  if (palavras.length === 0) return [];

  const fontes = [
    [personalizados, 0],
    [ALIMENTOS, 1],
    [DA_TACO, 2],
  ];
  const achados = [];
  for (const [colecao, prioridade] of fontes) {
    for (const [id, a] of Object.entries(colecao)) {
      const alvo = normalizar(`${a.nome} ${a.categoria ?? ''}`);
      if (!palavras.every((p) => alvo.includes(p))) continue;
      const nome = normalizar(a.nome);
      let pontos = prioridade * 100;
      if (!nome.startsWith(palavras[0])) pontos += 30;
      if (/\bcru[as]?\b/.test(nome) && !palavras.includes('cru')) pontos += 50; // quase ninguém come cru
      pontos += nome.length / 10;
      achados.push({ id, ...a, pontos });
    }
  }
  return achados.sort((a, b) => a.pontos - b.pontos).slice(0, limite);
}

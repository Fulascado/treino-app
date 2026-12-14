// ============================================================
// anilhas.js — "quais anilhas eu coloco em cada lado?"
//
// Regra: os DOIS halteres iguais e cada lado equilibrado.
// Então cada anilha é dividida por 4 lados (2 halteres × 2 lados).
// Ex.: 12 anilhas de 2 kg -> no máximo 3 por lado.
// ============================================================

export const ANILHAS_PADRAO = { 1: 8, 2: 12, 5: 4 };

/** Quantas anilhas de cada peso cabem por lado. */
function maximoPorLado(estoque) {
  return Object.entries(estoque)
    .map(([kg, qtd]) => ({ kg: Number(kg), max: Math.floor(qtd / 4) }))
    .filter((a) => a.max > 0)
    .sort((a, b) => b.kg - a.kg); // maiores primeiro
}

/**
 * Para um peso de anilhas por halter, devolve a lista de anilhas
 * de UM lado (ex.: [5, 2]) ou null se não der para montar.
 * Testa todas as combinações (são poucas) e prefere a com menos anilhas.
 */
export function montarLado(kgPorHalter, estoque = ANILHAS_PADRAO) {
  const alvo = kgPorHalter / 2;
  if (alvo === 0) return [];
  const tipos = maximoPorLado(estoque);
  let melhor = null;

  function tentar(i, restante, escolhidas) {
    if (restante === 0) {
      if (!melhor || escolhidas.length < melhor.length) melhor = [...escolhidas];
      return;
    }
    if (i >= tipos.length || restante < 0) return;
    const { kg, max } = tipos[i];
    for (let n = Math.min(max, Math.floor(restante / kg)); n >= 0; n--) {
      tentar(i + 1, restante - n * kg, [...escolhidas, ...Array(n).fill(kg)]);
    }
  }
  tentar(0, alvo, []);
  return melhor;
}

/** Todas as cargas (kg de anilhas por halter) que dá para montar. */
export function cargasPossiveis(estoque = ANILHAS_PADRAO) {
  const maxLado = maximoPorLado(estoque).reduce((s, a) => s + a.kg * a.max, 0);
  const cargas = [];
  for (let lado = 0; lado <= maxLado; lado++) {
    if (montarLado(lado * 2, estoque)) cargas.push(lado * 2);
  }
  return cargas;
}

/** [5, 2, 2] -> "1 × 5 kg + 2 × 2 kg" */
export function descreverLado(lado) {
  if (!lado || lado.length === 0) return 'sem anilhas (só a barrinha)';
  const contagem = {};
  lado.forEach((kg) => { contagem[kg] = (contagem[kg] ?? 0) + 1; });
  return Object.entries(contagem)
    .sort((a, b) => b[0] - a[0])
    .map(([kg, n]) => `${n} × ${kg} kg`)
    .join(' + ');
}

/** Peso total de um halter, somando a barrinha se ela for conhecida. */
export function pesoTotalHalter(kgAnilhas, pesoBarrinha) {
  return pesoBarrinha ? kgAnilhas + pesoBarrinha : kgAnilhas;
}

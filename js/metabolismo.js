// ============================================================
// metabolismo.js — quanto você gasta e quanto deveria comer.
//
// Base científica (v0.8, pesquisada):
//  - Gasto basal: Mifflin-St Jeor — a equação mais confiável em
//    pessoas com e sem obesidade (~75% das previsões dentro de ±10%).
//  - Rotina: fatores de atividade (PAL) da FAO/OMS/ONU. "Sedentário
//    ou atividade leve" = 1,40–1,69. O 1,2 comum em calculadoras fica
//    ABAIXO dessa faixa e subestima o gasto (~400 kcal no caso típico).
//  - Treino: SOMADO À PARTE e em GASTO LÍQUIDO (só o que passa do
//    repouso) — o repouso já está no basal × rotina; somar o bruto
//    contaria duas vezes.
//  - Déficit: 15% do gasto. Déficits grandes atrapalham ganho de massa.
//  - Proteína: por PESO DE REFERÊNCIA (limitado ao peso de IMC 30),
//    como recomendado para pessoas com obesidade.
//  - Melhor que qualquer fórmula: calibrar com os SEUS dados
//    (ver calibracao.js).
// ============================================================

// ---------------- Treino (METs do Compendium 2024) ----------------
//   02032  6.0  Circuit training, body weight exercises   -> aquecimento
//   02035  5.0  Circuit training, moderate effort         -> circuito 40/20
//   02055  5.8  Resistance training, circuit, supersets   -> circuito 45/15
const MET_AQUECIMENTO = 6.0;
// O MET do circuito depende do DESCANSO: transição curta (≤15 s) = supersérie.
const metDoCircuito = (transicao) => (transicao <= 15 ? 5.8 : 5.0);

/**
 * Gasto LÍQUIDO de um treino inteiro (kcal acima do repouso).
 * Bruto = MET × peso × horas. Repouso = o SEU basal por hora (mais
 * preciso que "1 MET", que superestima o repouso de pessoas maiores).
 * Sem perfil completo, usa MET − 1 como aproximação.
 */
export function kcalDoTreino(treino, perfil) {
  const peso = perfil?.pesoKg;
  if (!peso) return null;
  const segAq = treino.aquecimento.reduce((s, e) => s + e.segundos, 0);
  const { voltas, trabalho, transicao, exercicios } = treino.circuito;
  const segCirc = voltas * exercicios.length * (trabalho + transicao);
  const metCirc = metDoCircuito(transicao);

  const bruto = MET_AQUECIMENTO * peso * (segAq / 3600) + metCirc * peso * (segCirc / 3600);
  const horas = (segAq + segCirc) / 3600;
  const repouso = perfilCompleto(perfil) ? (gastoBasal(perfil) / 24) * horas : peso * horas;
  return Math.max(0, Math.round(bruto - repouso));
}

/** Para treinos encerrados antes: proporcional ao tempo feito. */
export function kcalProporcional(treino, perfil, segundosFeitos, segundosTotais) {
  const total = kcalDoTreino(treino, perfil);
  return total == null ? null : Math.round(total * Math.min(segundosFeitos / segundosTotais, 1));
}

// ---------------- Rotina e objetivo ----------------

// PAL da FAO/OMS/ONU, SEM o treino (que é somado à parte).
export const ROTINAS = {
  sentado: { rotulo: 'Sentado quase o dia todo', fator: 1.4 },
  misto:   { rotulo: 'Em pé / andando parte do dia', fator: 1.6 },
  fisico:  { rotulo: 'Trabalho físico', fator: 1.8 },
};

export const OBJETIVOS = {
  recomposicao: { rotulo: 'Perder gordura e ganhar massa', ajustePct: -0.15, proteinaGkg: 1.6 },
  manter:       { rotulo: 'Manter o peso', ajustePct: 0, proteinaGkg: 1.4 },
  ganhar:       { rotulo: 'Ganhar massa', ajustePct: 0.10, proteinaGkg: 1.6 },
};

/** Faixa útil de proteína (g/kg do peso de referência). */
const PROTEINA_FAIXA = [1.3, 2.0];

export const perfilCompleto = (p) => Boolean(p?.pesoKg && p?.alturaCm && p?.idade && p?.sexo);

/** Gasto basal (Mifflin-St Jeor): o que o corpo gasta parado. */
export function gastoBasal({ pesoKg, alturaCm, idade, sexo }) {
  const base = 10 * pesoKg + 6.25 * alturaCm - 5 * idade;
  return Math.round(sexo === 'f' ? base - 161 : base + 5);
}

/** Peso de referência para proteína: o menor entre o atual e o de IMC 30. */
export function pesoReferencia({ pesoKg, alturaCm }) {
  const m = alturaCm / 100;
  return Math.round(Math.min(pesoKg, 30 * m * m) * 10) / 10;
}

/**
 * Metas do dia.
 * - kcalTreinosHoje: gasto LÍQUIDO dos treinos de hoje (soma na meta).
 * - calibracao: se existir, o gasto real medido substitui a fórmula.
 */
export function metasDoDia(perfil, kcalTreinosHoje = 0, calibracao = null) {
  if (!perfilCompleto(perfil)) return null;
  const basal = gastoBasal(perfil);
  const rotina = ROTINAS[perfil.rotina] ?? ROTINAS.sentado;
  const objetivo = OBJETIVOS[perfil.objetivo] ?? OBJETIVOS.recomposicao;

  const gastoFormula = Math.round(basal * rotina.fator);
  const gastoRotina = calibracao?.gastoRotina ?? gastoFormula;
  const gastoTotal = gastoRotina + kcalTreinosHoje;
  // Proteção: a meta nunca fica abaixo do gasto basal.
  const metaKcal = Math.max(basal, gastoTotal * (1 + objetivo.ajustePct));

  const ref = pesoReferencia(perfil);
  return {
    basal,
    gastoFormula,
    gastoRotina,
    fonteGasto: calibracao ? 'calibrado' : 'formula',
    // Erro típico da equação (±10%) — mostrado como faixa, não como verdade.
    faixaGasto: [Math.round(gastoFormula * 0.9), Math.round(gastoFormula * 1.1)],
    kcalTreinosHoje,
    gastoTotal,
    metaKcal: Math.round(metaKcal / 10) * 10,
    pesoReferencia: ref,
    proteinaG: Math.round(ref * objetivo.proteinaGkg),
    proteinaFaixa: PROTEINA_FAIXA.map((f) => Math.round(ref * f)),
  };
}

export const formatarKcal = (n) => `${Math.round(n).toLocaleString('pt-BR')} kcal`;

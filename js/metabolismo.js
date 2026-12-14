// ============================================================
// metabolismo.js — quanto você gasta e quanto deveria comer.
//
// Tudo aqui é ESTIMATIVA (erro típico de ±10%). Serve para dar
// direção, não precisão de laboratório — e é isso que importa:
// consistência com um número razoável vence precisão abandonada.
// ============================================================

// ---------------- Gasto no treino (METs) ----------------
// MET = quantas vezes o gasto de repouso. kcal ≈ MET × peso × horas.
// Valores do Compendium of Physical Activities (2024):
//   02032  6.0  Circuit training, body weight exercises   -> aquecimento
//   02035  5.0  Circuit training, moderate effort         -> circuito 40/20
//   02055  5.8  Resistance training, circuit, supersets   -> circuito 45/15 (menos descanso)
const MET_AQUECIMENTO = 6.0;
const MET_CIRCUITO = { minimo: 5.0, normal: 5.0, completo: 5.8 };

/** Gasto estimado de um treino inteiro, em kcal. null se não souber o peso. */
export function kcalDoTreino(treino, pesoKg) {
  if (!pesoKg) return null;
  const segAquecimento = treino.aquecimento.reduce((s, e) => s + e.segundos, 0);
  const { voltas, trabalho, transicao, exercicios } = treino.circuito;
  const segCircuito = voltas * exercicios.length * (trabalho + transicao);
  return kcalPorTempo(MET_AQUECIMENTO, pesoKg, segAquecimento)
       + kcalPorTempo(MET_CIRCUITO[treino.nivel] ?? 5.0, pesoKg, segCircuito);
}

/** Para treinos encerrados antes: proporcional ao tempo feito. */
export function kcalProporcional(treino, pesoKg, segundosFeitos, segundosTotais) {
  const total = kcalDoTreino(treino, pesoKg);
  return total == null ? null : Math.round(total * Math.min(segundosFeitos / segundosTotais, 1));
}

const kcalPorTempo = (met, pesoKg, segundos) => Math.round(met * pesoKg * (segundos / 3600));

// ---------------- Metas do dia ----------------

// Fator de atividade SÓ da rotina (o treino é somado à parte,
// pelo gasto real do dia — assim não contamos duas vezes).
export const ROTINAS = {
  sentado: { rotulo: 'Sentado quase o dia todo', fator: 1.2 },
  misto:   { rotulo: 'Em pé / andando parte do dia', fator: 1.375 },
  fisico:  { rotulo: 'Trabalho físico', fator: 1.55 },
};

export const OBJETIVOS = {
  recomposicao: { rotulo: 'Perder gordura e ganhar massa', ajusteKcal: -400, proteinaGkg: 2.0 },
  manter:       { rotulo: 'Manter o peso', ajusteKcal: 0, proteinaGkg: 1.6 },
  ganhar:       { rotulo: 'Ganhar massa', ajusteKcal: 250, proteinaGkg: 1.8 },
};

/** Perfil completo o suficiente para calcular? */
export const perfilCompleto = (p) => Boolean(p?.pesoKg && p?.alturaCm && p?.idade && p?.sexo);

/** Gasto basal (Mifflin-St Jeor): o que o corpo gasta parado. */
export function gastoBasal({ pesoKg, alturaCm, idade, sexo }) {
  const base = 10 * pesoKg + 6.25 * alturaCm - 5 * idade;
  return Math.round(sexo === 'f' ? base - 161 : base + 5);
}

/**
 * Metas do dia. kcalTreinosHoje entra somando: dia de treino
 * você pode (e deve) comer um pouco mais.
 */
export function metasDoDia(perfil, kcalTreinosHoje = 0) {
  if (!perfilCompleto(perfil)) return null;
  const basal = gastoBasal(perfil);
  const rotina = ROTINAS[perfil.rotina] ?? ROTINAS.sentado;
  const objetivo = OBJETIVOS[perfil.objetivo] ?? OBJETIVOS.recomposicao;

  const gastoRotina = Math.round(basal * rotina.fator);
  const gastoTotal = gastoRotina + kcalTreinosHoje;
  // Proteção: a meta nunca fica abaixo do gasto basal.
  const metaKcal = Math.max(basal, gastoTotal + objetivo.ajusteKcal);

  return {
    basal,
    gastoRotina,
    kcalTreinosHoje,
    gastoTotal,
    metaKcal: Math.round(metaKcal / 10) * 10,
    proteinaG: Math.round(perfil.pesoKg * objetivo.proteinaGkg),
  };
}

export const formatarKcal = (n) => `${Math.round(n).toLocaleString('pt-BR')} kcal`;

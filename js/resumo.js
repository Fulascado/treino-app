// ============================================================
// resumo.js — junta DADOS (store) e CÁLCULOS (metabolismo,
// calibração) num lugar só, para todas as telas mostrarem
// exatamente os mesmos números.
// ============================================================

import { metasDoDia } from './metabolismo.js';
import { estimarGasto, JANELA_DIAS } from './calibracao.js';
import { lerConfig, treinosDeHoje, todosOsPesos, totaisPorDia, treinoPorDia, chaveDia } from './store.js';

/** Metas de hoje, já considerando o treino feito e a calibração aceita. */
export function metasDeHoje() {
  const config = lerConfig();
  const kcalTreino = treinosDeHoje().reduce((s, r) => s + (r.kcal ?? 0), 0);
  return metasDoDia(config.perfil, kcalTreino, config.calibracao);
}

/** Estimativa do gasto real com os dados das últimas 4 semanas. */
export function calibracaoAtual() {
  return estimarGasto({
    pesos: todosOsPesos(),
    kcalPorDia: totaisPorDia(JANELA_DIAS),
    treinoLiquidoPorDia: treinoPorDia(),
    hoje: chaveDia(),
  });
}

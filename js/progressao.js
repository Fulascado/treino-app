// ============================================================
// progressao.js — transforma o "Pesado / Ok / Fácil" em ação.
//
// Regra simples e previsível (melhor que "inteligente" e confusa):
//   2 treinos seguidos FÁCEIS com a mesma carga  -> sugere +1 degrau
//   2 treinos seguidos PESADOS com a mesma carga -> sugere -1 degrau
// Um "degrau" = a próxima carga montável com as suas anilhas (2 kg).
// ============================================================

import { cargasPossiveis } from './anilhas.js';

export function sugestaoDeCarga(registros, config) {
  const atual = config.cargaHalterKg;
  const ultimos = registros.filter((r) => r.sensacao && r.cargaHalterKg != null).slice(-2);
  if (ultimos.length < 2) return null;
  if (!ultimos.every((r) => r.cargaHalterKg === atual)) return null;

  // Você já disse "manter" depois deste mesmo treino? Não insiste.
  if (config.sugestaoDispensadaEm === ultimos[1].id) return null;

  const cargas = cargasPossiveis(config.anilhas);
  const i = cargas.indexOf(atual);

  if (ultimos.every((r) => r.sensacao === 'facil') && i >= 0 && i < cargas.length - 1) {
    return { tipo: 'subir', de: atual, para: cargas[i + 1], ultimoId: ultimos[1].id,
      texto: `Dois treinos fáceis seguidos com ${atual} kg. Hora de subir para ${cargas[i + 1]} kg?` };
  }
  if (ultimos.every((r) => r.sensacao === 'pesado') && i > 0) {
    return { tipo: 'descer', de: atual, para: cargas[i - 1], ultimoId: ultimos[1].id,
      texto: `Dois treinos pesados seguidos com ${atual} kg. Que tal ${cargas[i - 1]} kg por uns dias? (ou use o Treino Mínimo)` };
  }
  return null;
}

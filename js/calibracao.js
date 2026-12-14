// ============================================================
// calibracao.js — o gasto REAL do seu corpo, medido pelos seus dados.
//
// Ideia (balanço de energia):
//   comeu em média X kcal/dia e o peso caiu Y kg/dia
//   => gastou ≈ X + Y × 7700 kcal/dia
// 7700 kcal ≈ energia de 1 kg de tecido perdido (aproximação usual;
// modelos dinâmicos usam valores um pouco diferentes).
//
// Pesquisas (Hall et al.) mostram que são precisos ~4 semanas de
// pesagens frequentes para o erro cair abaixo de ~300 kcal/dia.
// Por isso o app só calibra com dados suficientes.
// ============================================================

const KCAL_POR_KG = 7700;
export const JANELA_DIAS = 28;
const MIN_DIAS_COMIDA = 20;   // dias com refeições registradas
const MIN_PESAGENS = 10;
const MIN_INTERVALO = 21;     // dias entre a 1ª e a última pesagem

/** Inclinação (kg/dia) por regressão linear: menos sensível a um dia de "água". */
function tendencia(pontos) {
  const n = pontos.length;
  const mx = pontos.reduce((s, p) => s + p.x, 0) / n;
  const my = pontos.reduce((s, p) => s + p.y, 0) / n;
  let num = 0;
  let den = 0;
  for (const p of pontos) { num += (p.x - mx) * (p.y - my); den += (p.x - mx) ** 2; }
  return den ? num / den : 0;
}

const diaParaNumero = (dia) => Math.round(new Date(`${dia}T12:00:00`).getTime() / 86_400_000);

/**
 * pesos: [{ dia: 'AAAA-MM-DD', kg }]
 * kcalPorDia: { 'AAAA-MM-DD': { kcal } }
 * treinoLiquidoPorDia: { 'AAAA-MM-DD': kcal } — para separar a rotina do treino
 * hoje: 'AAAA-MM-DD'
 */
export function estimarGasto({ pesos, kcalPorDia, treinoLiquidoPorDia = {}, hoje }) {
  // Termina ONTEM: o dia de hoje ainda está incompleto e puxaria a média para baixo.
  const fim = diaParaNumero(hoje) - 1;
  const inicio = fim - JANELA_DIAS + 1;
  const naJanela = (dia) => { const n = diaParaNumero(dia); return n >= inicio && n <= fim; };

  const pontos = pesos.filter((p) => naJanela(p.dia)).map((p) => ({ x: diaParaNumero(p.dia), y: p.kg }));
  const diasComida = Object.entries(kcalPorDia).filter(([dia]) => naJanela(dia));
  const intervalo = pontos.length ? Math.max(...pontos.map((p) => p.x)) - Math.min(...pontos.map((p) => p.x)) : 0;

  const progresso = {
    diasComida: diasComida.length, minDiasComida: MIN_DIAS_COMIDA,
    pesagens: pontos.length, minPesagens: MIN_PESAGENS,
    intervalo, minIntervalo: MIN_INTERVALO,
  };
  const pronto = diasComida.length >= MIN_DIAS_COMIDA && pontos.length >= MIN_PESAGENS && intervalo >= MIN_INTERVALO;
  if (!pronto) return { pronto: false, progresso };

  const mediaComida = diasComida.reduce((s, [, d]) => s + d.kcal, 0) / diasComida.length;
  const kgPorDia = tendencia(pontos);
  const gastoTotal = mediaComida - kgPorDia * KCAL_POR_KG;

  // Tira a média do treino para obter o gasto da ROTINA (o treino do dia é somado à parte).
  const mediaTreino = Object.entries(treinoLiquidoPorDia)
    .filter(([dia]) => naJanela(dia))
    .reduce((s, [, k]) => s + k, 0) / JANELA_DIAS;

  return {
    pronto: true,
    progresso,
    mediaComida: Math.round(mediaComida),
    kgPorSemana: Math.round(kgPorDia * 7 * 100) / 100,
    gastoTotal: Math.round(gastoTotal),
    gastoRotina: Math.round(gastoTotal - mediaTreino),
  };
}

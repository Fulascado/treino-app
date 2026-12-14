// ============================================================
// conquistas.js — o que sustenta o hábito, SEM culpa.
//
//  - Semanas seguidas batendo a meta (não "dias seguidos": descansar
//    um dia não zera nada).
//  - Progresso de carga: prova concreta de que você ficou mais forte.
//  - Marcos silenciosos: só aparecem na tela de conclusão, em números
//    redondos. Nada de aba de medalhas.
//
// Puro: recebe registros, devolve números. Testado em scripts/validar.mjs.
// ============================================================

import { inicioDaSemana } from './coach.js';

const chave = (data) => inicioDaSemana(data).getTime();

/**
 * Semanas seguidas com a meta batida, terminando na semana atual.
 * A semana atual só ENTRA se já bateu a meta; se ainda não bateu,
 * ela está "em andamento" e não quebra a sequência.
 */
export function semanasSeguidas(registros, meta, agora = new Date()) {
  const porSemana = new Map();
  for (const r of registros) porSemana.set(chave(r.data), (porSemana.get(chave(r.data)) ?? 0) + 1);

  const semana = inicioDaSemana(agora);
  let total = 0;
  if ((porSemana.get(semana.getTime()) ?? 0) >= meta) total += 1;
  for (;;) {
    semana.setDate(semana.getDate() - 7);
    if ((porSemana.get(semana.getTime()) ?? 0) >= meta) total += 1;
    else break;
  }
  return total;
}

/** Carga no começo e no fim dos últimos N dias: { de, para } se subiu. */
export function progressoDeCarga(registros, agora = new Date(), dias = 30) {
  const limite = agora.getTime() - dias * 86_400_000;
  const comCarga = registros.filter((r) => r.cargaHalterKg != null && new Date(r.data).getTime() >= limite);
  if (comCarga.length < 2) return null;
  const de = comCarga[0].cargaHalterKg;
  const para = comCarga.at(-1).cargaHalterKg;
  return para > de ? { de, para } : null;
}

const MARCOS_TREINOS = [1, 5, 10, 25, 50, 75, 100, 150, 200, 300, 500];
const MARCOS_HORAS = [5, 10, 25, 50, 100, 200];

/**
 * Marco atingido COM o treino que acabou de ser salvo (o último da lista).
 * Devolve um texto curto ou null.
 */
export function marcoAtingido(registros) {
  const n = registros.length;
  if (MARCOS_TREINOS.includes(n)) return n === 1 ? '🌱 Primeiro treino. O mais difícil já foi.' : `🏅 ${n}º treino!`;

  const horas = (lista) => lista.reduce((s, r) => s + (r.duracaoSeg ?? 0), 0) / 3600;
  const antes = horas(registros.slice(0, -1));
  const depois = horas(registros);
  const cruzou = MARCOS_HORAS.find((h) => antes < h && depois >= h);
  return cruzou ? `⏱️ ${cruzou} horas de treino acumuladas!` : null;
}

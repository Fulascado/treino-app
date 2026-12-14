// ============================================================
// mapa.js — mapa muscular (frente e costas): ilustração base + contornos SVG acesos.
//
// Cada músculo é uma forma com id. O mesmo desenho serve para:
//  - um exercício: primários em lilás forte, secundários em lilás suave;
//  - a semana: cada músculo pintado pela intensidade de uso.
// Base ~50 KB (webp) + contornos ~15 KB; funciona offline (cache do sw).
// Para trocar a ilustração: scripts/gerar-mapa.py.
//
// SVG precisa de createElementNS (não dá para usar el() do ui.js,
// que cria elementos HTML).
// ============================================================

import { EXERCICIOS } from './exercicios.js';
import { FORMAS, MAPA_LARGURA, MAPA_ALTURA, MAPA_MEIO } from './dados/mapa-formas.js';

const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
};

let contador = 0;

/**
 * intensidades: { musculo: 0..1 }. Devolve o elemento <svg>.
 * Base: ilustração recortada (img/mapa-base.webp). Por cima, o contorno de cada
 * grupo (js/dados/mapa-formas.js), aceso com brilho conforme a intensidade.
 */
export function mapaMuscular(intensidades, { titulo = 'Mapa muscular' } = {}) {
  const alturaTotal = MAPA_ALTURA + 56;
  const raiz = svg('svg', { viewBox: `0 0 ${MAPA_LARGURA} ${alturaTotal}`, class: 'mapa', role: 'img', 'aria-label': titulo });

  // Brilho (glow): um filtro por mapa, com id único (pode haver vários na tela).
  const idBrilho = `mapa-brilho-${++contador}`;
  const filtro = svg('filter', { id: idBrilho, x: '-30%', y: '-30%', width: '160%', height: '160%' });
  filtro.append(
    svg('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: '9', result: 'borrado' }),
    (() => { const m = svg('feMerge'); m.append(svg('feMergeNode', { in: 'borrado' }), svg('feMergeNode', { in: 'SourceGraphic' })); return m; })(),
  );
  const defs = svg('defs');
  defs.append(filtro);
  raiz.append(defs, svg('image', { href: 'img/mapa-base.webp', x: 0, y: 0, width: MAPA_LARGURA, height: MAPA_ALTURA }));

  for (const [musculo, d] of Object.entries(FORMAS)) {
    const i = Math.min(intensidades[musculo] ?? 0, 1);
    if (i <= 0) continue;
    const forma = svg('path', { d, class: 'mapa-musculo', filter: `url(#${idBrilho})` });
    forma.style.fillOpacity = String(0.15 + 0.75 * i);
    const nome = svg('title');
    nome.textContent = musculo;
    forma.append(nome);
    raiz.append(forma);
  }
  const rotulo = (x, texto) => { const t = svg('text', { x, y: MAPA_ALTURA + 42, 'text-anchor': 'middle', class: 'mapa-rotulo' }); t.textContent = texto; return t; };
  raiz.append(rotulo(MAPA_MEIO / 2, 'frente'), rotulo(MAPA_MEIO * 1.5, 'costas'));
  return raiz;
}

/** Um exercício: primários = 1 (forte), secundários = 0.35 (suave). */
export function mapaDoExercicio(id) {
  const alvo = EXERCICIOS[id]?.alvo ?? { p: [], s: [] };
  const int = {};
  for (const m of alvo.s) int[m] = 0.35;
  for (const m of alvo.p) int[m] = 1;
  return mapaMuscular(int, { titulo: `Músculos de ${EXERCICIOS[id]?.nome ?? id}` });
}

/** Uma lista de exercícios feitos (ids): intensidade proporcional ao uso. */
export function intensidadeDeUso(idsExercicios) {
  const soma = {};
  for (const id of idsExercicios) {
    const alvo = EXERCICIOS[id]?.alvo;
    if (!alvo) continue;
    for (const m of alvo.p) soma[m] = (soma[m] ?? 0) + 1;
    for (const m of alvo.s) soma[m] = (soma[m] ?? 0) + 0.5;
  }
  const max = Math.max(1, ...Object.values(soma));
  return Object.fromEntries(Object.entries(soma).map(([m, v]) => [m, v / max]));
}

/** Exercício é cardio (coração), sem músculo para pintar? */
export const ehCardio = (id) => (EXERCICIOS[id]?.alvo?.p ?? []).includes('coracao');

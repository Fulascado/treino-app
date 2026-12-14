// ============================================================
// mapa.js — mapa muscular em SVG (frente e costas), sem imagens.
//
// Cada músculo é uma forma com id. O mesmo desenho serve para:
//  - um exercício: primários em lilás forte, secundários em lilás suave;
//  - a semana: cada músculo pintado pela intensidade de uso.
// Pesa poucos KB e funciona offline.
//
// SVG precisa de createElementNS (não dá para usar el() do ui.js,
// que cria elementos HTML).
// ============================================================

import { EXERCICIOS } from './exercicios.js';

const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
};

// Formas: [músculo, tipo, atributos]. Frente centrada em x=55; costas em x=185.
const E = (m, cx, cy, rx, ry) => [m, 'ellipse', { cx, cy, rx, ry }];
const R = (m, x, y, width, height, rx = 6) => [m, 'rect', { x, y, width, height, rx }];
const espelho = (m, cx, cy, rx, ry, centro) => [E(m, cx, cy, rx, ry), E(m, 2 * centro - cx, cy, rx, ry)];

const FORMAS = [
  // ---- Frente ----
  ...espelho('ombros', 33, 52, 10, 8, 55),
  ...espelho('peito', 46, 63, 10, 8, 55),
  ...espelho('biceps', 25, 78, 6, 12, 55),
  ...espelho('antebraco', 21, 104, 5, 13, 55),
  R('abdomen', 45, 73, 20, 36),
  ...espelho('quadriceps', 46, 142, 8, 22, 55),
  E('adutores', 55, 132, 3, 10),
  ...espelho('panturrilha', 46, 192, 6, 14, 55),
  // ---- Costas ----
  ...espelho('ombros', 163, 52, 10, 8, 185),
  R('costas', 168, 58, 34, 34, 8),
  ...espelho('triceps', 155, 78, 6, 12, 185),
  ...espelho('antebraco', 151, 104, 5, 13, 185),
  R('lombar', 175, 94, 20, 14, 5),
  ...espelho('gluteos', 176, 121, 10, 9, 185),
  ...espelho('posterior', 176, 149, 8, 20, 185),
  ...espelho('panturrilha', 176, 192, 6, 14, 185),
];

/** Silhueta neutra (cabeça, tronco, membros) para dar contexto. */
function silhueta(g, cx) {
  g.append(
    svg('circle', { cx, cy: 18, r: 12, class: 'mapa-base' }),
    svg('rect', { x: cx - 4, y: 29, width: 8, height: 8, class: 'mapa-base' }),
    svg('rect', { x: cx - 24, y: 42, width: 48, height: 72, rx: 14, class: 'mapa-base' }),
    svg('rect', { x: cx - 36, y: 46, width: 10, height: 74, rx: 5, class: 'mapa-base' }),
    svg('rect', { x: cx + 26, y: 46, width: 10, height: 74, rx: 5, class: 'mapa-base' }),
    svg('rect', { x: cx - 19, y: 112, width: 17, height: 98, rx: 8, class: 'mapa-base' }),
    svg('rect', { x: cx + 2, y: 112, width: 17, height: 98, rx: 8, class: 'mapa-base' }),
  );
}

/**
 * intensidades: { musculo: 0..1 }. Devolve o elemento <svg>.
 * legenda: textos sob cada lado.
 */
export function mapaMuscular(intensidades, { titulo = 'Mapa muscular' } = {}) {
  const raiz = svg('svg', { viewBox: '0 0 240 225', class: 'mapa', role: 'img', 'aria-label': titulo });
  const base = svg('g');
  silhueta(base, 55);
  silhueta(base, 185);
  raiz.append(base);

  for (const [musculo, tipo, attrs] of FORMAS) {
    const forma = svg(tipo, { ...attrs, class: 'mapa-musculo' });
    const i = intensidades[musculo] ?? 0;
    if (i > 0) {
      forma.classList.add('ativo');
      forma.style.fillOpacity = String(0.25 + 0.75 * Math.min(i, 1));
    }
    const nome = svg('title');
    nome.textContent = musculo;
    forma.append(nome);
    raiz.append(forma);
  }
  const rotulo = (x, texto) => { const t = svg('text', { x, y: 222, 'text-anchor': 'middle', class: 'mapa-rotulo' }); t.textContent = texto; return t; };
  raiz.append(rotulo(55, 'frente'), rotulo(185, 'costas'));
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

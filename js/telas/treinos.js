// ============================================================
// telas/treinos.js — lista dos níveis (#/treinos) e detalhe de
// um treino com o "como fazer" de cada exercício (#/treinos/normal).
// ============================================================

import { TREINOS, minutosDoTreino, usaHalteres } from '../workouts.js';
import { linkVideo } from '../exercicios.js';
import { montarLado, descreverLado, pesoTotalHalter } from '../anilhas.js';
import { lerConfig } from '../store.js';
import { kcalDoTreino } from '../metabolismo.js';
import { iniciarTreino } from '../player.js';
import { cartaoSugestao } from './sugestao.js';
import { $, el, preencher } from '../ui.js';

export function renderTreinos(nivel) {
  const container = $('treinos-conteudo');
  if (nivel && TREINOS[nivel]) preencher(container, detalhe(TREINOS[nivel]));
  else preencher(container, lista());
}

// ---------------- Lista de níveis ----------------

function lista() {
  return [
    el('p', { class: 'subtitulo' }, 'Escolha pelo seu nível de energia hoje. Todos contam para a meta da semana.'),
    ...Object.entries(TREINOS).map(([nivel, t]) =>
      el('a', { class: 'card card-treino', href: `#/treinos/${nivel}` },
        el('span', { class: 'card-emoji' }, t.emoji),
        el('div', {},
          el('strong', {}, t.nome),
          el('span', { class: 'card-meta' }, `${minutosDoTreino(t)} min · ${t.circuito.exercicios.length} exercícios · ${t.circuito.voltas} voltas${textoKcal(t)}`),
          el('span', { class: 'card-quando' }, t.quando),
        ),
        el('span', { class: 'card-seta' }, '›'),
      )),
  ];
}

// ---------------- Detalhe de um treino ----------------

function detalhe(treino) {
  const { circuito } = treino;
  return [
    el('a', { class: 'voltar', href: '#/treinos' }, '‹ Treinos'),
    el('h2', {}, `${treino.emoji} ${treino.nome}`),
    el('p', { class: 'subtitulo' }, treino.descricao),
    el('p', { class: 'resumo-treino' },
      `${minutosDoTreino(treino)} min · ${circuito.voltas} voltas · ${circuito.trabalho}s fazendo / ${circuito.transicao}s de transição`),
    blocoKcal(treino),

    usaHalteres(treino) && cartaoSugestao(() => renderTreinos(treino.nivel)),
    usaHalteres(treino) && blocoMontagem(),

    el('button', { class: 'btn-principal', onclick: () => iniciarTreino(treino) }, '▶ Começar'),

    el('h3', {}, 'Aquecimento'),
    ...unicos(treino.aquecimento).map((ex) => cartaoExercicio(ex)),

    el('h3', {}, `Circuito (repete ${circuito.voltas}×)`),
    ...circuito.exercicios.map((ex, i) => cartaoExercicio(ex, i + 1)),
  ];
}

/** " · ~180 kcal" quando o peso está no perfil. */
function textoKcal(treino) {
  const kcal = kcalDoTreino(treino, lerConfig().perfil);
  return kcal ? ` · ~${kcal} kcal` : '';
}

function blocoKcal(treino) {
  const perfil = lerConfig().perfil;
  const kcal = kcalDoTreino(treino, perfil);
  return kcal
    ? el('p', { class: 'card-meta' }, `🔥 Gasto estimado: ~${kcal} kcal além do repouso (para ${perfil.pesoKg} kg)`)
    : el('a', { class: 'link', href: '#/ajustes' }, '🔥 Informe seu peso em Ajustes para ver o gasto em calorias');
}

/** "Monte cada halter com..." — usa a carga e as anilhas dos Ajustes. */
function blocoMontagem() {
  const { cargaHalterKg, pesoBarrinhaKg, anilhas } = lerConfig();
  const lado = montarLado(cargaHalterKg, anilhas);
  const total = pesoTotalHalter(cargaHalterKg, pesoBarrinhaKg);

  return el('div', { class: 'card montagem' },
    el('strong', {}, '🏋️ Monte os halteres antes de começar'),
    el('p', {}, `Cada lado de cada halter: ${descreverLado(lado)}`),
    el('p', { class: 'card-meta' },
      pesoBarrinhaKg
        ? `= ${total} kg por halter (${cargaHalterKg} kg de anilhas + ${pesoBarrinhaKg} kg da barrinha)`
        : `= ${cargaHalterKg} kg de anilhas por halter (+ a barrinha)`),
    el('a', { href: '#/ajustes', class: 'link' }, 'Mudar a carga em Ajustes'),
  );
}

/** Um exercício como "sanfona": toque no nome para ver como fazer. */
function cartaoExercicio(ex, numero) {
  return el('details', { class: 'card exercicio' },
    el('summary', {},
      numero ? el('span', { class: 'numero' }, numero) : null,
      el('span', { class: 'ex-nome' }, ex.nome, ex.segundos ? el('small', {}, ` · ${ex.segundos}s`) : null),
      el('span', { class: 'ex-equip' }, ex.equipamento),
    ),
    el('div', { class: 'ex-corpo' },
      el('p', { class: 'ex-musculos' }, `Trabalha: ${ex.musculos}`),
      el('ol', {}, ex.passos.map((p) => el('li', {}, p))),
      el('p', { class: 'ex-erros' }, el('strong', {}, '⚠️ Evite: '), ex.erros.join(' ')),
      el('p', { class: 'ex-facilitar' }, el('strong', {}, '🪶 Mais fácil: '), ex.facilitar),
      el('a', { class: 'link', href: linkVideo(ex.nome), target: '_blank', rel: 'noopener' }, '▶ Ver vídeos da execução no YouTube'),
    ),
  );
}

/** O aquecimento pode repetir exercício (corda no início e no fim). */
function unicos(lista) {
  const vistos = new Set();
  return lista.filter((e) => !vistos.has(e.id) && vistos.add(e.id));
}

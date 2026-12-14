// ============================================================
// telas/historico.js — o que você já fez.
// ============================================================

import { todosOsTreinos, treinosDaSemana } from '../store.js';
import { $, el, preencher, NIVEIS, SENSACOES } from '../ui.js';

export function renderHistorico() {
  const todos = todosOsTreinos();
  const minutos = Math.round(todos.reduce((s, r) => s + (r.duracaoSeg ?? 0), 0) / 60);
  const kcal = todos.reduce((s, r) => s + (r.kcal ?? 0), 0);

  if (todos.length === 0) {
    preencher($('historico-conteudo'),
      el('div', { class: 'card vazio' }, 'Nenhum treino registrado ainda.', el('br'), 'O primeiro é o mais difícil — e o mais importante.'));
    return;
  }

  preencher($('historico-conteudo'),
    el('div', { class: 'stats' },
      estatistica(treinosDaSemana().length, 'nesta semana'),
      estatistica(minutos, 'minutos'),
      estatistica(kcal.toLocaleString('pt-BR'), 'kcal gastas'),
    ),
    el('h3', {}, 'Treinos'),
    ...[...todos].reverse().map((r) =>
      el('div', { class: 'card linha-historico' },
        el('div', {},
          el('strong', {}, NIVEIS[r.nivel] ?? r.nivel),
          el('span', { class: 'card-meta' },
            new Date(r.data).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' }),
            ` · ${Math.round(r.duracaoSeg / 60)} min`,
            r.cargaHalterKg ? ` · ${r.cargaHalterKg} kg` : '',
            r.kcal ? ` · ~${r.kcal} kcal` : '',
            r.completo ? '' : ' · encerrado antes'),
        ),
        el('span', { class: 'sensacao' }, SENSACOES[r.sensacao] ?? ''),
      )),
  );
}

function estatistica(valor, rotulo) {
  return el('div', { class: 'card stat' }, el('strong', {}, valor), el('span', {}, rotulo));
}

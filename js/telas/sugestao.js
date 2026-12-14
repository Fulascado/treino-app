// ============================================================
// telas/sugestao.js — cartão "Hora de subir a carga?" reutilizável
// (aparece na recompensa e na tela do treino).
// ============================================================

import { sugestaoDeCarga } from '../progressao.js';
import { montarLado, descreverLado } from '../anilhas.js';
import { todosOsTreinos, lerConfig, salvarConfig } from '../store.js';
import { el, mostrarToast } from '../ui.js';

/** Devolve o cartão, ou null se não houver sugestão. aoResolver redesenha a tela. */
export function cartaoSugestao(aoResolver = () => {}) {
  const config = lerConfig();
  const s = sugestaoDeCarga(todosOsTreinos(), config);
  if (!s) return null;

  return el('div', { class: `card sugestao ${s.tipo}` },
    el('strong', {}, s.tipo === 'subir' ? '💪 Evolução' : '🪶 Ajuste'),
    el('p', {}, s.texto),
    el('p', { class: 'card-meta' }, `Montagem com ${s.para} kg: ${descreverLado(montarLado(s.para, config.anilhas))} em cada lado`),
    el('div', { class: 'opcoes-seg' },
      el('button', {
        class: 'opcao', 'aria-pressed': 'true',
        onclick: () => { salvarConfig({ cargaHalterKg: s.para }); mostrarToast(`Carga atualizada: ${s.para} kg por halter`); aoResolver(); },
      }, s.tipo === 'subir' ? `Subir para ${s.para} kg` : `Usar ${s.para} kg`),
      el('button', {
        class: 'opcao',
        onclick: () => { salvarConfig({ sugestaoDispensadaEm: s.ultimoId }); aoResolver(); },
      }, `Manter ${s.de} kg`),
    ),
  );
}

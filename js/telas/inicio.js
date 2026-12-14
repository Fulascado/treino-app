// ============================================================
// telas/inicio.js — o painel de chegada.
// Continua com UMA decisão em destaque: o treino mínimo.
// ============================================================

import { TREINOS, minutosDoTreino } from '../workouts.js';
import { treinosDaSemana, todosOsTreinos, treinosDeHoje, metaSemanal, lerConfig } from '../store.js';
import { metasDoDia, kcalDoTreino, formatarKcal } from '../metabolismo.js';
import { iniciarTreino } from '../player.js';
import { $, el, preencher, NIVEIS } from '../ui.js';

export function renderInicio() {
  const feitos = treinosDaSemana().length;
  const meta = metaSemanal();

  $('anel-valor').textContent = `${feitos}/${meta}`;
  const circunferencia = 2 * Math.PI * 52;
  const anel = $('anel-progresso');
  anel.style.strokeDasharray = circunferencia;
  anel.style.strokeDashoffset = circunferencia * (1 - Math.min(feitos / meta, 1));

  const hora = new Date().getHours();
  $('saudacao').textContent = hora < 12 ? 'Bom dia.' : hora < 18 ? 'Boa tarde.' : 'Boa noite.';
  $('btn-iniciar').textContent = `▶ Só ${minutosDoTreino(TREINOS.minimo)} minutos`;

  const ultimo = todosOsTreinos().at(-1);
  $('ultimo-treino').textContent = ultimo
    ? `Último treino: ${NIVEIS[ultimo.nivel] ?? ultimo.nivel}, ${new Date(ultimo.data).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' })}`
    : 'Nenhum treino ainda. Hoje é um ótimo dia para o primeiro.';

  renderHoje();
}

/** Cartão "Hoje": metas do dia e quanto o treino acrescenta. */
function renderHoje() {
  const perfil = lerConfig().perfil;
  const kcalHoje = treinosDeHoje().reduce((s, r) => s + (r.kcal ?? 0), 0);
  const m = metasDoDia(perfil, kcalHoje);

  if (!m) {
    preencher($('hoje'), el('a', { href: '#/ajustes', class: 'link' }, '👤 Complete seu perfil em Ajustes para ver suas metas de calorias'));
    return;
  }
  preencher($('hoje'),
    el('div', { class: 'metas-grade' },
      el('div', {}, el('span', {}, 'Meta de hoje'), el('strong', {}, formatarKcal(m.metaKcal))),
      el('div', {}, el('span', {}, 'Proteína'), el('strong', {}, `${m.proteinaG} g`)),
    ),
    el('p', { class: 'card-meta' }, kcalHoje
      ? `✓ Inclui +${kcalHoje} kcal do treino de hoje`
      : `Treinando hoje, a meta sobe ~${kcalDoTreino(TREINOS.minimo, perfil.pesoKg)} kcal (treino mínimo)`),
  );
}

$('btn-iniciar').addEventListener('click', () => iniciarTreino(TREINOS.minimo));

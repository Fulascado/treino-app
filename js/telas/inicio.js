// ============================================================
// telas/inicio.js — o painel de chegada.
// Continua com UMA decisão em destaque: o treino mínimo.
// ============================================================

import { TREINOS, minutosDoTreino } from '../workouts.js';
import { treinosDaSemana, todosOsTreinos, metaSemanal } from '../store.js';
import { iniciarTreino } from '../player.js';
import { $, NIVEIS } from '../ui.js';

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
}

$('btn-iniciar').addEventListener('click', () => iniciarTreino(TREINOS.minimo));

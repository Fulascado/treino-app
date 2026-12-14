// ============================================================
// telas/inicio.js — o painel de chegada.
// Continua com UMA decisão em destaque: o treino mínimo.
// ============================================================

import { TREINOS, minutosDoTreino } from '../workouts.js';
import { treinosDaSemana, todosOsTreinos, treinosDeHoje, metaSemanal, lerConfig, refeicoesDoDia } from '../store.js';
import { somar } from '../refeicoes.js';
import { metasDoDia } from '../metabolismo.js';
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
  $('anel-progresso').closest('.anel-wrap').classList.toggle('completo', feitos >= meta);

  renderSemana();

  const hora = new Date().getHours();
  $('saudacao').textContent = hora < 12 ? 'Bom dia.' : hora < 18 ? 'Boa tarde.' : 'Boa noite.';
  $('btn-iniciar').textContent = `▶ Só ${minutosDoTreino(TREINOS.minimo)} minutos`;

  const ultimo = todosOsTreinos().at(-1);
  $('ultimo-treino').textContent = ultimo
    ? `Último treino: ${NIVEIS[ultimo.nivel] ?? ultimo.nivel}, ${new Date(ultimo.data).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' })}`
    : 'Nenhum treino ainda. Hoje é um ótimo dia para o primeiro.';

  renderHoje();
}

/** Bolinhas seg–dom: cheia = treinou, contorno = hoje. */
function renderSemana() {
  const inicio = new Date();
  inicio.setHours(0, 0, 0, 0);
  inicio.setDate(inicio.getDate() - ((inicio.getDay() + 6) % 7)); // segunda

  const diasComTreino = new Set(treinosDaSemana().map((r) => new Date(r.data).toDateString()));
  const hoje = new Date().toDateString();

  preencher($('semana'), ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((letra, i) => {
    const dia = new Date(inicio);
    dia.setDate(inicio.getDate() + i);
    const chave = dia.toDateString();
    const classes = ['dia', diasComTreino.has(chave) && 'feito', chave === hoje && 'hoje', dia > new Date() && 'futuro']
      .filter(Boolean).join(' ');
    return el('div', { class: classes }, el('span', { class: 'bolinha' }), el('small', {}, letra));
  }));
}

/**
 * Resumo DISCRETO do dia: uma linha + barra fina. O foco da tela
 * continua sendo o botão de play; isto é só a ponte para Refeições.
 */
function renderHoje() {
  const perfil = lerConfig().perfil;
  const kcalTreino = treinosDeHoje().reduce((s, r) => s + (r.kcal ?? 0), 0);
  const m = metasDoDia(perfil, kcalTreino);
  const comido = somar(refeicoesDoDia());

  if (!m) {
    preencher($('hoje'), el('a', { href: '#/ajustes', class: 'link-botao' }, 'Configurar metas de calorias →'));
    return;
  }
  const barra = el('div', { class: 'hoje-preenchido' });
  barra.style.width = `${Math.min(comido.kcal / m.metaKcal, 1) * 100}%`;

  preencher($('hoje'),
    el('a', { href: '#/refeicoes', class: 'hoje-linha' },
      el('span', {}, '🍽️ ', el('strong', {}, comido.kcal.toLocaleString('pt-BR')), ` / ${m.metaKcal.toLocaleString('pt-BR')} kcal`),
      el('span', { class: 'card-meta' }, `${comido.proteina}/${m.proteinaG} g prot. ›`),
    ),
    el('div', { class: 'hoje-barra' }, barra),
  );
}

$('btn-iniciar').addEventListener('click', () => iniciarTreino(TREINOS.minimo));

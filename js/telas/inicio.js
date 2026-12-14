// ============================================================
// telas/inicio.js — o painel de chegada.
// Continua com UMA decisão em destaque: o treino mínimo.
// ============================================================

import { obterTreino, minutosDoTreino } from '../workouts.js';
import { mensagemDeAgora, treinoDoBotao, energiaDeHoje, missaoAtual } from '../resumo.js';
import { melhorTitulo } from '../gamificacao.js';
import { intensidadeDeUso, mapaMuscular } from '../mapa.js';
import { semanasSeguidas } from '../conquistas.js';
import { cartaoSugestao } from './sugestao.js';
import { treinosDaSemana, todosOsTreinos, treinosDeHoje, metaSemanal, lerConfig, refeicoesDoDia, salvarConfig, salvarPerfilTreino, chaveDia } from '../store.js';
import { somar } from '../refeicoes.js';
import { metasDeHoje } from '../resumo.js';
import { iniciarTreino } from '../player.js';
import { $, el, preencher, NIVEIS, mostrarToast } from '../ui.js';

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
  const seguidas = semanasSeguidas(todosOsTreinos(), meta);
  const { missao, cumprida } = missaoAtual();
  $('missao').textContent = cumprida ? `🎯 Missão da semana cumprida ✓ — ${missao.texto}` : `🎯 Missão da semana (opcional): ${missao.texto}`;
  $('missao').classList.toggle('cumprida', cumprida);
  $('sequencia').textContent = seguidas >= 1 ? `🔥 ${seguidas} semana${seguidas > 1 ? 's' : ''} seguida${seguidas > 1 ? 's' : ''} na meta` : '';

  $('saudacao').textContent = saudacao();
  renderEnergia();
  renderCoach();

  const ultimo = todosOsTreinos().at(-1);
  $('ultimo-treino').textContent = ultimo
    ? `Último treino: ${ultimo.nome ?? NIVEIS[ultimo.nivel] ?? ultimo.nivel}, ${new Date(ultimo.data).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' })}`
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
  const m = metasDeHoje();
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

function saudacao() {
  const hora = new Date().getHours();
  const titulo = melhorTitulo(lerConfig().titulos);
  const oi = hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite';
  return titulo ? `${oi}, ${titulo.nome} 🎖` : `${oi}.`;
}

// ---------------- Energia -> botão principal ----------------

const ENERGIAS = [['baixa', '🔋 Baixa'], ['normal', '🙂 Normal'], ['alta', '⚡ Alta']];

function renderEnergia() {
  const atual = energiaDeHoje();
  preencher($('energia'), ENERGIAS.map(([nivel, rotulo]) => el('button', {
    class: 'pilula', 'aria-pressed': String(atual === nivel),
    onclick: () => { salvarConfig({ energia: { dia: chaveDia(), nivel } }); renderEnergia(); },
  }, rotulo)));

  // O toque age na hora: o botão principal muda de treino.
  const treino = treinoDoBotao(atual);
  const min = minutosDoTreino(treino);
  $('btn-iniciar').textContent = treino.id === 'minimo' ? `▶ Só ${min} minutos` : `▶ ${treino.nome} · ${min} min`;
}

$('btn-iniciar').addEventListener('click', () => {
  const energia = energiaDeHoje();
  iniciarTreino(treinoDoBotao(energia), { energia });
});

// ---------------- Coach: um cartão, uma mensagem ----------------

function renderCoach() {
  const m = mensagemDeAgora();
  if (!m) { preencher($('coach')); return; }

  const corpo = [];
  if (m.texto) corpo.push(el('p', {}, m.texto));
  if (m.linhas) corpo.push(el('ul', { class: 'coach-linhas' }, m.linhas.map((l) => el('li', {}, l))));
  if (m.id === 'resumo' && m.exercicios.length) {
    corpo.push(el('div', { class: 'coach-mapa' }, mapaMuscular(intensidadeDeUso(m.exercicios), { titulo: 'Músculos trabalhados na semana' })));
  }
  if (m.carga) corpo.push(cartaoSugestao(renderInicio));
  if (m.acao?.href) corpo.push(el('a', { class: 'link-botao', href: m.acao.href }, m.acao.rotulo));
  if (m.acao?.treinoId) {
    corpo.push(el('button', {
      class: 'btn-secundario',
      onclick: () => iniciarTreino(obterTreino(m.acao.treinoId, lerConfig().treino), { energia: energiaDeHoje() }),
    }, m.acao.rotulo));
  }
  if (m.acao?.nivel) {
    corpo.push(el('button', {
      class: 'btn-secundario',
      onclick: () => {
        salvarPerfilTreino({ nivel: m.acao.nivel });
        salvarConfig({ [m.campoDispensa]: m.dispensavel });
        mostrarToast('Nível Iniciante ✓ — dá para voltar em Ajustes › Seu treino');
        renderInicio();
      },
    }, m.acao.rotulo));
  }
  if (m.dispensavel) {
    corpo.push(el('button', {
      class: 'link-botao',
      onclick: () => { salvarConfig({ [m.campoDispensa ?? 'resumoDispensado']: m.dispensavel }); renderCoach(); },
    }, 'Dispensar'));
  }

  preencher($('coach'), el('div', { class: `card coach-cartao coach-${m.id}` },
    el('strong', { class: 'coach-titulo' }, `${m.emoji} ${m.titulo}`),
    ...corpo,
  ));
}

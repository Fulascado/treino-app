// ============================================================
// telas/historico.js — o que você já fez.
// ============================================================

import { todosOsTreinos, treinosDaSemana, todosOsPesos, salvarPeso, lerConfig, salvarConfig, chaveDia, mediaAgua } from '../store.js';
import { calibracaoAtual, retrospectivaDoMes } from '../resumo.js';
import { noitesTrocadas, proximoTitulo, melhorTitulo, SECRETAS } from '../gamificacao.js';
import { semanasSeguidas, progressoDeCarga } from '../conquistas.js';
import { formatarKcal } from '../metabolismo.js';
import { $, el, preencher, mostrarToast, NIVEIS, SENSACOES } from '../ui.js';

export function renderHistorico() {
  const todos = todosOsTreinos();
  const minutos = Math.round(todos.reduce((s, r) => s + (r.duracaoSeg ?? 0), 0) / 60);
  const kcal = todos.reduce((s, r) => s + (r.kcal ?? 0), 0);

  if (todos.length === 0) {
    preencher($('historico-conteudo'),
      cartaoPeso(),
      notaAgua(),
      el('div', { class: 'card vazio' }, 'Nenhum treino registrado ainda.', el('br'), 'O primeiro é o mais difícil — e o mais importante.'));
    return;
  }

  preencher($('historico-conteudo'),
    cartaoPeso(),
    el('div', { class: 'stats' },
      estatistica(treinosDaSemana().length, 'nesta semana'),
      estatistica(minutos, 'minutos'),
      estatistica(kcal.toLocaleString('pt-BR'), 'kcal gastas'),
    ),
    notaEvolucao(todos),
    notaConquistas(todos),
    notaAgua(),
    cartaoRetro(),
    el('h3', {}, 'Treinos'),
    ...[...todos].reverse().map((r) =>
      el('div', { class: 'card linha-historico' },
        el('div', {},
          el('strong', {}, r.nome ?? NIVEIS[r.nivel] ?? r.nivel),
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

// ---------------- Peso e calibração ----------------

function cartaoPeso() {
  const pesos = todosOsPesos();
  const hoje = pesos.find((p) => p.dia === chaveDia());
  const ultimo = pesos.at(-1);
  const campo = el('input', {
    class: 'campo', type: 'number', inputmode: 'decimal', step: 0.1, min: 30, max: 250,
    placeholder: 'kg', value: hoje?.kg ?? ultimo?.kg ?? lerConfig().perfil?.pesoKg ?? '',
  });

  return el('div', { class: 'card cartao-peso' },
    el('h3', {}, '⚖️ Peso'),
    el('p', { class: 'card-meta' }, 'De manhã, em jejum, depois do banheiro. Pode pular dias: o que vale é a tendência.'),
    el('div', { class: 'linha-livre linha-peso-registro' },
      campo,
      el('button', {
        class: 'btn-secundario btn-adicionar pronto',
        onclick: () => {
          const kg = Number(campo.value);
          if (!kg || kg < 30 || kg > 250) { campo.focus(); return; }
          salvarPeso(Math.round(kg * 10) / 10);
          mostrarToast('Peso registrado ✓');
          renderHistorico();
        },
      }, hoje ? 'Atualizar hoje' : 'Registrar hoje'),
    ),
    resumoPesos(pesos),
    blocoCalibracao(),
  );
}

/** Média dos últimos 7 registros x os 7 anteriores: esconde o "sobe e desce" da água. */
function resumoPesos(pesos) {
  if (pesos.length < 2) return el('p', { class: 'card-meta' }, pesos.length ? `Primeiro registro: ${pesos[0].kg} kg` : 'Nenhum registro ainda.');
  const media = (lista) => lista.reduce((s, p) => s + p.kg, 0) / lista.length;
  const recentes = pesos.slice(-7);
  const anteriores = pesos.slice(-14, -7);
  const texto = anteriores.length
    ? `Média recente ${media(recentes).toFixed(1)} kg (${(media(recentes) - media(anteriores) >= 0 ? '+' : '')}${(media(recentes) - media(anteriores)).toFixed(1)} kg vs. as 7 pesagens anteriores)`
    : `Média recente ${media(recentes).toFixed(1)} kg`;
  return el('p', { class: 'card-meta' }, texto, el('br'), `Últimos: ${recentes.map((p) => p.kg).join(' · ')}`);
}

function blocoCalibracao() {
  const c = calibracaoAtual();
  const config = lerConfig();

  if (!c.pronto) {
    const p = c.progresso;
    return el('div', { class: 'calibracao' },
      el('strong', {}, '🎯 Medindo o seu gasto real'),
      el('p', { class: 'card-meta' },
        `Faltam dados das últimas 4 semanas: refeições em ${p.diasComida}/${p.minDiasComida} dias · ` +
        `${p.pesagens}/${p.minPesagens} pesagens · ${p.intervalo}/${p.minIntervalo} dias entre a 1ª e a última.`),
      config.calibracao ? botaoVoltarFormula() : null,
    );
  }

  return el('div', { class: 'calibracao pronta' },
    el('strong', {}, '🎯 Seu gasto real (últimas 4 semanas)'),
    el('p', {}, `Comeu em média ${formatarKcal(c.mediaComida)}/dia e o peso variou ${c.kgPorSemana > 0 ? '+' : ''}${c.kgPorSemana} kg/semana.`),
    el('p', {}, el('strong', {}, `Gasto estimado: ${formatarKcal(c.gastoTotal)}/dia`), ` (rotina sem treino: ${formatarKcal(c.gastoRotina)})`),
    el('p', { class: 'card-meta' }, 'Margem de erro típica: ~±300 kcal. Fica mais preciso quanto mais dias você registra.'),
    el('div', { class: 'opcoes-seg' },
      el('button', {
        class: 'opcao', 'aria-pressed': 'true',
        onclick: () => {
          salvarConfig({ calibracao: { gastoRotina: c.gastoRotina, gastoTotal: c.gastoTotal, dia: chaveDia() } });
          mostrarToast('Metas agora usam o seu gasto real ✓');
          renderHistorico();
        },
      }, config.calibracao ? 'Atualizar calibração' : 'Usar nas metas'),
      config.calibracao ? botaoVoltarFormula() : null,
    ),
  );
}

function botaoVoltarFormula() {
  return el('button', {
    class: 'opcao',
    onclick: () => { salvarConfig({ calibracao: null }); mostrarToast('Metas voltaram para a fórmula'); renderHistorico(); },
  }, 'Voltar à fórmula');
}

/** Prova de evolução: sequência de semanas e carga que subiu. */
function notaEvolucao(todos) {
  const { metaSemanal } = lerConfig();
  const seguidas = semanasSeguidas(todos, metaSemanal);
  const carga = progressoDeCarga(todos, new Date(), 30);
  const linhas = [
    seguidas >= 1 ? `🔥 ${seguidas} semana(s) seguida(s) batendo a meta de ${metaSemanal}` : null,
    carga ? `💪 Sua carga subiu de ${carga.de} kg para ${carga.para} kg neste mês` : null,
  ].filter(Boolean);
  return linhas.length ? el('div', { class: 'card evolucao' }, linhas.map((l) => el('p', {}, l))) : null;
}

/** Média de água dos últimos 7 dias anotados. Some se nada foi anotado. */
function notaAgua() {
  const m = mediaAgua(7);
  if (!m) return null;
  const litros = (m.ml / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  return el('p', { class: 'card-meta nota-agua' }, `💧 Água: média de ${litros} L/dia (${m.dias} dia(s) anotado(s) nos últimos 7)`);
}

/** Diário do hábito, títulos e falas secretas — uma linha cada. */
function notaConquistas(todos) {
  const config = lerConfig();
  const linhas = [];
  const habito = config.habito?.trim();
  if (habito) linhas.push(`🌙 ${noitesTrocadas(todos)} noite(s) trocando o ${habito} pelo treino`);
  const ganho = melhorTitulo(config.titulos);
  const prox = proximoTitulo(todos, config.titulos);
  if (ganho) linhas.push(`🎖 Título: ${ganho.nome} (desde ${new Date(`${config.titulos[ganho.id]}T12:00`).toLocaleDateString('pt-BR')})`);
  if (prox) linhas.push(`🎖 Rumo a ${prox.titulo.nome}: ${Math.min(prox.seq, prox.titulo.seguidos)}/${prox.titulo.seguidos} treinos completos seguidos`);
  const ouvidas = config.secreta?.ouvidas?.length ?? 0;
  linhas.push(`🔓 Falas secretas: ${ouvidas}/${SECRETAS.length}`);
  return el('ul', { class: 'card conquistas-historico' }, linhas.map((l) => el('li', {}, l)));
}

/** Retrospectiva do mês passado (sempre à mão aqui; no Início só nos dias 1–5). */
function cartaoRetro() {
  const r = retrospectivaDoMes(new Date());
  if (!r) return null;
  return el('details', { class: 'card retro' },
    el('summary', { class: 'link-botao' }, `📆 ${r.titulo}`),
    el('ul', { class: 'coach-linhas' }, r.linhas.map((l) => el('li', {}, l))),
  );
}

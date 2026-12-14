// ============================================================
// resumo.js — junta DADOS (store) e CÁLCULOS (metabolismo,
// calibração) num lugar só, para todas as telas mostrarem
// exatamente os mesmos números.
// ============================================================

import { metasDoDia } from './metabolismo.js';
import { estimarGasto, JANELA_DIAS } from './calibracao.js';
import { lerConfig, treinosDeHoje, todosOsPesos, totaisPorDia, treinoPorDia, chaveDia,
         todosOsTreinos, treinosDaSemana, metaSemanal, refeicoesDoDia } from './store.js';
import { mensagemDoCoach, gruposRecentes, treinoPorRecuperacao, treinoPelaEnergia, GRUPOS,
         semanaDoResumo, resumoSemanal, chaveSemana, sugestaoMaisLeve, inicioDaSemana } from './coach.js';
import { treinosAtuais, obterTreino } from './workouts.js';
import { sugestaoDeCarga } from './progressao.js';
import { progressoDeCarga } from './conquistas.js';
import { missaoDaSemana, retrospectiva } from './gamificacao.js';
import { todasAsAguas, diasComRefeicao } from './store.js';

/** Metas de hoje, já considerando o treino feito e a calibração aceita. */
export function metasDeHoje() {
  const config = lerConfig();
  const kcalTreino = treinosDeHoje().reduce((s, r) => s + (r.kcal ?? 0), 0);
  return metasDoDia(config.perfil, kcalTreino, config.calibracao);
}

/** Estimativa do gasto real com os dados das últimas 4 semanas. */
export function calibracaoAtual() {
  return estimarGasto({
    pesos: todosOsPesos(),
    kcalPorDia: totaisPorDia(JANELA_DIAS),
    treinoLiquidoPorDia: treinoPorDia(),
    hoje: chaveDia(),
  });
}

// ============================================================
// v0.11 — contexto do COACH: junta tudo o que ele precisa saber.
// ============================================================


/** Registros antigos (antes da v0.11) não guardavam os exercícios: usa o treino de origem. */
function comExercicios(r, perfilTreino) {
  if (r.exercicios?.length) return r;
  const t = r.modeloId && obterTreino(r.modeloId.replace(/-v1$/, ''), perfilTreino);
  return { ...r, exercicios: t ? t.circuito.exercicios.map((e) => e.id) : [] };
}

/** Energia escolhida hoje nas pílulas (ou 'normal'). */
export function energiaDeHoje() {
  const e = lerConfig().energia;
  return e?.dia === chaveDia() ? e.nivel : 'normal';
}

/** Treinos disponíveis, já adaptados ao perfil (para o coach comparar). */
function treinosAdaptados(perfilTreino) {
  return treinosAtuais().map((t) => obterTreino(t.id, perfilTreino)).filter(Boolean);
}

/** Qual treino o botão principal oferece, conforme a energia e a recuperação. */
export function treinoDoBotao(energia = energiaDeHoje()) {
  const config = lerConfig();
  const pt = config.treino;
  const minimo = obterTreino('minimo', pt);
  let maior = obterTreino('normal', pt) ?? minimo;
  if (energia === 'alta') {
    // Com energia alta, o maior treino que a recuperação permite.
    const registros = todosOsTreinos().map((r) => comExercicios(r, pt));
    const rec = treinoPorRecuperacao(treinosAdaptados(pt).filter((t) => t.id !== 'minimo'), gruposRecentes(registros, new Date()));
    maior = rec?.treino ?? obterTreino('completo', pt) ?? maior;
  }
  return treinoPelaEnergia(energia, { minimo, maior });
}

/** Resumo da semana (para o cartão de domingo à noite / segunda de manhã). */
function montarResumo(agora, config) {
  const inicio = semanaDoResumo(agora);
  if (!inicio) return null;
  const fim = new Date(inicio); fim.setDate(fim.getDate() + 7);
  const pt = config.treino;
  const treinos = todosOsTreinos().filter((r) => { const d = new Date(r.data); return d >= inicio && d < fim; }).map((r) => comExercicios(r, pt));

  const diasComida = [];
  const porDiaTreino = treinoPorDia();
  for (let i = 0; i < 7; i++) {
    const d = new Date(inicio); d.setDate(d.getDate() + i);
    if (d > agora) break;
    const dia = chaveDia(d);
    const regs = refeicoesDoDia(dia);
    if (!regs.length) continue;
    const m = metasDoDia(config.perfil, porDiaTreino[dia] ?? 0, config.calibracao);
    diasComida.push({
      dia, kcal: regs.reduce((s, r) => s + r.kcal, 0), proteina: regs.reduce((s, r) => s + r.proteina, 0),
      metaKcal: m?.metaKcal, metaProteina: m?.proteinaG,
    });
  }
  const carga = sugestaoDeCarga(todosOsTreinos(), config);
  const r = resumoSemanal({ treinos, metaSemanal: config.metaSemanal, diasComida, sugestaoCarga: carga?.texto });
  const prog = progressoDeCarga(todosOsTreinos(), agora);
  if (prog) r.linhas[0] += ` · carga ${prog.de} → ${prog.para} kg no mês 💪`;
  const atual = agora.getDay() === 0;
  return { ...r, exercicios: treinos.flatMap((t) => t.exercicios ?? []), chave: chaveSemana(inicio), titulo: atual ? 'Sua semana' : 'A semana que passou' };
}

/** A mensagem do coach para o Início, agora. */
export function mensagemDeAgora(agora = new Date()) {
  const config = lerConfig();
  const pt = config.treino;
  const registros = todosOsTreinos().map((r) => comExercicios(r, pt));

  // Recuperação: só se houve treino nas últimas 48 h e existe um treino que poupa esses grupos.
  const recentes = gruposRecentes(registros, agora, 48);
  const rec = treinoPorRecuperacao(treinosAdaptados(pt), recentes);
  const recuperacao = rec && {
    ...rec,
    treino: { id: rec.treino.id, nome: rec.treino.nome },
    recentes: Object.entries(recentes).filter(([, n]) => n > 0).map(([g]) => GRUPOS[g]),
  };

  return mensagemDoCoach({
    agora,
    treinosHoje: treinosDeHoje(),
    horario: pt.horario,
    semana: { feitos: treinosDaSemana(agora).length, meta: metaSemanal() },
    resumo: montarResumo(agora, config),
    resumoDispensado: config.resumoDispensado,
    recuperacao,
    sugestaoCarga: sugestaoDeCarga(todosOsTreinos(), config),
    tomPerfil: config.modoVoz,
    backup: estadoBackup(config, agora),
    maisLeve: sugestaoMaisLeve(todosOsTreinos(), pt, agora),
    retro: agora.getDate() <= 5 ? retrospectivaDoMes(agora, config) : null,
    retroDispensado: config.retroDispensado,
    leveDispensado: config.leveDispensado,
  });
}

// ---------------- Gamificação (lado que lê o store) ----------------

/** O que você usa do app (missões de água/refeições só para quem usa). */
const usoDoApp = () => ({ agua: todasAsAguas().length > 0, refeicoes: diasComRefeicao().length > 0 });

/** Missão desta semana e se já foi cumprida. `semUltimo`: ignora o último treino. */
export function missaoAtual(agora = new Date(), { semUltimo = false } = {}) {
  const segunda = inicioDaSemana(agora);
  const missao = missaoDaSemana(segunda, usoDoApp());
  let treinos = treinosDaSemana(agora);
  if (semUltimo) {
    const ult = todosOsTreinos().at(-1);
    treinos = treinos.filter((t) => t !== ult && t.id !== ult?.id);
  }
  const daSemana = (dia) => new Date(`${dia}T12:00`) >= segunda;
  const cumprida = missao.cumprida({
    treinos,
    meta: metaSemanal(),
    diasAgua: todasAsAguas().filter((a) => daSemana(a.dia)).length,
    diasRefeicao: diasComRefeicao().filter(daSemana).length,
  });
  return { missao, cumprida };
}

export function retrospectivaDoMes(agora = new Date(), config = lerConfig()) {
  return retrospectiva(agora, {
    treinos: todosOsTreinos(),
    aguas: todasAsAguas(),
    diasRefeicao: diasComRefeicao(),
    meta: metaSemanal(),
    habito: config.habito?.trim() || null,
    usa: usoDoApp(),
  });
}

/** Lembrar do backup? 14+ dias desde o último, ou nenhum com 7+ registros. */
function estadoBackup(config, agora) {
  const registros = todosOsTreinos().length + refeicoesTotal();
  const dias = config.ultimoBackup ? Math.floor((agora - new Date(config.ultimoBackup)) / 86_400_000) : null;
  return { dias, registros, lembrar: dias == null ? registros >= 7 : dias >= 14 };
}

function refeicoesTotal() {
  return Object.keys(totaisPorDia(3650)).length; // dias com refeição registrada
}

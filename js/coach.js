// ============================================================
// coach.js — o "cérebro" do app: REGRAS sobre os seus dados.
//
// Sem IA, de propósito: regras dão sempre a mesma resposta, são
// explicáveis ("por que ele disse isso?") e testáveis
// (scripts/validar.mjs testa a fila de prioridade).
//
// Princípios:
//  - UMA mensagem por vez, escolhida por uma fila de prioridade rígida;
//  - nunca culpa: sempre o próximo passo possível;
//  - nunca antes do Play: o cartão fica abaixo do botão.
//
// Este arquivo é PURO: recebe os dados prontos (contexto) e devolve
// decisões. Não lê o store nem mexe na tela.
// ============================================================

import { EXERCICIOS } from './exercicios.js';

// ---------------- Grupos musculares ----------------

/** Grupos que contam para recuperação (aquecimento/cardio não cansam o músculo). */
export const GRUPOS = { pernas: 'Pernas', empurrar: 'Empurrar', puxar: 'Puxar', core: 'Abdômen' };

/** Quantos exercícios de cada grupo há numa lista (ids OU exercícios já hidratados). */
export function contarGrupos(exercicios) {
  const conta = { pernas: 0, empurrar: 0, puxar: 0, core: 0 };
  for (const e of exercicios) {
    const id = typeof e === 'string' ? e : e?.id;
    const cat = EXERCICIOS[id]?.categoria;
    if (cat in conta) conta[cat] += 1;
  }
  return conta;
}

/** Grupos trabalhados nas últimas N horas (pelos exercícios FEITOS, não pelo nome do treino). */
export function gruposRecentes(registros, agora, horas = 48) {
  const limite = agora.getTime() - horas * 3_600_000;
  const ids = registros.filter((r) => new Date(r.data).getTime() >= limite).flatMap((r) => r.exercicios ?? []);
  return contarGrupos(ids);
}

/**
 * Entre os treinos disponíveis, o que menos repete os grupos recentes.
 * treinos: [{ id, nome, circuito: { exercicios: [ids] } }] (já adaptados).
 * Devolve { treino, foco } ou null se todos forem iguais (corpo inteiro).
 */
export function treinoPorRecuperacao(treinos, recentes) {
  const total = Object.values(recentes).reduce((s, n) => s + n, 0);
  if (total === 0 || treinos.length < 2) return null;
  const pontuar = (t) => {
    const g = contarGrupos(t.circuito.exercicios);
    const qtd = Object.values(g).reduce((s, n) => s + n, 0) || 1;
    // Quanto do treino cai em grupos que trabalharam recentemente (0 a 1).
    return Object.entries(g).reduce((s, [grupo, n]) => s + (recentes[grupo] > 0 ? n : 0), 0) / qtd;
  };
  const ordenados = treinos.map((t) => ({ t, p: pontuar(t) })).sort((a, b) => a.p - b.p);
  if (ordenados.at(-1).p - ordenados[0].p < 0.25) return null; // diferença pequena: não vale sugerir
  const g = contarGrupos(ordenados[0].t.circuito.exercicios);
  const foco = Object.entries(g).filter(([grupo, n]) => n > 0 && !recentes[grupo]).map(([grupo]) => GRUPOS[grupo]);
  return { treino: ordenados[0].t, foco };
}

// ---------------- Energia -> botão principal ----------------

/**
 * Pílulas 🔋/🙂/⚡ ao lado do Play. "normal" é o padrão (não tocar em nada).
 *  baixa  -> Mínimo com 1 volta (o menor treino possível: ~8 min)
 *  normal -> Mínimo (a barreira mais baixa continua sendo o padrão)
 *  alta   -> o treino maior que a recuperação permitir
 */
export function treinoPelaEnergia(energia, { minimo, maior }) {
  if (energia === 'baixa') {
    return { ...minimo, nome: `${minimo.nome} (leve)`, circuito: { ...minimo.circuito, voltas: 1 } };
  }
  if (energia === 'alta' && maior) return maior;
  return minimo;
}

// ---------------- Semana ----------------

/** Segunda-feira 00:00 da semana de uma data. */
export function inicioDaSemana(data) {
  const d = new Date(data);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

/** Chave da semana ("2026-12-14") — para lembrar que o resumo foi dispensado. */
export const chaveSemana = (data) => {
  const d = inicioDaSemana(data);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Domingo à noite: a semana atual. Segunda de manhã: a semana que passou. Senão: null. */
export function semanaDoResumo(agora) {
  const dia = agora.getDay();
  const h = agora.getHours();
  if (dia === 0 && h >= 18) return inicioDaSemana(agora);
  if (dia === 1 && h < 12) { const s = inicioDaSemana(agora); s.setDate(s.getDate() - 7); return s; }
  return null;
}

/**
 * Resumo da semana em 3 linhas: constância, alimentação, próximo passo.
 * diasComida: [{ dia, kcal, proteina, metaKcal, metaProteina }] da semana.
 */
export function resumoSemanal({ treinos, metaSemanal, diasComida, sugestaoCarga }) {
  const minutos = Math.round(treinos.reduce((s, r) => s + (r.duracaoSeg ?? 0), 0) / 60);
  const grupos = contarGrupos(treinos.flatMap((r) => r.exercicios ?? []));
  const esquecidos = Object.entries(grupos).filter(([, n]) => n === 0).map(([g]) => GRUPOS[g]);

  const naFaixa = diasComida.filter((d) => d.metaKcal && Math.abs(d.kcal - d.metaKcal) <= 150).length;
  const proteinaOk = diasComida.filter((d) => d.metaProteina && d.proteina >= d.metaProteina).length;

  let proximo;
  if (treinos.length >= metaSemanal) {
    proximo = sugestaoCarga ? `Semana fechada. ${sugestaoCarga}` : 'Semana fechada. Mantenha a base e tente uma volta a mais em um dos treinos.';
  } else if (treinos.length > 0) {
    proximo = `Faltou ${metaSemanal - treinos.length}. Na próxima, comece pelo Mínimo logo na segunda.`;
  } else {
    proximo = 'Semana nova, conta zerada. Só 14 minutos na segunda já colocam você de volta.';
  }
  if (esquecidos.length && treinos.length) proximo += ` ${esquecidos.join(' e ')} ficou de fora: inclua um exercício.`;

  return {
    linhas: [
      `🏋️ ${treinos.length}/${metaSemanal} treinos · ${minutos} min`,
      diasComida.length
        ? `🍽️ ${naFaixa} de ${diasComida.length} dias na faixa de calorias · proteína batida em ${proteinaOk}`
        : '🍽️ Sem refeições registradas nesta semana',
      `➡️ ${proximo}`,
    ],
    grupos,
  };
}

// ---------------- A fila de prioridade ----------------

/**
 * Escolhe UMA mensagem para o cartão do Início.
 * Ordem (a primeira que se aplica vence):
 *   1. Treino de hoje feito ✓
 *   2. Resumo semanal (dom. noite / seg. manhã, se não dispensado)
 *   3. É a sua hora 🎯 (janela em volta do horário do perfil)
 *   4. Recuperação (grupos das últimas 48 h)
 *   5. Sugestão de carga (2× Fácil / 2× Pesado)
 *   6. Lembrete de backup (14+ dias, ou nenhum com 7+ registros)
 *   7. Progresso da semana
 *
 * ctx: { agora, treinosHoje, registrosTreino, horario, semana: { feitos, meta },
 *        resumo (ou null), resumoDispensado, recuperacao (ou null), sugestaoCarga (ou null),
 *        tomPerfil: 'sargento' | 'calmo' | 'mudo' }
 */
/**
 * O último treino pesou? Sinais: encerrou antes do fim, pediu +15 s três
 * vezes ou mais, ou marcou "pesado" nos dois últimos. Devolve o que sugerir
 * (o degrau mais leve que ainda não foi tentado) ou null.
 */
export function sugestaoMaisLeve(registros, perfilTreino, agora = new Date()) {
  const ult = registros.at(-1);
  if (!ult || agora - new Date(ult.data) > 7 * 864e5) return null;
  const pen = registros.at(-2);
  const motivo =
    ult.completo === false ? 'você encerrou antes do fim'
    : (ult.extras ?? 0) >= 3 ? `você pediu fôlego ${ult.extras} vezes`
    : ult.sensacao === 'pesado' && pen?.sensacao === 'pesado' ? 'os dois últimos foram pesados'
    : null;
  if (!motivo) return null;
  const tipo = perfilTreino?.nivel !== 'iniciante' ? 'nivel' : ult.modeloId !== 'minimo' ? 'treino' : 'energia';
  return { motivo, tipo, chave: ult.id ?? ult.data };
}

export function mensagemDoCoach(ctx) {
  const sarg = ctx.tomPerfil === 'sargento';

  // 1. Treino feito: encerra a cobrança do dia.
  if (ctx.treinosHoje.length) {
    return {
      id: 'feito', emoji: '✓', titulo: 'Treino de hoje feito',
      texto: sarg ? 'Missão cumprida, soldado. O resto da noite é seu.' : 'O resto do dia é descanso de verdade. Sem culpa.',
    };
  }

  // 2. Resumo semanal.
  if (ctx.resumo && ctx.resumoDispensado !== ctx.resumo.chave) {
    return { id: 'resumo', emoji: '📊', titulo: ctx.resumo.titulo, linhas: ctx.resumo.linhas, exercicios: ctx.resumo.exercicios ?? [], dispensavel: ctx.resumo.chave };
  }

  // 2a. Retrospectiva do mês anterior (dias 1–5, dispensável).
  if (ctx.retro && ctx.retroDispensado !== ctx.retro.chave) {
    return { id: 'retro', emoji: '📆', titulo: ctx.retro.titulo, linhas: ctx.retro.linhas, dispensavel: ctx.retro.chave, campoDispensa: 'retroDispensado' };
  }

  // 2b. O último pesou: sugere um degrau mais leve (sem culpa, uma vez por treino).
  const leve = ctx.maisLeve;
  if (leve && ctx.leveDispensado !== leve.chave) {
    const abre = sarg ? `No último, ${leve.motivo}. Soldado esperto ajusta a missão.` : `No último, ${leve.motivo}. Tudo bem: o corpo está se acostumando.`;
    const porTipo = {
      nivel: { texto: `${abre} Nível Iniciante até o fôlego chegar: exercícios mais fáceis, mesmo tempo.`, acao: { rotulo: 'Mudar para Iniciante', nivel: 'iniciante' } },
      treino: { texto: `${abre} Hoje vai de Mínimo: terminar inteiro vale mais que parar no meio.`, acao: { rotulo: '▶ Mínimo', treinoId: 'minimo' } },
      energia: { texto: `${abre} Antes do play, marque 🔋 Baixa: uma volta só. Terminar é o que conta.` },
    };
    return { id: 'leve', emoji: '🪶', titulo: 'Mais leve hoje?', ...porTipo[leve.tipo], dispensavel: leve.chave, campoDispensa: 'leveDispensado' };
  }

  // 3. Hora de treinar (30 min antes até 3 h depois do horário do perfil).
  if (ctx.horario) {
    const [h, m] = ctx.horario.split(':').map(Number);
    const alvo = new Date(ctx.agora); alvo.setHours(h, m, 0, 0);
    const diff = (ctx.agora - alvo) / 60000;
    if (diff >= -30 && diff <= 180) {
      const faltam = ctx.semana.meta - ctx.semana.feitos;
      return {
        id: 'hora', emoji: '🎯', titulo: 'É a sua hora',
        texto: faltam > 0
          ? (sarg ? `Faltam ${faltam} treino(s) na semana. Cinco minutos e já conta. Bora!` : `Faltam ${faltam} na semana. Combinado: 5 minutos e já conta.`)
          : (sarg ? 'Meta batida, mas soldado não para. Um Mínimo mantém o ritmo.' : 'Meta da semana batida. Hoje é bônus — ou descanso, sem culpa.'),
      };
    }
  }

  // 4. Recuperação: sugere o treino que menos repete os grupos recentes.
  if (ctx.recuperacao) {
    return {
      id: 'recuperacao', emoji: '🔄', titulo: 'Recuperação',
      texto: `Últimas 48 h: ${ctx.recuperacao.recentes.join(', ')}. Hoje, "${ctx.recuperacao.treino.nome}" foca em ${ctx.recuperacao.foco.join(' e ') || 'outros grupos'}.`,
      acao: { rotulo: `▶ ${ctx.recuperacao.treino.nome}`, treinoId: ctx.recuperacao.treino.id },
    };
  }

  // 5. Sugestão de carga.
  if (ctx.sugestaoCarga) {
    return { id: 'carga', emoji: ctx.sugestaoCarga.tipo === 'subir' ? '💪' : '🪶', titulo: 'Carga', texto: ctx.sugestaoCarga.texto, carga: true };
  }

  // 6. Backup: os dados só existem neste celular.
  if (ctx.backup?.lembrar) {
    return {
      id: 'backup', emoji: '💾', titulo: 'Backup',
      texto: ctx.backup.dias == null
        ? `Você já tem ${ctx.backup.registros} registros e nenhum backup. Leva 5 segundos.`
        : `Faz ${ctx.backup.dias} dias desde o último backup. Seus dados só existem neste celular.`,
      acao: { rotulo: 'Ir para o backup', href: '#/ajustes' },
    };
  }

  // 7. Progresso da semana (sempre há algo útil e curto para dizer).
  const { feitos, meta } = ctx.semana;
  const diaSemana = (ctx.agora.getDay() + 6) % 7; // 0 = segunda
  const diasRestantes = 7 - diaSemana;
  if (feitos >= meta) return { id: 'semana', emoji: '🎉', titulo: 'Semana fechada', texto: `${feitos}/${meta}. Tudo o que vier agora é bônus.` };
  if (meta - feitos >= diasRestantes) {
    return { id: 'semana', emoji: '📅', titulo: 'Reta final', texto: `Faltam ${meta - feitos} treino(s) e ${diasRestantes} dia(s). Dá para fechar: hoje conta.` };
  }
  return { id: 'semana', emoji: '📅', titulo: 'Semana', texto: `${feitos}/${meta} até agora. Sem pressa — constância vence intensidade.` };
}

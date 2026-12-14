// ============================================================
// store.js — o ÚNICO arquivo que sabe ONDE os dados moram.
//
// Hoje: localStorage (texto JSON no próprio navegador).
// Amanhã: IndexedDB ou nuvem (Supabase). Quando trocar, só este
// arquivo muda — o resto do app chama as mesmas funções.
// ============================================================

import { ANILHAS_PADRAO } from './anilhas.js';

const CHAVE = 'treino-app:v1';

const CONFIG_PADRAO = {
  metaSemanal: 3,
  modoVoz: 'sargento',
  cargaHalterKg: 6,          // kg de ANILHAS por halter (sem a barrinha)
  pesoBarrinhaKg: null,      // desconhecido até você informar em Ajustes
  anilhas: { ...ANILHAS_PADRAO },
  perfil: {
    pesoKg: null, alturaCm: null, idade: null, sexo: null,
    rotina: 'sentado', objetivo: 'recomposicao',
  },
};

const ESTADO_INICIAL = {
  versao: 1,
  config: CONFIG_PADRAO,
  registrosTreino: [],
  registrosRefeicao: [],
  // Fase futura (financeiro): precos dos alimentos
};

function ler() {
  try {
    const bruto = localStorage.getItem(CHAVE);
    if (!bruto) return structuredClone(ESTADO_INICIAL);
    const salvo = JSON.parse(bruto);
    // Mescla com o padrão: campos novos ganham valor inicial
    // sem apagar o que você já tinha salvo.
    return {
      ...structuredClone(ESTADO_INICIAL),
      ...salvo,
      config: { ...structuredClone(CONFIG_PADRAO), ...salvo.config },
    };
  } catch (erro) {
    console.error('Dados corrompidos, usando estado inicial.', erro);
    return structuredClone(ESTADO_INICIAL);
  }
}

function gravar(estado) {
  localStorage.setItem(CHAVE, JSON.stringify(estado));
}

function novoId() {
  return crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Segunda-feira 00:00 da semana da data informada. */
function inicioDaSemana(data = new Date()) {
  const d = new Date(data);
  const diasDesdeSegunda = (d.getDay() + 6) % 7;
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - diasDesdeSegunda);
  return d;
}

// ---------------- Treinos ----------------

export function salvarRegistroTreino({ modeloId, nivel, duracaoSeg, completo, sensacao, cargaHalterKg, kcal }) {
  const estado = ler();
  const registro = {
    id: novoId(),
    data: new Date().toISOString(),
    modeloId, nivel, duracaoSeg, completo, sensacao, cargaHalterKg, kcal,
  };
  estado.registrosTreino.push(registro);
  gravar(estado);
  return registro;
}

export function todosOsTreinos() {
  return ler().registrosTreino;
}

export function treinosDeHoje() {
  const hoje = new Date().toDateString();
  return ler().registrosTreino.filter((r) => new Date(r.data).toDateString() === hoje);
}

export function treinosDaSemana(referencia = new Date()) {
  const inicio = inicioDaSemana(referencia);
  return ler().registrosTreino.filter((r) => new Date(r.data) >= inicio);
}

// ---------------- Refeições ----------------

/** "2026-12-13" no fuso do celular (não em UTC!). */
export function chaveDia(data = new Date()) {
  const d = new Date(data);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function salvarRegistroRefeicao(registro, dia = chaveDia()) {
  const estado = ler();
  const novo = { id: novoId(), data: new Date().toISOString(), dia, ...registro };
  estado.registrosRefeicao.push(novo);
  gravar(estado);
  return novo;
}

export function refeicoesDoDia(dia = chaveDia()) {
  return ler().registrosRefeicao.filter((r) => r.dia === dia);
}

export function removerRegistroRefeicao(id) {
  const estado = ler();
  estado.registrosRefeicao = estado.registrosRefeicao.filter((r) => r.id !== id);
  gravar(estado);
}

/** Totais por dia dos últimos N dias que tiveram registro. */
export function totaisPorDia(ultimosDias = 7) {
  const limite = new Date();
  limite.setDate(limite.getDate() - (ultimosDias - 1));
  const desde = chaveDia(limite);
  const porDia = {};
  for (const r of ler().registrosRefeicao) {
    if (r.dia < desde) continue;
    porDia[r.dia] ??= { kcal: 0, proteina: 0 };
    porDia[r.dia].kcal += r.kcal;
    porDia[r.dia].proteina += r.proteina;
  }
  return porDia;
}

// ---------------- Configuração ----------------

export function lerConfig() {
  return ler().config;
}

/** Atualiza campos do perfil, ex.: salvarPerfil({ pesoKg: 82 }) */
export function salvarPerfil(parcial) {
  const estado = ler();
  estado.config.perfil = { ...estado.config.perfil, ...parcial };
  gravar(estado);
  return estado.config.perfil;
}

export function metaSemanal() {
  return ler().config.metaSemanal;
}

/** Atualiza só os campos informados, ex.: salvarConfig({ modoVoz: 'calmo' }) */
export function salvarConfig(parcial) {
  const estado = ler();
  estado.config = { ...estado.config, ...parcial };
  gravar(estado);
  return estado.config;
}

// ---------------- Backup ----------------

export function exportarJSON() {
  return JSON.stringify(ler(), null, 2);
}

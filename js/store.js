// ============================================================
// store.js — o ÚNICO arquivo que sabe ONDE os dados moram.
//
// Hoje: localStorage (texto JSON no próprio navegador).
// Amanhã: IndexedDB ou nuvem (Supabase). Quando trocar, só este
// arquivo muda — o resto do app chama as mesmas funções.
// (É a mesma ideia de isolar o acesso a dados numa camada própria.)
// ============================================================

const CHAVE = 'treino-app:v1';

const ESTADO_INICIAL = {
  versao: 1,                 // permite migrar o formato no futuro
  config: { metaSemanal: 3, modoVoz: 'sargento' },
  registrosTreino: [],
  // Fases futuras (já previstas, ainda vazias):
  // presetsRefeicao: [], registrosRefeicao: [], ingredientes: []
};

function ler() {
  try {
    const bruto = localStorage.getItem(CHAVE);
    if (!bruto) return structuredClone(ESTADO_INICIAL);
    // Mescla com o estado inicial: campos novos ganham valor padrão.
    const salvo = JSON.parse(bruto);
    return { ...structuredClone(ESTADO_INICIAL), ...salvo, config: { ...ESTADO_INICIAL.config, ...salvo.config } };
  } catch (erro) {
    console.error('Dados corrompidos, usando estado inicial.', erro);
    return structuredClone(ESTADO_INICIAL);
  }
}

function gravar(estado) {
  localStorage.setItem(CHAVE, JSON.stringify(estado));
}

function novoId() {
  // randomUUID só existe em contexto seguro (HTTPS/localhost) — daí o plano B.
  return crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Segunda-feira 00:00 da semana da data informada. */
function inicioDaSemana(data = new Date()) {
  const d = new Date(data);
  const diasDesdeSegunda = (d.getDay() + 6) % 7; // getDay(): 0=domingo
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - diasDesdeSegunda);
  return d;
}

// ---------------- API pública ----------------

export function salvarRegistroTreino({ modeloId, nivel, duracaoSeg, completo, sensacao }) {
  const estado = ler();
  const registro = {
    id: novoId(),
    data: new Date().toISOString(),
    modeloId, nivel, duracaoSeg, completo, sensacao,
  };
  estado.registrosTreino.push(registro);
  gravar(estado);
  return registro;
}

export function treinosDaSemana(referencia = new Date()) {
  const inicio = inicioDaSemana(referencia);
  return ler().registrosTreino.filter((r) => new Date(r.data) >= inicio);
}

export function metaSemanal() {
  return ler().config.metaSemanal;
}

export function lerConfig() {
  return ler().config;
}

/** Atualiza só os campos informados, ex.: salvarConfig({ modoVoz: 'calmo' }) */
export function salvarConfig(parcial) {
  const estado = ler();
  estado.config = { ...estado.config, ...parcial };
  gravar(estado);
  return estado.config;
}

/** Backup manual — por enquanto, use pelo console do navegador. */
export function exportarJSON() {
  return JSON.stringify(ler(), null, 2);
}

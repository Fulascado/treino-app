// ============================================================
// gamificacao.js — incentivos com a cara do app (sem moedas, sem confete).
//
//   • Fala secreta     — de vez em quando, um treino COMPLETO libera uma
//                        fala rara do sargento. Não dá para forçar.
//   • Missão da semana — um desafio leve, opcional. Não cumpriu? Some.
//   • Diário do hábito — "N noites trocando o narguilé pelo treino".
//   • Títulos          — treinos completos SEGUIDOS (encerrar antes zera).
//   • Retrospectiva    — o mês anterior num cartão.
//
// Tudo PURO (recebe dados, devolve resultado): testado no validar.
// ============================================================

import { inicioDaSemana } from './coach.js';

const DIA_MS = 864e5;
const chaveDia = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};

// ---------------- Fala secreta ----------------

export const SECRETAS = [
  'Soldado, vou te contar um segredo: o sofá tem medo de você agora.',
  'Eu grito porque acredito em você. Não conta pra ninguém. AGORA SOME DA MINHA FRENTE!',
  'Hoje eu quase sorri. Quase.',
  'Relatório para o quartel: o recruta virou um problema para a preguiça.',
  'Sabe o que é mais pesado que esse halter? A desculpa que você não deu hoje.',
  'A fumaça foi embora. Quem ficou foi você. Mais forte.',
  'Se a sua versão de um mês atrás te visse agora, batia continência.',
  'Missão extra cumprida: você me deixou orgulhoso. Agora some daqui!',
  // Homenagem ao clima de capitão do BOPE (frases originais, não do filme).
  'Senhor sofá, o senhor está dispensado! O soldado aqui agora é outro!',
  'Faca na caveira? Aqui é halter na mão e narguilé no lixo, soldado!',
];
const CHANCE_SECRETA = 0.2;   // 1 em 5 treinos completos…
const GARANTIA_SECRETA = 8;   // …e no máximo 8 completos sem nenhuma

/**
 * Chamado a cada treino COMPLETO. estado = { ouvidas: [índices], desde: n }.
 * Devolve { estado (novo), indice (ou null) }.
 */
export function sortearSecreta(estado = {}, rng = Math.random) {
  const ouvidas = estado.ouvidas ?? [];
  const desde = (estado.desde ?? 0) + 1;
  const restantes = SECRETAS.map((_, i) => i).filter((i) => !ouvidas.includes(i));
  if (!restantes.length) return { estado: { ouvidas, desde: 0 }, indice: null };
  if (desde < GARANTIA_SECRETA && rng() >= CHANCE_SECRETA) return { estado: { ouvidas, desde }, indice: null };
  const indice = restantes[Math.floor(rng() * restantes.length) % restantes.length];
  return { estado: { ouvidas: [...ouvidas, indice], desde: 0 }, indice };
}

// ---------------- Missão da semana ----------------

/**
 * ctx: { treinos (da semana), meta, diasAgua, diasRefeicao }.
 * requer: só sorteia se você já usa aquela parte do app.
 */
export const MISSOES = [
  { id: 'inteiro', texto: 'Termine 1 treino inteiro, sem encerrar antes', cumprida: (c) => c.treinos.some((t) => t.completo) },
  { id: 'cedo', texto: 'Faça 1 treino antes das 20h', cumprida: (c) => c.treinos.some((t) => new Date(t.data).getHours() < 20) },
  { id: 'seguidos', texto: 'Treine em 2 dias seguidos', cumprida: (c) => diasSeguidos(c.treinos) },
  { id: 'semFolego', texto: 'Termine 1 treino sem pedir +15 s', cumprida: (c) => c.treinos.some((t) => t.completo && !t.extras) },
  { id: 'fimDeSemana', texto: 'Treine no sábado ou no domingo', cumprida: (c) => c.treinos.some((t) => [0, 6].includes(new Date(t.data).getDay())) },
  { id: 'meta', texto: 'Bata a meta da semana', cumprida: (c) => c.treinos.length >= c.meta },
  { id: 'agua', texto: 'Anote a água em 4 dias', requer: 'agua', cumprida: (c) => c.diasAgua >= 4 },
  { id: 'refeicoes', texto: 'Registre refeições em 5 dias', requer: 'refeicoes', cumprida: (c) => c.diasRefeicao >= 5 },
];

function diasSeguidos(treinos) {
  const dias = [...new Set(treinos.map((t) => chaveDia(t.data)))].sort();
  return dias.some((d, i) => i > 0 && (new Date(`${d}T12:00`) - new Date(`${dias[i - 1]}T12:00`)) <= DIA_MS * 1.1);
}

/** A missão é a mesma a semana inteira (sorteio fixo pela data da segunda). */
export function missaoDaSemana(segunda, usa = {}) {
  const lista = MISSOES.filter((m) => !m.requer || usa[m.requer]);
  const n = Math.floor(new Date(segunda).getTime() / (7 * DIA_MS));
  return lista[((n * 5) % lista.length + lista.length) % lista.length];
}

// ---------------- Diário do hábito ----------------

/** Noites (dias diferentes) com treino registrado. */
export const noitesTrocadas = (registros) => new Set(registros.map((r) => chaveDia(r.data))).size;

// ---------------- Títulos ----------------

export const TITULOS = [
  { id: 'constante', nome: 'Constante', seguidos: 10 },
  { id: 'inabalavel', nome: 'Inabalável', seguidos: 30 },
  { id: 'lendario', nome: 'Lendário', seguidos: 60 },
];

/** Treinos completos seguidos, do mais recente para trás. */
export function sequenciaCompletos(registros) {
  let n = 0;
  for (let i = registros.length - 1; i >= 0 && registros[i].completo; i--) n++;
  return n;
}

/** Títulos novos que a sequência atual libera (os já ganhos ficam para sempre). */
export function titulosNovos(registros, jaTem = {}) {
  const seq = sequenciaCompletos(registros);
  return TITULOS.filter((t) => seq >= t.seguidos && !jaTem[t.id]);
}

/** O maior título já conquistado (para a saudação). */
export function melhorTitulo(jaTem = {}) {
  return [...TITULOS].reverse().find((t) => jaTem[t.id]) ?? null;
}

/** Próximo título e quanto falta: { titulo, seq }. */
export function proximoTitulo(registros, jaTem = {}) {
  const titulo = TITULOS.find((t) => !jaTem[t.id]);
  return titulo ? { titulo, seq: sequenciaCompletos(registros) } : null;
}

// ---------------- Retrospectiva do mês ----------------

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

/**
 * O mês ANTERIOR a `agora`. dados: { treinos, aguas [{dia, ml}], diasRefeicao [dia],
 * meta, habito, usa }. Devolve { chave, titulo, linhas } ou null (mês sem treino).
 */
export function retrospectiva(agora, dados) {
  const ini = new Date(agora.getFullYear(), agora.getMonth() - 1, 1);
  const fim = new Date(agora.getFullYear(), agora.getMonth(), 1);
  const noMes = (d) => { const x = new Date(d); return x >= ini && x < fim; };
  const diaNoMes = (dia) => noMes(`${dia}T12:00`);
  const treinos = dados.treinos.filter((t) => noMes(t.data));
  if (!treinos.length) return null;

  const seg = treinos.reduce((s, t) => s + (t.duracaoSeg ?? 0), 0);
  const horas = Math.floor(seg / 3600);
  const min = Math.round((seg % 3600) / 60);
  const linhas = [`🏋️ ${treinos.length} treino(s) · ${horas ? `${horas} h ` : ''}${min} min`];

  const completos = treinos.filter((t) => t.completo).length;
  linhas.push(`✅ ${completos} de ${treinos.length} completos`);

  if (dados.habito) linhas.push(`🌙 ${noitesTrocadas(treinos)} noite(s) trocando o ${dados.habito} pelo treino`);

  const cargas = treinos.map((t) => t.cargaHalterKg).filter((k) => k > 0);
  if (cargas.length && Math.max(...cargas) > Math.min(...cargas)) linhas.push(`💪 Carga ${cargas[0]} → ${cargas.at(-1)} kg`);

  const aguas = (dados.aguas ?? []).filter((a) => diaNoMes(a.dia));
  if (aguas.length) {
    const media = aguas.reduce((s, a) => s + a.ml, 0) / aguas.length / 1000;
    linhas.push(`💧 Água: ${media.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} L/dia (${aguas.length} dias anotados)`);
  }
  const diasRef = (dados.diasRefeicao ?? []).filter(diaNoMes).length;
  if (diasRef) linhas.push(`🍽️ Refeições registradas em ${diasRef} dia(s)`);

  // Missões: semanas que COMEÇARAM no mês.
  let semanas = 0, cumpridas = 0;
  for (let s = inicioDaSemana(ini); s < fim; s = new Date(s.getTime() + 7 * DIA_MS)) {
    if (s < ini) continue;
    const fimSemana = new Date(s.getTime() + 7 * DIA_MS);
    const daSemana = (d) => { const x = new Date(d); return x >= s && x < fimSemana; };
    const missao = missaoDaSemana(s, dados.usa);
    const ctx = {
      treinos: dados.treinos.filter((t) => daSemana(t.data)),
      meta: dados.meta,
      diasAgua: (dados.aguas ?? []).filter((a) => daSemana(`${a.dia}T12:00`)).length,
      diasRefeicao: (dados.diasRefeicao ?? []).filter((d) => daSemana(`${d}T12:00`)).length,
    };
    semanas++;
    if (missao.cumprida(ctx)) cumpridas++;
  }
  if (semanas) linhas.push(`🎯 Missões da semana: ${cumpridas} de ${semanas}`);

  return {
    chave: `${ini.getFullYear()}-${String(ini.getMonth() + 1).padStart(2, '0')}`,
    titulo: `Retrospectiva de ${MESES[ini.getMonth()]}`,
    linhas,
  };
}

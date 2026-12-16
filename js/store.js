// ============================================================
// store.js — o ÚNICO arquivo que sabe ONDE os dados moram.
//
// Hoje: localStorage (texto JSON no próprio navegador).
// Amanhã: IndexedDB ou nuvem (Supabase). Quando trocar, só este
// arquivo muda — o resto do app chama as mesmas funções.
//
// v0.7 (revisão do Neon):
//  - cache em memória: 1 JSON.parse por sessão, não 1 por chamada
//  - merge PROFUNDO da config: campos novos em perfil/anilhas não somem
//  - gravar() à prova de falha (armazenamento cheio, aba anônima)
//  - importar backup com validação antes de substituir qualquer coisa
// ============================================================

import { ANILHAS_PADRAO } from './anilhas.js';

const CHAVE = 'treino-app:v1';

const CONFIG_PADRAO = {
  metaSemanal: 3,
  modoVoz: 'sargento',
  cargaHalterKg: 6,          // kg de ANILHAS por halter (sem a barrinha)
  pesoBarrinhaKg: null,
  anilhas: { ...ANILHAS_PADRAO },
  perfil: {
    pesoKg: null, alturaCm: null, idade: null, sexo: null,
    rotina: 'sentado', objetivo: 'recomposicao',
  },
  sugestaoDispensadaEm: null, // id do treino em que você disse "manter carga"
  pesosPadrao: {},            // { almoco: { frango: 150, arroz: 120 } } — seus pesos reais
  calibracao: null,           // { gastoRotina, gastoTotal, dia } — gasto medido pelos seus dados
  bipes: true,                // bipes de contagem no treino
  vibrar: true,               // vibração no 3-2-1 e no início da série
  ultimoBackup: null,         // data ISO do último "Baixar backup"
  tema: 'roxo',               // cor do app (js/tema.js)
  habito: 'narguilé',         // o hábito que o treino substitui (vazio = não mostra o diário)
  secreta: { ouvidas: [], desde: 0 }, // falas secretas já liberadas
  titulos: {},                // { constante: '2026-12-20', ... } — ficam para sempre
  retroDispensado: null,      // 'AAAA-MM' da retrospectiva fechada
  leveDispensado: null,       // coach "mais leve": treino (id) já dispensado
  energia: null,              // { dia, nivel: 'baixa' | 'normal' | 'alta' } — check-in de hoje
  resumoDispensado: null,     // chave da semana cujo resumo você fechou
  treino: {                   // perfil de TREINO: define o que o app sugere e adapta
    equipamentos: ['halteres', 'barra', 'corda', 'cadeira'],
    nivel: 'intermediario',   // 'iniciante' troca exercícios pela versão mais fácil
    evitarImpacto: false,     // tira saltos e corda
    horario: '19:30',         // hora habitual do treino (lembrete e mensagens)
    respiroAquecimento: 10,   // s entre os exercícios do aquecimento (0 = grudados, como antes)
    embaralhar: false,        // sorteia a ordem do circuito a cada play
  },
  musica: {                   // Spotify (v0.13). O acesso (token) NÃO fica aqui: fica fora do backup.
    ativo: false,
    clientId: '',             // do SEU app no painel do Spotify (identificador, não é senha)
    aquecimento: null,        // { uri, nome } playlist
    treino: null,             // { uri, nome } playlist
    explosao: null,           // { uri, nome } faixa da reta final
    vitoria: null,            // { uri, nome } faixa da tela de recompensa
    descanso: 'pausar',       // 'pausar' | 'seguir'
    subirVolume: false,       // só funciona se o aparelho aceitar (testar em Ajustes)
  },
};

const ESTADO_INICIAL = {
  versao: 1,
  config: CONFIG_PADRAO,
  registrosTreino: [],
  registrosRefeicao: [],
  registrosPeso: [],          // [{ dia, kg }] — no máximo 1 por dia
  registrosAgua: [],          // [{ dia, ml }] — total de água do dia (só anotação)
  refeicoesProntas: null,     // null = usar as de fábrica (refeicoes.js); depois de editar, a lista completa
  alimentosPersonalizados: [], // [{ id, nome, porcao, porcaoG, kcal, proteina }] — por 100 g, cadastrados pelo rótulo
  treinosSalvos: null,        // null = usar os de fábrica (workouts.js); depois de editar, a lista completa
};

let cache = null; // o estado já lido fica aqui até a próxima gravação

/** Completa um estado salvo com os padrões, inclusive nos objetos internos. */
function normalizar(salvo = {}) {
  const config = salvo.config ?? {};
  return {
    ...structuredClone(ESTADO_INICIAL),
    ...salvo,
    config: {
      ...structuredClone(CONFIG_PADRAO),
      ...config,
      perfil: { ...CONFIG_PADRAO.perfil, ...config.perfil },
      anilhas: { ...ANILHAS_PADRAO, ...config.anilhas },
      pesosPadrao: { ...config.pesosPadrao },
      treino: { ...CONFIG_PADRAO.treino, ...config.treino },
      musica: { ...CONFIG_PADRAO.musica, ...config.musica },
    },
    registrosTreino: Array.isArray(salvo.registrosTreino) ? salvo.registrosTreino : [],
    registrosRefeicao: Array.isArray(salvo.registrosRefeicao) ? salvo.registrosRefeicao : [],
    registrosPeso: Array.isArray(salvo.registrosPeso) ? salvo.registrosPeso : [],
    registrosAgua: Array.isArray(salvo.registrosAgua) ? salvo.registrosAgua : [],
    refeicoesProntas: Array.isArray(salvo.refeicoesProntas) ? salvo.refeicoesProntas : null,
    alimentosPersonalizados: Array.isArray(salvo.alimentosPersonalizados) ? salvo.alimentosPersonalizados : [],
    treinosSalvos: Array.isArray(salvo.treinosSalvos) ? salvo.treinosSalvos : null,
  };
}

function ler() {
  if (cache) return cache;
  try {
    const bruto = localStorage.getItem(CHAVE);
    cache = normalizar(bruto ? JSON.parse(bruto) : {});
  } catch (erro) {
    console.error('Dados corrompidos, usando estado inicial.', erro);
    cache = normalizar({});
  }
  return cache;
}

/** Grava. Se falhar, avisa a tela e descarta o cache (volta ao que está salvo). */
function gravar(estado) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(estado));
    cache = estado;
    return true;
  } catch (erro) {
    cache = null;
    console.error('Falha ao gravar:', erro);
    // A tela escuta este evento e mostra um aviso (ver main.js).
    window.dispatchEvent(new CustomEvent('store:erro', {
      detail: erro.name === 'QuotaExceededError'
        ? 'Armazenamento cheio: baixe um backup em Ajustes.'
        : 'Não consegui salvar. Seus dados anteriores estão intactos.',
    }));
    return false;
  }
}

// Outra aba gravou? Esquece o cache para ler a versão nova.
window.addEventListener('storage', (e) => { if (e.key === CHAVE) cache = null; });

function novoId() {
  return crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Segunda-feira 00:00 da semana da data informada. */
function inicioDaSemana(data = new Date()) {
  const d = new Date(data);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

/** "2026-12-13" no fuso do celular (não em UTC!). */
export function chaveDia(data = new Date()) {
  const d = new Date(data);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// ---------------- Treinos ----------------

export function salvarRegistroTreino({ modeloId, nivel, nome, duracaoSeg, completo, sensacao, cargaHalterKg, kcal, exercicios, energia, extras = 0 }) {
  const estado = ler();
  // exercicios: ids que você FEZ (já adaptados) — base da memória de recuperação.
  const registro = { id: novoId(), data: new Date().toISOString(), modeloId, nivel, nome, duracaoSeg, completo, sensacao, cargaHalterKg, kcal, exercicios, energia, extras };
  estado.registrosTreino.push(registro);
  gravar(estado);
  return registro;
}

export const todosOsTreinos = () => ler().registrosTreino;

export function treinosDeHoje() {
  const hoje = new Date().toDateString();
  return ler().registrosTreino.filter((r) => new Date(r.data).toDateString() === hoje);
}

export function treinosDaSemana(referencia = new Date()) {
  const inicio = inicioDaSemana(referencia);
  return ler().registrosTreino.filter((r) => new Date(r.data) >= inicio);
}

// ---------------- Refeições ----------------

export function salvarRegistroRefeicao(registro, dia = chaveDia()) {
  const estado = ler();
  const novo = { id: novoId(), data: new Date().toISOString(), dia, ...registro };
  estado.registrosRefeicao.push(novo);
  gravar(estado);
  return novo;
}

/** Edita um registro mantendo id, data e dia originais. */
export function atualizarRegistroRefeicao(id, parcial) {
  const estado = ler();
  const i = estado.registrosRefeicao.findIndex((r) => r.id === id);
  if (i < 0) return null;
  const { id: _, data, dia } = estado.registrosRefeicao[i];
  estado.registrosRefeicao[i] = { ...estado.registrosRefeicao[i], ...parcial, id, data, dia };
  gravar(estado);
  return estado.registrosRefeicao[i];
}

export function refeicoesDoDia(dia = chaveDia()) {
  return ler().registrosRefeicao.filter((r) => r.dia === dia);
}

export function removerRegistrosRefeicao(...ids) {
  const estado = ler();
  const remover = new Set(ids);
  estado.registrosRefeicao = estado.registrosRefeicao.filter((r) => !remover.has(r.id));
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

// ---------------- Treinos editados ----------------

export const lerTreinosSalvos = () => ler().treinosSalvos;

export function salvarTreinos(lista) {
  const estado = ler();
  estado.treinosSalvos = lista;
  gravar(estado);
}

/** Atualiza campos do perfil de treino, ex.: salvarPerfilTreino({ evitarImpacto: true }) */
export function salvarPerfilTreino(parcial) {
  const estado = ler();
  estado.config.treino = { ...estado.config.treino, ...parcial };
  gravar(estado);
  return estado.config.treino;
}

// ---------------- Refeições prontas e alimentos seus ----------------

export const lerRefeicoesProntas = () => ler().refeicoesProntas;

/** Substitui a lista inteira de refeições prontas (a tela monta a lista nova). */
export function salvarRefeicoesProntas(lista) {
  const estado = ler();
  estado.refeicoesProntas = lista;
  gravar(estado);
}

export const lerAlimentosPersonalizados = () => ler().alimentosPersonalizados;

/**
 * Cadastra um alimento copiando o RÓTULO: o rótulo informa por porção
 * (ex.: "porção de 30 g: 110 kcal, 3 g de proteína"); guardamos por 100 g.
 */
export function salvarAlimentoPersonalizado({ id, nome, porcao, porcaoG, kcalPorcao, proteinaPorcao }) {
  const estado = ler();
  const alimento = {
    id: id ?? `meu-${novoId().slice(0, 8)}`,
    nome, porcao: porcao || `porção de ${porcaoG} g`, porcaoG,
    kcal: Math.round((kcalPorcao / porcaoG) * 1000) / 10,
    proteina: Math.round((proteinaPorcao / porcaoG) * 1000) / 10,
  };
  estado.alimentosPersonalizados = [...estado.alimentosPersonalizados.filter((a) => a.id !== alimento.id), alimento];
  gravar(estado);
  return alimento;
}

export function excluirAlimentoPersonalizado(id) {
  const estado = ler();
  estado.alimentosPersonalizados = estado.alimentosPersonalizados.filter((a) => a.id !== id);
  gravar(estado);
}

// ---------------- Peso corporal ----------------

/** Registra o peso do dia (substitui se já houver um hoje) e atualiza o perfil. */
export function salvarPeso(kg, dia = chaveDia()) {
  const estado = ler();
  estado.registrosPeso = estado.registrosPeso.filter((p) => p.dia !== dia);
  estado.registrosPeso.push({ dia, kg });
  estado.registrosPeso.sort((a, b) => a.dia.localeCompare(b.dia));
  // O peso mais recente passa a ser o do perfil (calorias do treino, metas...).
  const ultimo = estado.registrosPeso.at(-1);
  estado.config.perfil = { ...estado.config.perfil, pesoKg: ultimo.kg };
  gravar(estado);
}

export const todosOsPesos = () => ler().registrosPeso;

// ---------------- Água (só anotação: não entra em calorias) ----------------

/** Mililitros anotados no dia (0 se nada). */
export const aguaDoDia = (dia = chaveDia()) => ler().registrosAgua.find((a) => a.dia === dia)?.ml ?? 0;

/** Grava o total do dia. 0 apaga o registro. Limita a 0–10 L. */
export function salvarAgua(ml, dia = chaveDia()) {
  const estado = ler();
  const valor = Math.max(0, Math.min(10000, Math.round(Number(ml) || 0)));
  estado.registrosAgua = estado.registrosAgua.filter((a) => a.dia !== dia);
  if (valor > 0) {
    estado.registrosAgua.push({ dia, ml: valor });
    estado.registrosAgua.sort((a, b) => a.dia.localeCompare(b.dia));
  }
  gravar(estado);
  return valor;
}

export const todasAsAguas = () => ler().registrosAgua;

/** Dias (AAAA-MM-DD) com pelo menos uma refeição registrada. */
export const diasComRefeicao = () => [...new Set(ler().registrosRefeicao.map((r) => r.dia).filter(Boolean))];

/** Média de ml/dia nos últimos N dias QUE TÊM anotação (inclui hoje). null se nada. */
export function mediaAgua(dias = 7, agora = new Date()) {
  const inicio = new Date(agora); inicio.setDate(inicio.getDate() - (dias - 1));
  const limite = chaveDia(inicio);
  const lista = ler().registrosAgua.filter((a) => a.dia >= limite && a.dia <= chaveDia(agora));
  if (!lista.length) return null;
  return { ml: Math.round(lista.reduce((t, a) => t + a.ml, 0) / lista.length), dias: lista.length };
}

/** Gasto líquido de treino por dia: { 'AAAA-MM-DD': kcal } */
export function treinoPorDia() {
  const porDia = {};
  for (const r of ler().registrosTreino) {
    const dia = chaveDia(r.data);
    porDia[dia] = (porDia[dia] ?? 0) + (r.kcal ?? 0);
  }
  return porDia;
}

// ---------------- Configuração ----------------

export const lerConfig = () => ler().config;
export const metaSemanal = () => ler().config.metaSemanal;

/** Atualiza só os campos informados, ex.: salvarConfig({ modoVoz: 'calmo' }) */
export function salvarConfig(parcial) {
  const estado = ler();
  estado.config = { ...estado.config, ...parcial };
  gravar(estado);
  return estado.config;
}

/** Atualiza só a parte de música (mantém o resto). */
export function salvarMusica(parcial) {
  const estado = ler();
  estado.config.musica = { ...estado.config.musica, ...parcial };
  gravar(estado);
  return estado.config.musica;
}

/** Salva os seus pesos reais (g) de uma refeição como novo padrão. */
export function salvarPesosPadrao(refeicaoId, gramasPorAlimento) {
  const estado = ler();
  estado.config.pesosPadrao = {
    ...estado.config.pesosPadrao,
    [refeicaoId]: { ...estado.config.pesosPadrao?.[refeicaoId], ...gramasPorAlimento },
  };
  gravar(estado);
}

export function salvarPerfil(parcial) {
  const estado = ler();
  estado.config.perfil = { ...estado.config.perfil, ...parcial };
  gravar(estado);
  return estado.config.perfil;
}

// ---------------- Backup ----------------

export const exportarJSON = () => JSON.stringify(ler(), null, 2);

/**
 * Lê e VALIDA um backup sem gravar nada. Devolve um resumo para a
 * tela confirmar. Lança erro com mensagem amigável se for inválido.
 */
export function analisarBackup(texto) {
  let dados;
  try { dados = JSON.parse(texto); } catch { throw new Error('O arquivo não é um JSON válido.'); }
  if (!dados || typeof dados !== 'object' || !Array.isArray(dados.registrosTreino)) {
    throw new Error('Este arquivo não parece ser um backup do Treino em Casa.');
  }
  return {
    dados,
    treinos: dados.registrosTreino.length,
    refeicoes: Array.isArray(dados.registrosRefeicao) ? dados.registrosRefeicao.length : 0,
  };
}

/** Substitui tudo pelo backup (já validado por analisarBackup). */
export const importarBackup = (dados) => gravar(normalizar(dados));

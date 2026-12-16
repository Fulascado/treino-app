// ============================================================
// scripts/validar.mjs — "testes de sanidade" dos DADOS do app.
// Rode antes de publicar:   npm run validar   (ou node scripts/validar.mjs)
// Não precisa instalar nada: usa só o Node.
// ============================================================

import { ALIMENTOS } from '../js/alimentos.js';
import { TACO } from '../js/dados/taco.js';
import { buscarAlimento, buscar } from '../js/catalogo.js';
import { REFEICOES, ESTIMATIVAS_RAPIDAS, selecaoPadrao, itensDaSelecao, somar } from '../js/refeicoes.js';
import { EXERCICIOS, EQUIPAMENTOS, permitido, substitutos } from '../js/exercicios.js';
import { TREINOS_PADRAO, adaptar } from '../js/workouts.js';
import { slug } from '../js/falas.js';
import { existsSync } from 'node:fs';
import { TREINOS, montarRoteiro, duracaoTotal } from '../js/workouts.js';
import { cargasPossiveis, montarLado, ANILHAS_PADRAO } from '../js/anilhas.js';
import { kcalDoTreino, metasDoDia } from '../js/metabolismo.js';
import { sugestaoDeCarga } from '../js/progressao.js';
import { semanasSeguidas, progressoDeCarga, marcoAtingido } from '../js/conquistas.js';
import { fala } from '../js/falas.js';
import { criarControleMusica } from '../js/musica.js';
import { lerLink } from '../js/spotify.js';
import { sugestaoMaisLeve } from '../js/coach.js';
import { sortearSecreta, SECRETAS, missaoDaSemana, MISSOES, titulosNovos, sequenciaCompletos, noitesTrocadas, retrospectiva } from '../js/gamificacao.js';
import { mensagemDoCoach, treinoPorRecuperacao, gruposRecentes, treinoPelaEnergia, semanaDoResumo, resumoSemanal } from '../js/coach.js';

const erros = [];
const avisos = [];
const erro = (msg) => erros.push(msg);
const aviso = (msg) => avisos.push(msg);

// ---------- 1. Alimentos ----------
for (const [id, a] of Object.entries(ALIMENTOS)) {
  const campos = ['nome', 'porcao', 'porcaoG', 'kcal', 'proteina', 'fonte'];
  for (const c of campos) if (a[c] == null || a[c] === '') erro(`alimento "${id}": falta "${c}"`);
  // Física: gordura pura tem ~900 kcal/100 g; nada passa disso.
  if (a.kcal > 900) erro(`alimento "${id}": ${a.kcal} kcal/100 g é fisicamente impossível`);
  // 1 g de proteína = 4 kcal: a proteína não pode "valer" mais que o total.
  if (a.proteina * 4 > a.kcal + 1) erro(`alimento "${id}": proteína (${a.proteina} g = ${a.proteina * 4} kcal) maior que o total (${a.kcal} kcal)`);
  if (a.porcaoG <= 0 || a.porcaoG > 1000) erro(`alimento "${id}": porção de ${a.porcaoG} g fora do razoável`);
  if (a.conferir) aviso(`alimento "${id}" (${a.nome}): valor estimado — confira o rótulo do seu produto`);
}

// ---------- 1b. TACO ----------
const idsTaco = new Set();
for (const [id, nome, , kcal, proteina] of TACO) {
  if (idsTaco.has(id)) erro(`TACO: id ${id} repetido`);
  idsTaco.add(id);
  if (kcal > 900) erro(`TACO "${nome}": ${kcal} kcal/100 g impossível`);
  // Margem de 2 kcal: a TACO arredonda os valores impressos.
  if (proteina * 4 > kcal + 2) erro(`TACO "${nome}": proteína maior que o total de kcal`);
}
if (TACO.length < 500) erro(`TACO incompleta: só ${TACO.length} alimentos`);
for (const termo of ['arroz cozido', 'frango grelhado', 'feijao carioca', 'banana']) {
  if (buscar(termo).length === 0) erro(`busca por "${termo}" não encontrou nada`);
}

// ---------- 2. Refeições apontam para alimentos que existem ----------
for (const r of REFEICOES) {
  for (const g of r.grupos) {
    if (!['uma', 'varias'].includes(g.tipo)) erro(`refeição "${r.id}", grupo "${g.rotulo}": tipo inválido "${g.tipo}"`);
    for (const o of g.opcoes) if (!buscarAlimento(o.id)) erro(`refeição "${r.id}": alimento "${o.id}" não existe no catálogo`);
  }
  const t = somar(itensDaSelecao(r, selecaoPadrao(r)));
  if (t.kcal <= 0 || t.kcal > 2000) erro(`refeição "${r.id}": padrão com ${t.kcal} kcal parece errado`);
}
for (const e of ESTIMATIVAS_RAPIDAS) {
  if (e.proteina * 4 > e.kcal) erro(`estimativa "${e.nome}": proteína maior que o total de kcal`);
}

// ---------- 3. Treinos apontam para exercícios que existem ----------
for (const [nivel, t] of Object.entries(TREINOS)) {
  for (const e of [...t.aquecimento, ...t.circuito.exercicios]) {
    if (!EXERCICIOS[e.id]) erro(`treino "${nivel}": exercício "${e.id}" não existe em exercicios.js`);
  }
  const minutos = duracaoTotal(montarRoteiro(t)) / 60;
  // Gasto por minuto: mesmo para 150 kg, treino em casa não passa de ~15 kcal/min.
  const pesado = { pesoKg: 150, alturaCm: 180, idade: 30, sexo: 'm' };
  const porMin = kcalDoTreino(t, pesado) / minutos;
  if (porMin > 15) erro(`treino "${nivel}": ${porMin.toFixed(1)} kcal/min é alto demais`);
  if (porMin <= 0) erro(`treino "${nivel}": gasto zerado`);
}

// ---------- 3b. Catálogo de exercícios e adaptação ao perfil ----------
const CATS = ['aquecimento', 'cardio', 'pernas', 'empurrar', 'puxar', 'core'];
for (const [id, e] of Object.entries(EXERCICIOS)) {
  if (!CATS.includes(e.categoria)) erro(`exercício "${id}": categoria inválida "${e.categoria}"`);
  for (const r of e.requer ?? []) if (!EQUIPAMENTOS[r]) erro(`exercício "${id}": equipamento desconhecido "${r}"`);
  if (e.regressao && !EXERCICIOS[e.regressao]) erro(`exercício "${id}": regressão "${e.regressao}" não existe`);
  if (slug(e.nome) !== id) aviso(`exercício "${id}": o nome "${e.nome}" gera o áudio "${slug(e.nome)}" (diferente do id)`);
  if (!e.passos?.length || !e.erros?.length || !e.facilitar) erro(`exercício "${id}": falta passo a passo, erros ou versão fácil`);
}
// Perfis extremos: todo treino padrão continua com exercícios no circuito e no aquecimento.
const perfisTreino = [
  { equipamentos: [], nivel: 'iniciante', evitarImpacto: true },
  { equipamentos: ['halteres'], nivel: 'intermediario', evitarImpacto: true },
  { equipamentos: Object.keys(EQUIPAMENTOS), nivel: 'intermediario', evitarImpacto: false },
];
for (const pt of perfisTreino) {
  for (const t of TREINOS_PADRAO) {
    const { compacto } = adaptar(t, pt);
    if (compacto.circuito.exercicios.length < 3) erro(`treino "${t.id}" com equipamentos [${pt.equipamentos}] ficou com só ${compacto.circuito.exercicios.length} exercício(s)`);
    if (compacto.aquecimento.length === 0) erro(`treino "${t.id}" ficou sem aquecimento`);
    for (const id of [...compacto.circuito.exercicios, ...compacto.aquecimento.map((a) => a.id)]) {
      if (!permitido(id, pt)) erro(`treino "${t.id}": "${id}" sobrou fora do perfil`);
    }
  }
}

// ---------- 4. Anilhas: toda carga sugerida é montável ----------
const cargas = cargasPossiveis(ANILHAS_PADRAO);
for (const kg of cargas) if (!montarLado(kg, ANILHAS_PADRAO)) erro(`carga ${kg} kg listada mas não montável`);
for (const atual of cargas) {
  for (const sensacao of ['facil', 'pesado']) {
    const regs = [1, 2].map((i) => ({ id: `t${i}`, sensacao, cargaHalterKg: atual }));
    const s = sugestaoDeCarga(regs, { cargaHalterKg: atual, anilhas: ANILHAS_PADRAO });
    if (s && !montarLado(s.para, ANILHAS_PADRAO)) erro(`sugestão de ${atual} -> ${s.para} kg não é montável`);
  }
}

// ---------- 5. Metas com perfis variados ----------
const perfis = [
  { pesoKg: 105, alturaCm: 170, idade: 25, sexo: 'm', rotina: 'sentado', objetivo: 'recomposicao' },
  { pesoKg: 60, alturaCm: 160, idade: 40, sexo: 'f', rotina: 'misto', objetivo: 'manter' },
  { pesoKg: 140, alturaCm: 185, idade: 35, sexo: 'm', rotina: 'fisico', objetivo: 'ganhar' },
];
for (const p of perfis) {
  const m = metasDoDia(p, 0);
  if (m.metaKcal < m.basal) erro(`perfil ${p.pesoKg} kg: meta abaixo do basal`);
  if (m.proteinaG < 60 || m.proteinaG > 250) erro(`perfil ${p.pesoKg} kg: proteína ${m.proteinaG} g fora do razoável`);
}

// ---------- 5b. Coach: a fila de prioridade ----------
{
  const seg20h = new Date('2026-12-14T20:00:00'); // segunda, 20h
  const dom20h = new Date('2026-12-13T20:00:00'); // domingo, 20h
  const base = { agora: new Date('2026-12-16T11:00:00'), treinosHoje: [], horario: '19:30', semana: { feitos: 1, meta: 3 },
    resumo: null, resumoDispensado: null, recuperacao: null, sugestaoCarga: null, tomPerfil: 'calmo' };
  const resumo = { chave: 'S1', titulo: 'Sua semana', linhas: ['a', 'b', 'c'], exercicios: [] };
  const recuperacao = { treino: { id: 'x', nome: 'X' }, foco: ['Puxar'], recentes: ['Pernas'] };
  const carga = { tipo: 'subir', texto: 'sobe' };
  const casos = [
    ['treino feito vence tudo', { treinosHoje: [{}], resumo, recuperacao, sugestaoCarga: carga, agora: dom20h }, 'feito'],
    ['resumo antes da hora', { resumo, agora: seg20h }, 'resumo'],
    ['resumo dispensado libera a hora', { resumo, resumoDispensado: 'S1', agora: seg20h }, 'hora'],
    ['hora antes da recuperação', { recuperacao, agora: seg20h }, 'hora'],
    ['fora da hora: recuperação', { recuperacao }, 'recuperacao'],
    ['depois: carga', { sugestaoCarga: carga }, 'carga'],
    ['sem nada: progresso da semana', {}, 'semana'],
  ];
  for (const [nome, extra, esperado] of casos) {
    const m = mensagemDoCoach({ ...base, ...extra });
    if (m?.id !== esperado) erro(`coach: "${nome}" deu "${m?.id}", esperado "${esperado}"`);
  }
  // Janela de resumo: domingo 18h+ e segunda até 12h.
  if (!semanaDoResumo(dom20h) || !semanaDoResumo(new Date('2026-12-14T09:00:00')) || semanaDoResumo(new Date('2026-12-16T09:00:00'))) erro('coach: janela do resumo semanal errada');
  // Recuperação: ontem foi perna -> sugere o treino de superior.
  const ontem = [{ data: new Date('2026-12-15T20:00:00').toISOString(), exercicios: ['agachamento-goblet', 'avanco-alternado', 'levantamento-terra-romeno'] }];
  const treinosTeste = [
    { id: 'pernas', nome: 'Pernas', circuito: { exercicios: ['agachamento-goblet', 'agachamento-sumo', 'passada-reversa'] } },
    { id: 'superior', nome: 'Superior', circuito: { exercicios: ['remada-curvada', 'desenvolvimento', 'prancha'] } },
  ];
  const rec = treinoPorRecuperacao(treinosTeste, gruposRecentes(ontem, new Date('2026-12-16T11:00:00')));
  if (rec?.treino.id !== 'superior') erro('coach: recuperação não sugeriu o treino que poupa as pernas');
  // O app passa treinos HIDRATADOS (objetos), não só ids: tem que funcionar igual.
  const hidratados = treinosTeste.map((t) => ({ ...t, circuito: { exercicios: t.circuito.exercicios.map((id) => ({ id, ...EXERCICIOS[id] })) } }));
  if (treinoPorRecuperacao(hidratados, gruposRecentes(ontem, new Date('2026-12-16T11:00:00')))?.treino.id !== 'superior') erro('coach: recuperação falha com treinos hidratados');
  // Energia baixa: o menor treino possível (1 volta).
  const minimo = { id: 'minimo', nome: 'Mínimo', circuito: { voltas: 2 } };
  if (treinoPelaEnergia('baixa', { minimo }).circuito.voltas !== 1) erro('coach: energia baixa não reduziu para 1 volta');
  if (treinoPelaEnergia('normal', { minimo }).id !== 'minimo') erro('coach: energia normal deveria manter o Mínimo');
  // Resumo: 3 linhas e grupo esquecido avisado.
  const r = resumoSemanal({ treinos: [{ duracaoSeg: 900, exercicios: ['agachamento-goblet'] }], metaSemanal: 3, diasComida: [] });
  if (r.linhas.length !== 3 || !r.linhas[2].includes('ficou de fora')) erro('coach: resumo semanal fora do formato');
}

// ---------- 5c. Conquistas e falas ----------
{
  const r = (iso, extra = {}) => ({ data: new Date(iso).toISOString(), duracaoSeg: 900, ...extra });
  // Semanas (segunda a domingo): 3 semanas cheias seguidas + a atual ainda em andamento (1 treino).
  const regs = [
    r('2026-11-24T20:00'), r('2026-11-25T20:00'), r('2026-11-27T20:00'),
    r('2026-12-01T20:00'), r('2026-12-02T20:00'), r('2026-12-04T20:00'),
    r('2026-12-08T20:00'), r('2026-12-09T20:00'), r('2026-12-11T20:00'),
    r('2026-12-15T20:00'),
  ];
  const n = semanasSeguidas(regs, 3, new Date('2026-12-16T12:00'));
  if (n !== 3) erro(`conquistas: semanas seguidas deu ${n}, esperado 3 (semana atual em andamento não quebra)`);
  if (semanasSeguidas(regs.slice(0, 6), 3, new Date('2026-12-16T12:00')) !== 0) erro('conquistas: semana vazia deveria quebrar a sequência');
  const carga = progressoDeCarga([r('2026-12-01T20:00', { cargaHalterKg: 6 }), r('2026-12-10T20:00', { cargaHalterKg: 8 })], new Date('2026-12-16T12:00'));
  if (carga?.de !== 6 || carga?.para !== 8) erro('conquistas: progresso de carga errado');
  if (!marcoAtingido(Array(10).fill(r('2026-12-01T20:00')))?.includes('10º')) erro('conquistas: marco do 10º treino não apareceu');
  if (marcoAtingido(Array(11).fill(r('2026-12-01T20:00')))) erro('conquistas: 11º treino não é marco');
  // Falas nunca repetem duas vezes seguidas.
  let anterior = null;
  for (let i = 0; i < 50; i++) {
    const t = fala('sargento', 'vai').texto;
    if (t === anterior) { erro('falas: repetiu a mesma fala duas vezes seguidas'); break; }
    anterior = t;
  }
}

// ---------- 5c2. Coach "mais leve" ----------
{
  const agora = new Date('2026-12-16T20:00');
  const r = (extra) => ({ id: Math.random().toString(36), data: '2026-12-15T20:00:00Z', modeloId: 'normal', completo: true, sensacao: 'ok', extras: 0, ...extra });
  const casos = [
    [[r({ completo: false })], { nivel: 'intermediario' }, 'nivel'],
    [[r({ completo: false })], { nivel: 'iniciante' }, 'treino'],
    [[r({ completo: false, modeloId: 'minimo' })], { nivel: 'iniciante' }, 'energia'],
    [[r({ extras: 3 })], { nivel: 'intermediario' }, 'nivel'],
    [[r({ sensacao: 'pesado' }), r({ sensacao: 'pesado' })], { nivel: 'intermediario' }, 'nivel'],
    [[r({ sensacao: 'ok' }), r({ sensacao: 'pesado' })], { nivel: 'intermediario' }, null],
    [[r({ extras: 2 })], { nivel: 'intermediario' }, null],
    [[r({ completo: false, data: '2026-12-01T20:00:00Z' })], { nivel: 'intermediario' }, null],
  ];
  casos.forEach(([regs, perfil, esperado], i) => {
    const s2 = sugestaoMaisLeve(regs, perfil, agora);
    if ((s2?.tipo ?? null) !== esperado) erro(`coach leve caso ${i}: deu ${s2?.tipo ?? null}, esperado ${esperado}`);
  });
}

// ---------- 5c3. Gamificação ----------
{
  // Fala secreta: nunca antes da hora com azar; garantida no 8º completo; não repete.
  let est = {}; let liberadas = 0;
  for (let i = 0; i < 7; i++) { const r = sortearSecreta(est, () => 0.99); est = r.estado; if (r.indice !== null) liberadas++; }
  if (liberadas) erro('secreta: saiu com rng desfavorável');
  const r8 = sortearSecreta(est, () => 0.99);
  if (r8.indice === null) erro('secreta: não veio a garantida no 8º treino');
  let todas = { ouvidas: [], desde: 0 };
  for (let i = 0; i < 40; i++) todas = sortearSecreta(todas, () => 0.1).estado;
  if (new Set(todas.ouvidas).size !== SECRETAS.length || todas.ouvidas.length !== SECRETAS.length) erro('secreta: repetiu ou faltou fala');
  if (sortearSecreta(todas, () => 0).indice !== null) erro('secreta: inventou fala depois de todas ouvidas');

  // Missão: fixa na semana; água/refeições só para quem usa.
  const seg = new Date('2026-12-14T00:00');
  if (missaoDaSemana(seg).id !== missaoDaSemana(new Date('2026-12-14T00:00')).id) erro('missão: mudou na mesma semana');
  for (let k = 0; k < 20; k++) {
    const m = missaoDaSemana(new Date(seg.getTime() + k * 7 * 864e5), {});
    if (m.requer) erro(`missão: sorteou "${m.id}" para quem não usa`);
  }
  const ids = new Set(Array.from({ length: 16 }, (_, k) => missaoDaSemana(new Date(seg.getTime() + k * 7 * 864e5), { agua: true, refeicoes: true }).id));
  if (ids.size < 6) erro(`missão: pouca variedade (${ids.size})`);
  const seguidos = MISSOES.find((m) => m.id === 'seguidos');
  if (!seguidos.cumprida({ treinos: [{ data: '2026-12-15T21:00' }, { data: '2026-12-16T20:00' }] })) erro('missão: 2 dias seguidos não reconhecido');
  if (seguidos.cumprida({ treinos: [{ data: '2026-12-15T21:00' }, { data: '2026-12-17T20:00' }] })) erro('missão: dias alternados contaram como seguidos');

  // Títulos: encerrar antes zera a sequência; título fica para sempre.
  const comp = (n, ok = true) => Array.from({ length: n }, () => ({ completo: ok, data: '2026-12-01T20:00' }));
  if (sequenciaCompletos([...comp(12), ...comp(1, false), ...comp(3)]) !== 3) erro('títulos: sequência errada');
  if (titulosNovos(comp(10))[0]?.id !== 'constante') erro('títulos: Constante não liberou no 10º');
  if (titulosNovos(comp(10), { constante: 'x' }).length) erro('títulos: liberou de novo');
  if (noitesTrocadas([{ data: '2026-12-01T20:00' }, { data: '2026-12-01T21:00' }, { data: '2026-12-02T20:00' }]) !== 2) erro('diário: contou o mesmo dia duas vezes');

  // Retrospectiva: mês anterior, só se teve treino.
  const rt = retrospectiva(new Date('2026-12-02T10:00'), {
    treinos: [{ data: '2026-11-10T20:00', duracaoSeg: 840, completo: true, cargaHalterKg: 6 }, { data: '2026-11-20T20:00', duracaoSeg: 3600, completo: false, cargaHalterKg: 8 }, { data: '2026-12-01T20:00', duracaoSeg: 900 }],
    aguas: [{ dia: '2026-11-10', ml: 2000 }, { dia: '2026-11-11', ml: 1000 }], diasRefeicao: ['2026-11-10'], meta: 3, habito: 'narguilé', usa: {},
  });
  const txt = rt?.linhas.join(' | ') ?? '';
  if (rt?.titulo !== 'Retrospectiva de novembro' || !txt.includes('2 treino(s) · 1 h 14 min') || !txt.includes('1 de 2 completos') || !txt.includes('6 → 8 kg') || !txt.includes('1,5 L/dia')) erro(`retrospectiva: ${txt}`);
  if (retrospectiva(new Date('2026-12-02'), { treinos: [], meta: 3 }) !== null) erro('retrospectiva: apareceu sem treino');
}

// ---------- 5c4. Respiro no aquecimento e ordem sorteada ----------
{
  const { montarRoteiro: montar, embaralharCircuito, TREINOS: TT } = await import('../js/workouts.js');
  const t = TT.normal;
  const r10 = montar(t, { respiroAquecimento: 10 });
  const r0 = montar(t, { respiroAquecimento: 0 });
  const respiros = r10.filter((e) => e.aquecimento).length;
  if (respiros !== t.aquecimento.length - 1) erro(`respiro: ${respiros} respiros, esperado ${t.aquecimento.length - 1}`);
  if (r0.some((e) => e.aquecimento)) erro('respiro: apareceu com 0 s');
  if (r10.findIndex((e) => e.aquecimento) < r10.findIndex((e) => e.tipo === 'aquecimento')) erro('respiro: veio antes do 1º aquecimento');
  const ids = (x) => x.circuito.exercicios.map((e) => e.id).sort().join();
  let mudou = false;
  for (let i = 0; i < 5; i++) {
    const e = embaralharCircuito(t);
    if (ids(e) !== ids(t)) erro('embaralhar: perdeu ou duplicou exercício');
    if (e.circuito.exercicios.map((x) => x.id).join() !== t.circuito.exercicios.map((x) => x.id).join()) mudou = true;
    const rep = e.circuito.exercicios.filter((x, k, a) => k > 0 && x.categoria === a[k - 1].categoria).length;
    if (rep > 1) erro(`embaralhar: ${rep} pares da mesma região seguidos`);
  }
  if (!mudou) erro('embaralhar: a ordem nunca mudou');
  if (t.circuito.exercicios[0].id !== TT.normal.circuito.exercicios[0].id) erro('embaralhar: alterou o treino original');
  // Nenhuma fala variável diz tempo.
  const { fala: falaDe } = await import('../js/falas.js');
  for (const perfil of ['sargento', 'calmo']) {
    const txt = falaDe(perfil, 'aquecimento', 'Corda leve').texto;
    if (/segundo/i.test(txt)) erro(`falas: aquecimento (${perfil}) ainda diz tempo: ${txt}`);
  }
}

// ---------- 5d. Música (Spotify simulado) ----------
{
  const log = [];
  const ok = () => Promise.resolve(null);
  const api = {
    conectado: () => true,
    dispositivos: async () => [{ id: 'cx', type: 'Speaker', is_active: true, supports_volume: true, volume_percent: 50 }],
    tocar: (o) => { log.push(['tocar', o.contexto ?? o.faixas[0]]); return ok(); },
    pausar: () => { log.push(['pausar']); return ok(); },
    continuar: () => { log.push(['continuar']); return ok(); },
    volume: (v) => { log.push(['volume', v]); return ok(); },
    aleatorioLigado: () => ok(),
    estado: async () => ({ tocando: true }),
  };
  const cfg = { ativo: true, aquecimento: { uri: 'AQ' }, treino: { uri: 'TR' }, explosao: { uri: 'EX' }, vitoria: { uri: 'VI' }, descanso: 'pausar', subirVolume: true };
  const m = criarControleMusica(cfg, { api });
  await m.inicio(1000);
  for (const volta of [1, 2, 3]) {
    const tr = { tipo: 'transicao', inicioDaVolta: true, volta };
    m.etapa(tr); m.tick(2, tr, volta === 3 ? 800 : 200 * volta);
  }
  m.fim(true);
  await new Promise((r) => setTimeout(r, 1700));
  const txt = JSON.stringify(log);
  const esperado = JSON.stringify([['tocar','AQ'],['volume',60],['volume',70],['tocar','TR'],['volume',80],['pausar'],['continuar'],['volume',90],['pausar'],['tocar','EX'],['volume',100],['tocar','VI'],['volume',50]]);
  if (txt !== esperado) erro(`música: sequência inesperada\n   ${txt}\n   esperado ${esperado}`);
  if (lerLink('https://open.spotify.com/intl-pt/track/4uLU6hMCjMI75M1A2tKUQC?si=x')?.uri !== 'spotify:track:4uLU6hMCjMI75M1A2tKUQC') erro('música: link de faixa não reconhecido');
  if (lerLink('https://example.com/track/123')) erro('música: aceitou link estranho');
  // Insistência: o Spotify diz que não voltou a tocar -> o app manda "continuar" de novo.
  const log2 = [];
  const api2 = { ...api, estado: async () => ({ tocando: false }), continuar: () => { log2.push('continuar'); return ok(); }, pausar: () => { log2.push('pausar'); return ok(); } };
  const m2 = criarControleMusica({ ...cfg, subirVolume: false, explosao: null }, { api: api2 });
  await m2.inicio(2000);
  const t1 = { tipo: 'transicao', volta: 1 };
  m2.etapa(t1); m2.tick(2, t1, 100);                 // entra a playlist de treino
  const t2 = { tipo: 'transicao', volta: 1 };
  m2.etapa(t2); m2.tick(2, t2, 200);                 // pausa no descanso e manda voltar
  await new Promise((r) => setTimeout(r, 2800));     // conferência de 2,5 s
  if (JSON.stringify(log2) !== JSON.stringify(['pausar', 'continuar', 'continuar'])) erro(`música: não insistiu quando a música não voltou (${JSON.stringify(log2)})`);
  m2.fim(false);

  // Respiro do aquecimento NÃO troca para a playlist de treino.
  const log3 = [];
  const api3 = { ...api, tocar: (o) => { log3.push(o.contexto ?? o.faixas[0]); return ok(); } };
  const m3 = criarControleMusica({ ...cfg, subirVolume: false }, { api: api3 });
  await m3.inicio(2000);
  const resp = { tipo: 'transicao', aquecimento: true };
  m3.etapa(resp); m3.tick(2, resp, 70);
  const circ = { tipo: 'transicao', volta: 1, inicioDaVolta: true };
  m3.etapa(circ); m3.tick(2, circ, 200);
  if (JSON.stringify(log3) !== JSON.stringify(['AQ', 'TR'])) erro(`música: respiro do aquecimento mexeu na playlist (${JSON.stringify(log3)})`);
  m3.fim(false);

  const desligado = criarControleMusica({ ...cfg, ativo: false }, { api });
  if (desligado.ativo) erro('música: ativa mesmo desligada');
}

// ---------- 6. Áudios do sargento que ainda faltam (informativo) ----------
const faltando = [];
const temAudio = (nome) => existsSync(new URL(`../audio/sargento/${nome}.mp3`, import.meta.url));
for (const [id, e] of Object.entries(EXERCICIOS)) {
  const nome = ['aquecimento', 'cardio'].includes(e.categoria) ? `aquecimento-${slug(e.nome)}` : `preparar-${slug(e.nome)}`;
  if (!temAudio(nome)) faltando.push(nome);
}
if (faltando.length) console.log(`🔈 ${faltando.length} áudio(s) do sargento ainda não gravados (a voz do celular cobre): ${faltando.join(', ')}`);

// ---------- Resultado ----------
for (const a of avisos) console.log(`⚠️  ${a}`);
if (erros.length) {
  for (const e of erros) console.log(`❌ ${e}`);
  console.log(`\n${erros.length} erro(s). Corrija antes de publicar.`);
  process.exit(1);
}
console.log(`\n✅ Dados OK: ${Object.keys(ALIMENTOS).length} alimentos, ${REFEICOES.length} refeições, ${Object.keys(TREINOS).length} treinos, ${cargas.length} cargas. (${avisos.length} aviso(s))`);

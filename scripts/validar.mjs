// ============================================================
// scripts/validar.mjs — "testes de sanidade" dos DADOS do app.
// Rode antes de publicar:   npm run validar   (ou node scripts/validar.mjs)
// Não precisa instalar nada: usa só o Node.
// ============================================================

import { ALIMENTOS } from '../js/alimentos.js';
import { TACO } from '../js/dados/taco.js';
import { buscarAlimento, buscar } from '../js/catalogo.js';
import { REFEICOES, ESTIMATIVAS_RAPIDAS, selecaoPadrao, itensDaSelecao, somar } from '../js/refeicoes.js';
import { EXERCICIOS } from '../js/exercicios.js';
import { TREINOS, montarRoteiro, duracaoTotal } from '../js/workouts.js';
import { cargasPossiveis, montarLado, ANILHAS_PADRAO } from '../js/anilhas.js';
import { kcalDoTreino, metasDoDia } from '../js/metabolismo.js';
import { sugestaoDeCarga } from '../js/progressao.js';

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

// ---------- Resultado ----------
for (const a of avisos) console.log(`⚠️  ${a}`);
if (erros.length) {
  for (const e of erros) console.log(`❌ ${e}`);
  console.log(`\n${erros.length} erro(s). Corrija antes de publicar.`);
  process.exit(1);
}
console.log(`\n✅ Dados OK: ${Object.keys(ALIMENTOS).length} alimentos, ${REFEICOES.length} refeições, ${Object.keys(TREINOS).length} treinos, ${cargas.length} cargas. (${avisos.length} aviso(s))`);

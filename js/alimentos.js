// ============================================================
// alimentos.js — catálogo de alimentos POR PORÇÃO CASEIRA.
//
// Valores por porção (não por 100 g) porque é assim que você come:
// "2 fatias", "1 concha". Fontes: Tabela TACO (Unicamp) e rótulos
// comuns de mercado. São estimativas — ajuste aqui se o rótulo do
// SEU produto for diferente (ex.: o seu iogurte).
//
// g = peso aproximado da porção (só referência)
// ============================================================

export const ALIMENTOS = {
  // ---------- Café / lanches ----------
  'pao-de-forma':     { nome: 'Pão de forma',      porcao: 'fatia',            g: 25,  kcal: 65,  proteina: 2.3 },
  'queijo-mussarela': { nome: 'Queijo mussarela',  porcao: 'fatia',            g: 20,  kcal: 66,  proteina: 4.5 },
  'presunto':         { nome: 'Presunto',          porcao: 'fatia',            g: 15,  kcal: 14,  proteina: 2.2 },
  'peito-de-peru':    { nome: 'Peito de peru',     porcao: 'fatia',            g: 20,  kcal: 22,  proteina: 3.6 },
  'mortadela':        { nome: 'Mortadela',         porcao: 'fatia',            g: 15,  kcal: 40,  proteina: 1.8 },
  'cafe-preto':       { nome: 'Café preto',        porcao: 'xícara, sem açúcar', g: 100, kcal: 3, proteina: 0.2 },
  'acucar':           { nome: 'Açúcar',            porcao: 'colher de chá',    g: 5,   kcal: 20,  proteina: 0 },
  'iogurte-pote':     { nome: 'Danone (pote)',     porcao: 'pote',             g: 100, kcal: 100, proteina: 3.5 },
  'iogurte-caseiro':  { nome: 'Iogurte caseiro',   porcao: 'copo',             g: 170, kcal: 87,  proteina: 7 },
  'frutas-picadas':   { nome: 'Frutas picadas',    porcao: 'xícara',           g: 150, kcal: 90,  proteina: 1 },
  'mel':              { nome: 'Mel',               porcao: 'colher de sopa',   g: 20,  kcal: 62,  proteina: 0 },

  // ---------- Misturas ----------
  'frango':           { nome: 'Frango',            porcao: 'porção (filé médio)', g: 120, kcal: 191, proteina: 38 },
  'carne-moida':      { nome: 'Carne moída',       porcao: 'porção',           g: 100, kcal: 212, proteina: 26.7 },
  'sardinha':         { nome: 'Sardinha em lata',  porcao: 'lata escorrida',   g: 84,  kcal: 190, proteina: 17 },

  // ---------- Acompanhamentos ----------
  'arroz':            { nome: 'Arroz',             porcao: '4 colheres de sopa', g: 100, kcal: 128, proteina: 2.5 },
  'feijao':           { nome: 'Feijão',            porcao: 'concha',           g: 100, kcal: 76,  proteina: 4.8 },
  'pure-batata':      { nome: 'Purê de batata',    porcao: 'porção',           g: 100, kcal: 90,  proteina: 1.8 },
  'pure-batata-doce': { nome: 'Purê de batata-doce', porcao: 'porção',         g: 100, kcal: 90,  proteina: 0.9 },
  'batata-cozida':    { nome: 'Batata cozida',     porcao: 'porção',           g: 150, kcal: 78,  proteina: 1.8 },
  'salada':           { nome: 'Salada',            porcao: 'pote, sem molho',  g: 100, kcal: 30,  proteina: 1.5 },

  // ---------- Sobremesa / bebida ----------
  'fruta':            { nome: 'Fruta',             porcao: 'unidade média',    g: 130, kcal: 70,  proteina: 0.8 },
  'suco':             { nome: 'Suco',              porcao: 'copo 200 ml',      g: 200, kcal: 100, proteina: 1 },
};

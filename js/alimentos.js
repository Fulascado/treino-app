// ============================================================
// alimentos.js — catálogo de alimentos, valores POR 100 g.
//
// REGRAS DESTE ARQUIVO (conferidas por scripts/validar.mjs):
//  1. Tudo está na forma PRONTO PARA CONSUMO (arroz COZIDO, frango
//     GRELHADO...). 100 g de arroz cru ≈ 358 kcal; cozido ≈ 128.
//  2. kcal e proteína são por 100 g (ou 100 ml para líquidos).
//  3. porcaoG = peso da porção caseira padrão. Pode ser substituído
//     pelo SEU peso real (pesando uma vez) em "Salvar como meu padrão".
//  4. fonte: de onde veio o número. conferir: true = industrializado
//     ou estimativa — o rótulo do produto que você compra é melhor.
//
// TACO = Tabela Brasileira de Composição de Alimentos (UNICAMP, 4ª ed.)
// IBGE = Tabela de composição nutricional da POF (IBGE)
// ============================================================

export const ALIMENTOS = {
  // ---------- Café / lanches ----------
  'pao-de-forma':     { nome: 'Pão de forma',       porcao: 'fatia',            porcaoG: 25,  kcal: 266, proteina: 7.6,  fonte: 'IBGE', conferir: true },
  'queijo-mussarela': { nome: 'Queijo mussarela',   porcao: 'fatia',            porcaoG: 20,  kcal: 330, proteina: 22.6, fonte: 'TACO' },
  'presunto':         { nome: 'Presunto',           porcao: 'fatia',            porcaoG: 15,  kcal: 94,  proteina: 14.3, fonte: 'TACO (sem capa de gordura)', conferir: true },
  'peito-de-peru':    { nome: 'Peito de peru',      porcao: 'fatia',            porcaoG: 20,  kcal: 110, proteina: 18,   fonte: 'rótulo típico', conferir: true },
  'mortadela':        { nome: 'Mortadela',          porcao: 'fatia',            porcaoG: 15,  kcal: 269, proteina: 12,   fonte: 'TACO' },
  'cafe-preto':       { nome: 'Café preto',         porcao: 'xícara sem açúcar', porcaoG: 100, kcal: 3,   proteina: 0.2,  fonte: 'estimativa' },
  'acucar':           { nome: 'Açúcar',             porcao: 'colher de chá',    porcaoG: 5,   kcal: 387, proteina: 0,    fonte: 'TACO' },
  'iogurte-pote':     { nome: 'Danone (pote)',      porcao: 'pote',             porcaoG: 100, kcal: 100, proteina: 3.5,  fonte: 'estimativa', conferir: true },
  'iogurte-caseiro':  { nome: 'Iogurte caseiro',    porcao: 'copo',             porcaoG: 170, kcal: 51,  proteina: 4.1,  fonte: 'TACO (iogurte natural)' },
  'frutas-picadas':   { nome: 'Frutas picadas',     porcao: 'xícara',           porcaoG: 150, kcal: 60,  proteina: 0.7,  fonte: 'estimativa (média de frutas)' },
  'mel':              { nome: 'Mel',                porcao: 'colher de sopa',   porcaoG: 20,  kcal: 304, proteina: 0.3,  fonte: 'IBGE' },

  // ---------- Misturas ----------
  'frango':           { nome: 'Frango grelhado',    porcao: 'filé médio',       porcaoG: 120, kcal: 159, proteina: 32,   fonte: 'TACO (peito sem pele, grelhado)' },
  'carne-moida':      { nome: 'Carne moída',        porcao: 'porção',           porcaoG: 100, kcal: 212, proteina: 26.7, fonte: 'TACO (acém moído, cozido)' },
  'sardinha':         { nome: 'Sardinha em lata',   porcao: 'lata escorrida',   porcaoG: 84,  kcal: 208, proteina: 24.6, fonte: 'IBGE (conserva, escorrida)' },

  // ---------- Acompanhamentos ----------
  'arroz':            { nome: 'Arroz',              porcao: '4 colheres de sopa', porcaoG: 100, kcal: 128, proteina: 2.5, fonte: 'TACO (tipo 1, cozido)' },
  'feijao':           { nome: 'Feijão',             porcao: 'concha média',     porcaoG: 80,  kcal: 76,  proteina: 4.8,  fonte: 'TACO (carioca, cozido)' },
  'pure-batata':      { nome: 'Purê de batata',     porcao: 'porção',           porcaoG: 100, kcal: 90,  proteina: 1.8,  fonte: 'estimativa (com leite/manteiga)', conferir: true },
  'pure-batata-doce': { nome: 'Purê de batata-doce', porcao: 'porção',          porcaoG: 100, kcal: 85,  proteina: 1.2,  fonte: 'estimativa (com leite)', conferir: true },
  'batata-cozida':    { nome: 'Batata cozida',      porcao: 'porção',           porcaoG: 150, kcal: 69,  proteina: 1.5,  fonte: 'média TACO (52) e IBGE (86)' },
  'salada':           { nome: 'Salada',             porcao: 'pote sem molho',   porcaoG: 100, kcal: 25,  proteina: 1.2,  fonte: 'estimativa (folhas e legumes crus)' },

  // ---------- Sobremesa / bebida ----------
  'fruta':            { nome: 'Fruta',              porcao: 'unidade média',    porcaoG: 130, kcal: 55,  proteina: 0.6,  fonte: 'estimativa (média de frutas)' },
  'suco':             { nome: 'Suco',               porcao: 'copo 200 ml',      porcaoG: 200, kcal: 50,  proteina: 0.5,  fonte: 'estimativa (suco natural)', conferir: true },
};

/** kcal e proteína de uma quantidade em gramas. */
export function nutrientes(id, gramas) {
  const a = ALIMENTOS[id];
  if (!a) return null;
  return { kcal: (a.kcal * gramas) / 100, proteina: (a.proteina * gramas) / 100 };
}

# ============================================================
# scripts/gerar-taco.py — gera js/dados/taco.js a partir da TACO.
#
# Fonte dos dados: TACO 4ª ed. (NEPA/UNICAMP, 2011) — "É permitida a
# reprodução total ou parcial do material, desde que seja citada a fonte."
# Medidas caseiras: IBGE, POF 2008-2009, Tabela de Medidas Referidas.
# Extraídos do pacote npm "taco-br-mcp" (MIT), que processou os CSVs
# de github.com/brolesi/taco. O pacote é lido como TEXTO, nunca executado.
#
# Uso:  npm pack taco-br-mcp && tar -xzf taco-br-mcp-*.tgz
#       python3 scripts/gerar-taco.py package/dist/server.js js/dados/taco.js
# ============================================================
import re, json, sys

src = open(sys.argv[1], encoding='utf-8').read()

def dec(t):
    t = re.sub(r'\\u([0-9A-Fa-f]{4})', lambda m: chr(int(m.group(1), 16)), t)
    return re.sub(r'\\x([0-9A-Fa-f]{2})', lambda m: chr(int(m.group(1), 16)), t)

def valor(nut, chave):
    m = re.search(chave + r': (null|\{ trace: true \}|-?[\d.]+)', nut)
    if not m or m.group(1) == 'null':
        return None
    return 0 if m.group(1).startswith('{') else float(m.group(1))  # "traço" = 0

alimentos = []
for m in re.finditer(r'\{ id: (\d+), name: "((?:[^"\\]|\\.)*)", category: "((?:[^"\\]|\\.)*)".*?nutrients: \{(.*?)\} \}', src, re.S):
    nut = m.group(4)
    kcal = valor(nut, 'energy_kcal')
    if kcal is None:          # 6 itens sem energia na TACO: ficam de fora
        continue
    alimentos.append([int(m.group(1)), dec(m.group(2)), dec(m.group(3)), kcal,
                      valor(nut, 'protein_g') or 0, valor(nut, 'carbohydrate_g') or 0, valor(nut, 'lipids_g') or 0])

medidas = {}
casa = src[src.find('var household_default'):]
for m in re.finditer(r'\{ taco_id: (\d+), pof: \{.*?\}, measures: \[(.*?)\] \}', casa, re.S):
    ms = [[dec(x.group(1)), float(x.group(2))] for x in re.finditer(r'measure: "((?:[^"\\]|\\.)*)", grams: ([\d.]+)', m.group(2))]
    if ms:
        medidas[int(m.group(1))] = ms

categorias = sorted({a[2] for a in alimentos})
idx = {c: i for i, c in enumerate(categorias)}
linhas = [json.dumps([a[0], a[1], idx[a[2]], a[3], a[4], a[5], a[6]], ensure_ascii=False) for a in alimentos]

with open(sys.argv[2], 'w', encoding='utf-8') as f:
    f.write('// GERADO por scripts/gerar-taco.py — não edite à mão.\n')
    f.write('// Fonte: TACO 4ª ed. (NEPA/UNICAMP, 2011). Medidas: IBGE POF 2008-2009.\n')
    f.write('// Formato de cada alimento: [id, nome, categoria (índice), kcal, proteína g, carboidrato g, gordura g] por 100 g.\n\n')
    f.write('export const CATEGORIAS = ' + json.dumps(categorias, ensure_ascii=False) + ';\n\n')
    f.write('export const TACO = [\n  ' + ',\n  '.join(linhas) + ',\n];\n\n')
    f.write('/** Medidas caseiras (IBGE): { idTaco: [[medida, gramas], ...] } */\n')
    f.write('export const MEDIDAS = ' + json.dumps(medidas, ensure_ascii=False) + ';\n')
print(f'{len(alimentos)} alimentos, {len(medidas)} com medidas caseiras -> {sys.argv[2]}')

"""
gerar-mapa.py — transforma a ilustração base (frente + costas) no mapa do app.

Entrada: uma imagem quadrada, fundo liso escuro, músculos claros separados por
linhas escuras, NENHUM músculo destacado (gerada no Gemini, ver README).

Saída:
  img/mapa-base.webp        figura recortada (fundo transparente)
  js/dados/mapa-formas.js   contorno de cada grupo muscular (paths SVG)

Como funciona: cada "ilha" clara cercada por linha escura é um músculo.
O script acha as ilhas (componentes conexos), e a tabela GRUPOS abaixo diz
a que grupo cada ilha pertence (os números saem em rotulos.png, gerado com
--rotulos). Se trocar a imagem base, os números mudam: gere rotulos.png,
olhe e atualize a tabela.

Uso:
  python3 scripts/gerar-mapa.py caminho/base.jpg [--rotulos]
Requer: opencv-python, numpy, pillow.
"""
import sys, json
import numpy as np, cv2
from PIL import Image

LIMIAR = 55          # cinza acima disso = músculo/contorno; abaixo = fundo/linha
LARGURA_SAIDA = 720  # px da imagem final (cobre telas 3x com o mapa a 240 px)
AREA_MIN = 400

GRUPOS = {
    # ---- frente ----
    'ombros':      [13, 14, 15, 16],
    'peito':       [17, 18, 19, 20],
    'biceps':      [27, 28],
    'triceps':     [33, 34, 25, 26, 29, 30],
    'antebraco':   [53, 54, 55, 56, 69, 70, 75, 76, 57, 58, 63, 64, 67, 68],
    'abdomen':     [35, 36, 37, 38, 39, 40, 41, 45, 46, 47, 48, 49, 50,
                    59, 60, 61, 62, 71, 72, 73, 74],
    'quadriceps':  [80, 81, 85, 86, 87, 88, 89, 90, 95, 96, 103, 104],
    'adutores':    [91, 92],
    'panturrilha': [115, 116, 117, 118, 119, 120, 121, 122,
                    111, 112, 113, 114, 123, 124],
    # ---- costas ----
    'costas':      [3, 4, 21, 22, 23, 24, 31, 32],
    'lombar':      [51, 52, 65, 66],
    'gluteos':     [77, 78, 83, 84],
    'posterior':   [93, 94, 97, 98, 99, 100, 101, 102, 105, 106],
}


def main(caminho, rotulos=False):
    img = cv2.imread(caminho)
    cinza = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

    claro = (cinza > LIMIAR).astype(np.uint8)
    claro = cv2.morphologyEx(claro, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    n, lab, est, cen = cv2.connectedComponentsWithStats(claro, 8)

    if rotulos:
        cores = np.random.default_rng(1).integers(60, 255, (n, 3)).astype(np.uint8)
        saida = np.zeros_like(img)
        for i in range(1, n):
            if est[i, 4] < AREA_MIN: continue
            saida[lab == i] = cores[i]
            x, y = cen[i]
            cv2.putText(saida, str(i), (int(x) - 12, int(y) + 8), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (255, 255, 255), 2)
        cv2.imwrite('rotulos.png', saida)
        print('rotulos.png gerado')
        return

    # Corpo = tudo que o fundo não alcança (o contorno claro segura o preenchimento).
    fundo = (cinza <= LIMIAR).astype(np.uint8) * 255
    mascara = np.zeros((fundo.shape[0] + 2, fundo.shape[1] + 2), np.uint8)
    cv2.floodFill(fundo, mascara, (0, 0), 128)
    corpo = (fundo != 128).astype(np.uint8)
    corpo = cv2.dilate(corpo, np.ones((3, 3), np.uint8))

    ys, xs = np.nonzero(corpo)
    m = 12
    x0, x1 = max(xs.min() - m, 0), min(xs.max() + m, img.shape[1])
    y0, y1 = max(ys.min() - m, 0), min(ys.max() + m, img.shape[0])
    escala = LARGURA_SAIDA / (x1 - x0)
    alt = round((y1 - y0) * escala)

    # Imagem base com transparência (borda suave).
    alfa = cv2.GaussianBlur(corpo[y0:y1, x0:x1].astype(np.float32), (5, 5), 0)
    rgba = cv2.cvtColor(img[y0:y1, x0:x1], cv2.COLOR_BGR2RGBA)
    rgba[..., 3] = (alfa * 255).astype(np.uint8)
    rgba = cv2.resize(rgba, (LARGURA_SAIDA, alt), interpolation=cv2.INTER_AREA)
    Image.fromarray(rgba).save('img/mapa-base.webp', 'WEBP', quality=82, method=6)

    # Contorno de cada grupo.
    formas = {}
    usados = set()
    for grupo, ids in GRUPOS.items():
        partes = []
        for i in ids:
            if i in usados: raise SystemExit(f'ilha {i} em dois grupos')
            usados.add(i)
            ilha = (lab == i).astype(np.uint8)
            ilha = cv2.dilate(ilha, np.ones((5, 5), np.uint8))  # encosta na linha escura
            contornos, _ = cv2.findContours(ilha, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
            for c in contornos:
                c = cv2.approxPolyDP(c, 2.0, True).reshape(-1, 2)
                pts = [f'{(x - x0) * escala:.1f} {(y - y0) * escala:.1f}' for x, y in c]
                partes.append('M' + 'L'.join(pts) + 'Z')
        formas[grupo] = ''.join(partes)

    meio = round(((x1 - x0) / 2) * escala)
    js = (
        '// Gerado por scripts/gerar-mapa.py — não editar à mão.\n'
        f'export const MAPA_LARGURA = {LARGURA_SAIDA};\n'
        f'export const MAPA_ALTURA = {alt};\n'
        f'export const MAPA_MEIO = {meio};\n'
        f'export const FORMAS = {json.dumps(formas, ensure_ascii=False, indent=1)};\n'
    )
    open('js/dados/mapa-formas.js', 'w', encoding='utf-8').write(js)
    print(f'ok: {LARGURA_SAIDA}x{alt}, {len(formas)} grupos, {len(js)//1024} KB de formas')


if __name__ == '__main__':
    main(sys.argv[1], '--rotulos' in sys.argv)

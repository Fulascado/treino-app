# Treino em Casa — v0.1 (Modo Treino)

App pessoal de treino em casa com baixo atrito. HTML + CSS + JavaScript puro (módulos ES), sem build.

## Rodar no computador

Módulos ES **não funcionam** abrindo o `index.html` com duplo clique (`file://`). Use um servidor local:

- VS Code → extensão **Live Server** → botão "Go Live", ou
- terminal: `npx serve .` (ou `python -m http.server`)

## Publicar e usar no celular (Fase 0)

Wake Lock, `crypto.randomUUID` e (futuramente) PWA exigem **HTTPS**. Pelo IP da rede local (`http://192.168...`) esses recursos não funcionam, então publique no GitHub Pages:

```bash
git init
git add .
git commit -m "v0.1 - modo treino minimo"
git branch -M main
git remote add origin https://github.com/SEU_USUARIO/treino-app.git
git push -u origin main
```

No GitHub: **Settings → Pages → Source: Deploy from a branch → main / (root)**.
Em cerca de 1 minuto o app fica em `https://SEU_USUARIO.github.io/treino-app/`.

No S23 (Chrome): abra o link → menu ⋮ → **Adicionar à tela inicial**.

## Depurar no celular

Ative a Depuração USB no S23, conecte no PC e abra `chrome://inspect` no Chrome do computador. Você vê o console e o DOM do celular.

Backup dos dados (no console): `__treino.exportar()`

## Estrutura

| Arquivo | Responsabilidade |
|---|---|
| `js/main.js` | Ponto de partida: registra as telas e liga o roteador |
| `js/router.js` | Navegação por hash (`#/inicio`, `#/treinos/normal`) |
| `js/ui.js` | `el()` para montar elementos com segurança + formatadores |
| `js/telas/*.js` | Uma tela por arquivo: início, treinos, histórico, ajustes |
| `js/player.js` | Modo Treino (tela cheia), feedback e recompensa |
| `js/exercicios.js` | Catálogo: como fazer cada exercício + categoria, equipamento, impacto, versão fácil e substitutos |
| `js/workouts.js` | Treinos editáveis + adaptação ao perfil de treino + roteiro linear |
| `js/anilhas.js` | Quais anilhas colocar em cada lado do halter |
| `js/timer.js` | Motor que toca o roteiro (baseado em horário de término) |
| `js/voice.js` / `js/falas.js` | Como fala (MP3 ou voz do celular) / o que fala |
| `js/wakelock.js` | Mantém a tela acesa durante o treino |
| `js/metabolismo.js` | Gasto do treino (METs) e metas de calorias/proteína |
| `js/alimentos.js` | Catálogo de alimentos por porção caseira (TACO/rótulos) |
| `js/refeicoes.js` | Suas refeições prontas, estimativas rápidas e cálculos |
| `js/coach.js` | O coach: regras e fila de prioridade das mensagens (puro, testado no validar) |
| `js/dados/mapa-formas.js` | Contorno de cada grupo muscular do mapa (gerado por `scripts/gerar-mapa.py`) |
| `img/mapa-base.webp` | Ilustração do corpo (frente e costas), recortada, base do mapa muscular |
| `js/spotify.js` | Login no Spotify (PKCE, sem segredo) e comandos (play, pausa, volume, playlists) |
| `js/musica.js` | A trilha do treino: o que a música faz em cada fase (testado no validar) |
| `js/gamificacao.js` | Fala secreta, missão da semana, diário do hábito, títulos e retrospectiva (puro, testado no validar) |
| `js/tema.js` | Cores do app (Ajustes › Cor do app) |
| `js/conquistas.js` | Sequência de semanas, progresso de carga e marcos silenciosos (puro, testado no validar) |
| `js/mapa.js` | Mapa muscular em SVG (exercício e semana) |
| `js/progressao.js` | Sugestão de carga a partir do Pesado/Ok/Fácil |
| `sw.js` + `manifest.json` | PWA: instala como app e funciona offline |
| `js/calibracao.js` | Gasto real medido pelo seu peso + o que você comeu |
| `js/resumo.js` | Junta dados e cálculos: todas as telas mostram os mesmos números |
| `scripts/validar.mjs` | Confere os dados (alimentos, refeições, treinos, anilhas) |
| `js/catalogo.js` | Todos os alimentos (seus, básicos e TACO) + busca offline |
| `js/dados/taco.js` | TACO completa, gerada por `scripts/gerar-taco.py` |
| `js/store.js` | **Único** ponto de acesso aos dados (localStorage hoje) |
| `audio/sargento/` | MP3s do sargento + `ROTEIRO.md` com as frases (voz ElevenLabs: *Victor Power - Wise, Dramatic and Deep*) |

## Publicando uma nova versão (importante com o PWA)

1. Mude `VERSAO` no topo do `sw.js` (ex.: `v0.7.0` → `v0.7.1`).
2. Se criou um arquivo novo em `js/`, adicione-o à lista `ESQUELETO` do `sw.js`.
3. Commit + push. O código é buscado na rede primeiro, então o celular pega a versão nova na próxima abertura com internet.

## Validar os dados antes de publicar

```bash
npm run validar      # ou: node scripts/validar.mjs
```
Confere: alimentos com fonte e valores fisicamente possíveis, refeições e treinos apontando para itens que existem, cargas montáveis com as suas anilhas e metas razoáveis para perfis variados.

## De onde vêm os números

| Dado | Fonte |
|---|---|
| Gasto basal | Mifflin-St Jeor (a equação mais confiável em revisões sistemáticas, inclusive na obesidade) |
| Rotina | Fatores de atividade (PAL) da FAO/OMS/ONU: sedentário 1,40–1,69 |
| Treino | METs do Compendium of Physical Activities 2024, em gasto **líquido** (acima do repouso) |
| Proteína | 1,6 g/kg do peso de referência (limitado ao IMC 30) |
| Alimentos | TACO 4ª ed. (NEPA/UNICAMP, 2011), ~590 alimentos por 100 g; básicos curados com TACO e IBGE |
| Medidas caseiras | IBGE, POF 2008-2009, Tabela de Medidas Referidas (via mapeamento do projeto taco-br-mcp, MIT) |
| Gasto real | Calibração: média do que você comeu + tendência do peso em 4 semanas |

## Créditos dos dados

- **TACO** — Tabela Brasileira de Composição de Alimentos, 4ª ed. revisada e ampliada. NEPA/UNICAMP, 2011. A publicação permite a reprodução desde que a fonte seja citada.
- **IBGE** — Pesquisa de Orçamentos Familiares 2008-2009: Tabela de Medidas Referidas para os Alimentos Consumidos no Brasil.
- Dados processados extraídos do pacote [taco-br-mcp](https://github.com/ianhudsonai/taco-br-mcp) (MIT), a partir de [brolesi/taco](https://github.com/brolesi/taco).

## Mapa muscular (ilustração)

A figura base foi gerada no Gemini (Nano Banana): frente e costas, nenhum músculo destacado,
fundo liso `#1a1d24`, sem texto. O app não usa a imagem "acesa": ele desenha por cima o contorno
de cada grupo e acende com brilho conforme o treino.

Para trocar a ilustração:
1. `python3 scripts/gerar-mapa.py nova.jpg --rotulos` → abre `rotulos.png` com o número de cada músculo.
2. Atualize a tabela `GRUPOS` no script com os números novos.
3. `python3 scripts/gerar-mapa.py nova.jpg` → gera `img/mapa-base.webp` e `js/dados/mapa-formas.js`.
4. Como imagens ficam em cache permanente, **mude o nome do arquivo** (ex.: `mapa-base-2.webp`) ou a `VERSAO` do `sw.js`.

## Música (Spotify) — v0.13

Opcional, em **Ajustes › Música**. Exige Spotify Premium e um app seu no painel do Spotify
(modo de desenvolvimento, uso pessoal). **Nada fica no código**: o Client ID é colado em Ajustes
(fica nas configurações do celular) e o acesso (token) fica numa chave separada do localStorage,
**fora do backup**. Não usamos o *Client secret* (login PKCE).

Redirect URI a cadastrar no painel: `https://fulascado.github.io/treino-app/`

Quem toca é o app do Spotify no celular; o treino só manda comandos (~0,5–1 s de atraso).
Se o Spotify não responder, o treino segue normal e um aviso aparece no fim.

## Próximos passos (roadmap)

| Ideia | Situação |
|---|---|
| Patentes do Sargento (Recruta → Soldado → Cabo → Sargento…, com falas novas por patente) | 🔜 planejado |
| Gráfico peso × calorias (dentro do cartão de peso, no Histórico) | 💡 ideia |
| Custo das refeições (preço por kg editável, custo do dia, marmita × pedir fora) | ⏸ desligado por enquanto |
| Batimentos por Bluetooth (cinta cardíaca) | 💡 só se um dia houver o aparelho |
| Migração para IndexedDB + push (Cloudflare) | 💡 ideia |

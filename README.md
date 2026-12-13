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
| `js/workouts.js` | Dados dos treinos + transformação em roteiro linear |
| `js/timer.js` | Motor que toca o roteiro (baseado em horário de término, sem drift) |
| `js/voice.js` | Fala pt-BR e bipes |
| `js/wakelock.js` | Mantém a tela acesa durante o treino |
| `js/store.js` | **Único** ponto de acesso aos dados (localStorage hoje) |
| `js/main.js` | Liga tudo à tela; único arquivo que mexe no DOM |

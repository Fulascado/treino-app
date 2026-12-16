// ============================================================
// main.js — ponto de partida: registra as telas e liga o roteador.
// Cada tela mora no seu próprio arquivo em js/telas/.
// ============================================================

import { registrarTela, navegar } from './router.js';
import { renderInicio } from './telas/inicio.js';
import { renderTreinos } from './telas/treinos.js';
import { renderHistorico } from './telas/historico.js';
import { renderAjustes } from './telas/ajustes.js';
import { renderRefeicoes } from './telas/refeicoes.js';
import { exportarJSON, lerRefeicoesProntas, lerAlimentosPersonalizados, lerTreinosSalvos } from './store.js';
import { definirRefeicoes } from './refeicoes.js';
import { definirTreinos, definirOpcoesRoteiro } from './workouts.js';
import { definirPersonalizados } from './catalogo.js';
import { mostrarToast } from './ui.js';
import { concluirLoginSeHouver } from './spotify.js';
import { aplicarTema } from './tema.js';
import { lerConfig } from './store.js';

// Entrega aos módulos de cálculo o que está salvo (refeições e alimentos seus).
// Isso precisa vir ANTES de desenhar qualquer tela.
definirRefeicoes(lerRefeicoesProntas());
definirPersonalizados(lerAlimentosPersonalizados());
definirTreinos(lerTreinosSalvos());

registrarTela('inicio', renderInicio);
registrarTela('treinos', renderTreinos);
registrarTela('historico', renderHistorico);
registrarTela('ajustes', renderAjustes);
registrarTela('refeicoes', renderRefeicoes);

aplicarTema(lerConfig().tema);
definirOpcoesRoteiro({ respiroAquecimento: lerConfig().treino?.respiroAquecimento ?? 10 });

// Volta do login do Spotify (?code=...): limpa a URL antes de desenhar.
const retornoSpotify = concluirLoginSeHouver();

navegar();

retornoSpotify.then((r) => {
  if (!r) return;
  mostrarToast(r.ok ? '🎵 Spotify conectado ✓' : `⚠️ ${r.erro}`, { duracao: 6000 });
  navegar(); // redesenha Ajustes já conectado
});

// Falha ao salvar (armazenamento cheio etc.): avisa em vez de falhar calado.
window.addEventListener('store:erro', (e) => mostrarToast(`⚠️ ${e.detail}`, { duracao: 8000 }));

// PWA: registra o service worker (funciona offline e instala como app).
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch((erro) => console.warn('Service worker:', erro));
}

// Atalho de desenvolvimento: no console, rode  __treino.exportar()
window.__treino = { exportar: () => console.log(exportarJSON()) };

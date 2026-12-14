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
import { exportarJSON } from './store.js';

registrarTela('inicio', renderInicio);
registrarTela('treinos', renderTreinos);
registrarTela('historico', renderHistorico);
registrarTela('ajustes', renderAjustes);
registrarTela('refeicoes', renderRefeicoes);

navegar();

// Atalho de desenvolvimento: no console, rode  __treino.exportar()
window.__treino = { exportar: () => console.log(exportarJSON()) };

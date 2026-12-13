// ============================================================
// main.js — "cola" entre dados, motor, áudio e tela.
// É o único arquivo que mexe no DOM.
// ============================================================

import { TREINO_MINIMO, montarRoteiro, duracaoTotal } from './workouts.js';
import { criarPlayer } from './timer.js';
import { iniciarAudio, falar, bipe, definirPerfilVoz, precarregarAudios } from './voice.js';
import { PERFIS_VOZ, fala, arquivosDoTreino } from './falas.js';
import { manterTelaLigada, liberarTela } from './wakelock.js';
import { salvarRegistroTreino, treinosDaSemana, metaSemanal, exportarJSON, lerConfig, salvarConfig } from './store.js';

const ROTEIRO = montarRoteiro(TREINO_MINIMO);
const TOTAL_SEG = duracaoTotal(ROTEIRO);
const MINIMO_PARA_CONTAR = 5 * 60; // o "contrato dos 5 minutos"

const ROTULOS = { aquecimento: 'Aquecimento', transicao: 'Prepare-se', trabalho: 'Vai!' };

const RECOMPENSAS = [
  'Banho quente, janta tranquila. O resto da noite é seu.',
  'Você trocou o piloto automático por 14 minutos seus. Descansa.',
  'Mais um tijolo no shape de 2027. Agora é descanso de verdade.',
  'Feito é melhor que perfeito. Aproveita a noite.',
];

const $ = (id) => document.getElementById(id);

// ---------------- Estado da sessão ----------------
let player = null;
let sessao = null;          // { duracaoSeg, completo } até o feedback
let avisouCincoMin = false;
let modoVoz = PERFIS_VOZ[lerConfig().modoVoz] ? lerConfig().modoVoz : 'sargento';

// Atalho: frase sorteada do perfil atual.
const f = (evento, ...args) => fala(modoVoz, evento, ...args);

// ---------------- Navegação entre telas ----------------
function mostrarTela(nome) {
  for (const t of ['inicio', 'treino', 'fim', 'recompensa']) {
    $(`tela-${t}`).hidden = t !== nome;
  }
  document.body.dataset.fase = nome;
}

const formatarTempo = (seg) => `${Math.floor(seg / 60)}:${String(Math.floor(seg % 60)).padStart(2, '0')}`;

// ---------------- Tela de chegada ----------------
function atualizarInicio() {
  const feitos = treinosDaSemana().length;
  const meta = metaSemanal();

  $('anel-valor').textContent = `${feitos}/${meta}`;
  const circunferencia = 2 * Math.PI * 52;
  const anel = $('anel-progresso');
  anel.style.strokeDasharray = circunferencia;
  anel.style.strokeDashoffset = circunferencia * (1 - Math.min(feitos / meta, 1));

  const hora = new Date().getHours();
  $('saudacao').textContent = hora < 12 ? 'Bom dia.' : hora < 18 ? 'Boa tarde.' : 'Boa noite.';
  $('btn-iniciar').textContent = `▶ Só ${Math.round(TOTAL_SEG / 60)} minutos`;
  aplicarVoz();
}

// ---------------- Personalidade da voz ----------------
function aplicarVoz() {
  definirPerfilVoz(PERFIS_VOZ[modoVoz]);
  $('btn-voz').textContent = `Voz: ${PERFIS_VOZ[modoVoz].rotulo}`;
}

$('btn-voz').addEventListener('click', () => {
  const modos = Object.keys(PERFIS_VOZ);
  modoVoz = modos[(modos.indexOf(modoVoz) + 1) % modos.length];
  salvarConfig({ modoVoz });
  aplicarVoz();
  iniciarAudio();                         // o clique libera o áudio
  falar(f('teste'), { interromper: true }); // amostra da voz escolhida
});

$('btn-iniciar').addEventListener('click', async () => {
  iniciarAudio();                 // precisa acontecer dentro do toque
  precarregarAudios(arquivosDoTreino(modoVoz, TREINO_MINIMO));
  await manterTelaLigada();
  avisouCincoMin = false;
  mostrarTela('treino');

  player = criarPlayer(ROTEIRO, {
    aoMudarEtapa,
    aoTick,
    aoFinalizar: () => finalizar(true),
  });
  player.iniciar();
});

// ---------------- Modo Treino ----------------
function aoMudarEtapa(etapa) {
  document.body.dataset.fase = etapa.tipo;   // CSS troca as cores
  const ex = etapa.exercicio;

  $('rotulo-fase').textContent = ROTULOS[etapa.tipo];
  $('rotulo-volta').textContent = etapa.volta ? `Volta ${etapa.volta}/${etapa.totalVoltas}` : '';
  $('nome-exercicio').textContent = ex.nome;
  $('dica-exercicio').textContent = ex.dica ?? '';
  $('proximo').textContent = etapa.proximo ? `Depois: ${etapa.proximo.nome}` : 'Última!';

  // Áudio: você não precisa olhar a tela.
  if (etapa.tipo === 'aquecimento') {
    falar(f('aquecimento', ex.nome, etapa.segundos), { interromper: true });
  } else if (etapa.tipo === 'transicao') {
    // Início de volta: anuncia a volta e, na fila, o exercício.
    if (etapa.inicioDaVolta) {
      falar(f('volta', etapa.volta, etapa.totalVoltas), { interromper: true });
      falar(f('preparar', ex.nome));
    } else {
      falar(f('preparar', ex.nome), { interromper: true });
    }
  } else if (etapa.tipo === 'trabalho') {
    bipe(1320, 0.3);
    falar(f('vai'), { interromper: true });
  }
}

function aoTick(restante, etapa, decorrido) {
  $('contador').textContent = restante;
  $('barra-progresso').style.width = `${(decorrido / TOTAL_SEG) * 100}%`;

  if (restante >= 1 && restante <= 3) bipe(660, 0.1);
  if (etapa.tipo === 'trabalho' && restante === Math.floor(etapa.segundos / 2)) falar(f('metade'));

  if (!avisouCincoMin && decorrido >= MINIMO_PARA_CONTAR) {
    avisouCincoMin = true;
    falar(f('cincoMin'));
  }

  $('btn-encerrar').textContent = decorrido >= MINIMO_PARA_CONTAR
    ? 'Encerrar (já conta ✓)'
    : `Parar (conta em ${formatarTempo(MINIMO_PARA_CONTAR - decorrido)})`;
}

// Tocar em QUALQUER lugar pausa/continua (alvo gigante, sem mirar).
$('tela-treino').addEventListener('click', (evento) => {
  if (evento.target.closest('button') || !player) return;

  if (player.pausado) {
    player.retomar();
    $('overlay-pausa').hidden = true;
  } else {
    player.pausar();
    $('overlay-pausa').hidden = false;
    falar(f('pausa'), { interromper: true });
  }
});

$('btn-encerrar').addEventListener('click', () => finalizar(false));

function finalizar(completo) {
  if (!player) return;
  const decorrido = player.decorrido();
  player.parar();
  player = null;
  liberarTela();
  $('overlay-pausa').hidden = true;

  if (decorrido < MINIMO_PARA_CONTAR) {
    falar(f('parouCedo'), { interromper: true });
    atualizarInicio();
    mostrarTela('inicio');
    return;
  }

  sessao = { duracaoSeg: Math.round(decorrido), completo };
  falar(f(completo ? 'fim' : 'encerrou'), { interromper: true });
  mostrarTela('fim');
}

// ---------------- Feedback de 1 toque ----------------
document.querySelectorAll('.btn-sensacao').forEach((botao) => {
  botao.addEventListener('click', () => {
    salvarRegistroTreino({
      modeloId: TREINO_MINIMO.id,
      nivel: TREINO_MINIMO.nivel,
      ...sessao,
      sensacao: botao.dataset.sensacao,
    });
    mostrarRecompensa();
  });
});

// ---------------- Recompensa ----------------
function mostrarRecompensa() {
  const feitos = treinosDaSemana().length;
  const meta = metaSemanal();
  const faltam = meta - feitos;

  $('msg-recompensa').textContent = RECOMPENSAS[Math.floor(Math.random() * RECOMPENSAS.length)];
  $('resumo-semana').textContent = faltam <= 0
    ? `Meta da semana batida: ${feitos}/${meta} 🎉`
    : `${feitos}/${meta} na semana — ${faltam === 1 ? 'falta 1' : `faltam ${faltam}`}.`;

  mostrarTela('recompensa');
}

$('btn-voltar').addEventListener('click', () => {
  atualizarInicio();
  mostrarTela('inicio');
});

// ---------------- Início ----------------
atualizarInicio();

// Atalho de desenvolvimento: no console, rode  __treino.exportar()
window.__treino = { exportar: () => console.log(exportarJSON()) };

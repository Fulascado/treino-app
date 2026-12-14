// ============================================================
// player.js — o MODO TREINO (tela cheia), o feedback de 1 toque
// e a recompensa. Recebe qualquer treino de workouts.js.
// ============================================================

import { montarRoteiro, duracaoTotal } from './workouts.js';
import { kcalProporcional } from './metabolismo.js';
import { criarPlayer } from './timer.js';
import { iniciarAudio, falar, bipe, definirPerfilVoz, definirBipes, precarregarAudios } from './voice.js';
import { manterTelaLigada, liberarTela } from './wakelock.js';
import { PERFIS_VOZ, fala, arquivosDoTreino } from './falas.js';
import { salvarRegistroTreino, treinosDaSemana, metaSemanal, lerConfig } from './store.js';
import { mostrarSecao, irPara } from './router.js';
import { $, preencher, formatarTempo, fecharToast } from './ui.js';
import { cartaoSugestao } from './telas/sugestao.js';

const MINIMO_PARA_CONTAR = 5 * 60; // o "contrato dos 5 minutos"
const CIRC_ETAPA = 2 * Math.PI * 54; // circunferência do anel do contador
const ROTULOS = { aquecimento: 'Aquecimento', transicao: 'Prepare-se', trabalho: 'Vai!' };

const RECOMPENSAS = [
  'Banho quente, janta tranquila. O resto da noite é seu.',
  'Você trocou o piloto automático por um tempo seu. Descansa.',
  'Mais um tijolo no shape de 2027. Agora é descanso de verdade.',
  'Feito é melhor que perfeito. Aproveita a noite.',
];

// ---------------- Estado da sessão ----------------
let player = null;
let treinoAtual = null;
let totalSeg = 0;
let sessao = null;
let avisouCincoMin = false;
let modoVoz = 'sargento';
let energiaAtual = null;

const f = (evento, ...args) => fala(modoVoz, evento, ...args);

// ---------------- Início ----------------

export function iniciarTreino(treino, { energia = null } = {}) {
  treinoAtual = treino;
  energiaAtual = energia;
  const roteiro = montarRoteiro(treino);
  totalSeg = duracaoTotal(roteiro);

  const config = lerConfig();
  modoVoz = PERFIS_VOZ[config.modoVoz] ? config.modoVoz : 'sargento';
  definirPerfilVoz(PERFIS_VOZ[modoVoz]);
  definirBipes(config.bipes);

  iniciarAudio();                         // dentro do toque do usuário
  precarregarAudios(arquivosDoTreino(modoVoz, treino));
  manterTelaLigada();                     // sem await: a tela aparece na hora

  avisouCincoMin = false;
  fecharToast(); // nenhum aviso pode cobrir o botão de parar
  $('overlay-pausa').hidden = true;
  mostrarSecao('treino');

  player = criarPlayer(roteiro, { aoMudarEtapa, aoTick, aoFinalizar: () => finalizar(true) });
  player.iniciar();
}

// ---------------- Durante o treino ----------------

function aoMudarEtapa(etapa) {
  document.body.dataset.fase = etapa.tipo;
  const ex = etapa.exercicio;

  $('rotulo-fase').textContent = ROTULOS[etapa.tipo];
  $('rotulo-volta').textContent = etapa.volta ? `Volta ${etapa.volta}/${etapa.totalVoltas}` : '';
  $('nome-exercicio').textContent = ex.nome;
  $('dica-exercicio').textContent = ex.dica ?? '';
  $('proximo').textContent = etapa.proximo ? `Depois: ${etapa.proximo.nome}` : 'Última!';

  // Anel cheio no início da etapa, SEM animar a volta (senão ele
  // "rebobinaria" visivelmente de vazio para cheio).
  const anel = $('anel-etapa');
  anel.style.transition = 'none';
  anel.style.strokeDashoffset = '0';
  anel.getBoundingClientRect(); // força o navegador a aplicar agora
  anel.style.transition = '';

  if (etapa.tipo === 'aquecimento') {
    falar(f('aquecimento', ex.nome, etapa.segundos), { interromper: true });
  } else if (etapa.tipo === 'transicao') {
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
  // O anel esvazia junto com o tempo da etapa (transição de 1s no CSS).
  $('anel-etapa').style.strokeDashoffset = String(CIRC_ETAPA * (1 - (restante - 1) / etapa.segundos));
  $('barra-progresso').style.width = `${(decorrido / totalSeg) * 100}%`;

  if (restante >= 1 && restante <= 3) bipe(660, 0.1);
  if (etapa.tipo === 'trabalho' && restante === Math.floor(etapa.segundos / 2)) falar(f('metade'));

  if (!avisouCincoMin && decorrido >= MINIMO_PARA_CONTAR) {
    avisouCincoMin = true;
    falar(f('cincoMin'));
  }

  $('texto-encerrar').textContent = decorrido >= MINIMO_PARA_CONTAR
    ? 'Segure para encerrar (já conta ✓)'
    : `Segure para parar (conta em ${formatarTempo(MINIMO_PARA_CONTAR - decorrido)})`;
}

// Tocar em QUALQUER lugar pausa/continua.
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

// ---------------- Segurar para parar ----------------
// Um toque acidental não pode jogar fora o treino: é preciso SEGURAR
// o botão por 1 segundo (um preenchimento mostra o progresso).
const SEGURAR_MS = 1000;
let timerSegurar = null;
const btnEncerrar = $('btn-encerrar');

function comecarSegurar(e) {
  e.preventDefault();
  btnEncerrar.classList.add('segurando');
  timerSegurar = setTimeout(() => { cancelarSegurar(); finalizar(false); }, SEGURAR_MS);
}
function cancelarSegurar() {
  clearTimeout(timerSegurar);
  btnEncerrar.classList.remove('segurando');
}
btnEncerrar.addEventListener('pointerdown', comecarSegurar);
['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => btnEncerrar.addEventListener(ev, cancelarSegurar));
btnEncerrar.addEventListener('contextmenu', (e) => e.preventDefault()); // long-press do Android
// Teclado/leitor de tela (sem ponteiro): Enter/Espaço continuam funcionando.
btnEncerrar.addEventListener('click', (e) => { if (e.detail === 0) finalizar(false); });

function finalizar(completo) {
  if (!player) return;
  const decorrido = player.decorrido();
  player.parar();
  player = null;
  liberarTela();
  $('overlay-pausa').hidden = true;

  if (decorrido < MINIMO_PARA_CONTAR) {
    falar(f('parouCedo'), { interromper: true });
    irPara('inicio');
    return;
  }

  sessao = {
    duracaoSeg: Math.round(decorrido),
    completo,
    kcal: kcalProporcional(treinoAtual, lerConfig().perfil, decorrido, totalSeg),
  };
  falar(f(completo ? 'fim' : 'encerrou'), { interromper: true });
  mostrarSecao('fim');
}

// ---------------- Feedback e recompensa ----------------

document.querySelectorAll('.btn-sensacao').forEach((botao) => {
  botao.addEventListener('click', () => {
    salvarRegistroTreino({
      modeloId: treinoAtual.id,
      nivel: treinoAtual.nivel,
      nome: treinoAtual.nome,
      exercicios: treinoAtual.circuito.exercicios.map((e) => e.id),
      energia: energiaAtual,
      cargaHalterKg: lerConfig().cargaHalterKg,
      ...sessao,
      sensacao: botao.dataset.sensacao,
    });
    mostrarRecompensa();
  });
});

function mostrarRecompensa() {
  const feitos = treinosDaSemana().length;
  const meta = metaSemanal();
  const faltam = meta - feitos;

  $('msg-recompensa').textContent = RECOMPENSAS[Math.floor(Math.random() * RECOMPENSAS.length)];
  $('kcal-recompensa').textContent = sessao.kcal ? `🔥 ~${sessao.kcal} kcal gastas` : '';
  $('resumo-semana').textContent = faltam <= 0
    ? `Meta da semana batida: ${feitos}/${meta} 🎉`
    : `${feitos}/${meta} na semana — ${faltam === 1 ? 'falta 1' : `faltam ${faltam}`}.`;

  desenharSugestao();
  mostrarSecao('recompensa');
}

function desenharSugestao() {
  preencher($('sugestao-recompensa'), cartaoSugestao(desenharSugestao));
}

$('btn-voltar').addEventListener('click', () => irPara('inicio'));

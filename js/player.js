// ============================================================
// player.js — o MODO TREINO (tela cheia), o feedback de 1 toque
// e a recompensa. Recebe qualquer treino de workouts.js.
// ============================================================

import { montarRoteiro, duracaoTotal, embaralharCircuito } from './workouts.js';
import { kcalProporcional } from './metabolismo.js';
import { criarPlayer } from './timer.js';
import { iniciarAudio, falar, bipe, definirPerfilVoz, definirBipes, precarregarAudios } from './voice.js';
import { manterTelaLigada, liberarTela } from './wakelock.js';
import { PERFIS_VOZ, fala, arquivosDoTreino } from './falas.js';
import { salvarRegistroTreino, treinosDaSemana, metaSemanal, lerConfig, todosOsTreinos, salvarConfig, chaveDia } from './store.js';
import { noitesTrocadas, titulosNovos, sortearSecreta, SECRETAS } from './gamificacao.js';
import { missaoAtual } from './resumo.js';
import { semanasSeguidas, marcoAtingido } from './conquistas.js';
import { mostrarSecao, irPara } from './router.js';
import { $, el, preencher, formatarTempo, fecharToast, mostrarToast } from './ui.js';
import { criarControleMusica } from './musica.js';
import { cartaoSugestao } from './telas/sugestao.js';

const MINIMO_PARA_CONTAR = 5 * 60; // o "contrato dos 5 minutos"
const CIRC_ETAPA = 2 * Math.PI * 54; // circunferência do anel do contador
const ROTULOS = { preparo: 'Prepare-se', aquecimento: 'Aquecimento', transicao: 'A seguir', trabalho: 'Vai!' };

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
let musica = null;      // trilha do Spotify (v0.13); nunca bloqueia o treino
let avisoMusica = null;
let extras = 0;          // quantas vezes você pediu +15 s neste treino
const MAIS_FOLEGO = 15;
const LIMITE_EXTRAS_ETAPA = 2; // no máximo +30 s por descanso
let extrasNaEtapa = 0;

const f = (evento, ...args) => fala(modoVoz, evento, ...args);

// ---------------- Início ----------------

export function iniciarTreino(treinoBase, { energia = null } = {}) {
  const config = lerConfig();
  // Ordem sorteada a cada play (se ligado em Ajustes › Seu treino).
  const treino = config.treino?.embaralhar ? embaralharCircuito(treinoBase) : treinoBase;
  treinoAtual = treino;
  energiaAtual = energia;
  const roteiro = montarRoteiro(treino, { respiroAquecimento: config.treino?.respiroAquecimento ?? 10 });
  totalSeg = duracaoTotal(roteiro);

  modoVoz = PERFIS_VOZ[config.modoVoz] ? config.modoVoz : 'sargento';
  definirPerfilVoz(PERFIS_VOZ[modoVoz]);
  definirBipes(config.bipes);

  iniciarAudio();                         // dentro do toque do usuário
  precarregarAudios(arquivosDoTreino(modoVoz, treino));
  manterTelaLigada();                     // sem await: a tela aparece na hora

  avisouCincoMin = false;
  fecharToast(); // nenhum aviso pode cobrir o botão de parar
  $('selo-conta').hidden = true;
  $('overlay-pausa').hidden = true;
  mostrarSecao('treino');

  // Avisos da música só aparecem DEPOIS (no fim): na tela de treino nada cobre o botão de parar.
  extras = 0;
  musica = criarControleMusica(config.musica, { aviso: (texto) => { avisoMusica = texto; } });
  avisoMusica = null;
  musica.inicio(totalSeg);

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
  // Carga em destaque (só no descanso/preparo: é quando você monta ou pega o peso).
  $('carga-exercicio').textContent = etapa.tipo !== 'trabalho' ? textoCarga(ex) : '';
  musica?.etapa(etapa);
  extrasNaEtapa = 0;
  $('btn-mais15').hidden = etapa.tipo !== 'transicao';
  $('btn-mais15').disabled = false;
  $('btn-mais15').textContent = '＋15 s de fôlego';

  // Anel cheio no início da etapa, SEM animar a volta (senão ele
  // "rebobinaria" visivelmente de vazio para cheio).
  const anel = $('anel-etapa');
  anel.style.transition = 'none';
  anel.style.strokeDashoffset = '0';
  anel.getBoundingClientRect(); // força o navegador a aplicar agora
  anel.style.transition = '';

  if (etapa.tipo === 'preparo') {
    falar(f(energiaAtual === 'baixa' ? 'inicioBaixa' : 'inicio'), { interromper: true });
  } else if (etapa.tipo === 'aquecimento') {
    if (etapa.anunciado) {
      // Já foi anunciado no respiro: agora é só o "Vai!".
      bipe(1320, 0.3);
      vibrar(200);
      falar(f('vai'), { interromper: true });
    } else {
      falar(f('aquecimento', ex.nome), { interromper: true });
    }
  } else if (etapa.tipo === 'transicao') {
    if (etapa.aquecimento) {
      falar(f('aquecimento', ex.nome), { interromper: true });
    } else if (etapa.inicioDaVolta) {
      falar(f('volta', etapa.volta, etapa.totalVoltas), { interromper: true });
      falar(f('preparar', ex.nome));
    } else {
      falar(f('preparar', ex.nome), { interromper: true });
    }
  } else if (etapa.tipo === 'trabalho') {
    bipe(1320, 0.3);
    vibrar(200);
    falar(f('vai'), { interromper: true });
  }
}

function aoTick(restante, etapa, decorrido, duracao = etapa.segundos) {
  $('contador').textContent = restante;
  // O anel esvazia junto com o tempo da etapa (transição de 1s no CSS).
  $('anel-etapa').style.strokeDashoffset = String(CIRC_ETAPA * (1 - (restante - 1) / duracao));
  $('barra-progresso').style.width = `${(decorrido / totalSeg) * 100}%`;
  musica?.tick(restante, etapa, decorrido);

  if (restante >= 1 && restante <= 3) { bipe(660, 0.1); vibrar(40); }
  if (etapa.tipo === 'trabalho' && restante === Math.floor(etapa.segundos / 2)) falar(f('metade'));

  if (!avisouCincoMin && decorrido >= MINIMO_PARA_CONTAR) {
    avisouCincoMin = true;
    falar(f('cincoMin'));
    // O "contrato" foi cumprido: dali em diante, cada minuto é bônus.
    $('selo-conta').hidden = false;
    bipe(880, 0.12); setTimeout(() => bipe(1175, 0.18), 140);
  }

  $('texto-encerrar').textContent = decorrido >= MINIMO_PARA_CONTAR
    ? 'Segure para encerrar (já conta ✓)'
    : `Segure para parar (conta em ${formatarTempo(MINIMO_PARA_CONTAR - decorrido)})`;
}

// ---------------- +15 s de fôlego (só no descanso) ----------------
// Um toque estica o descanso sem pausar o treino. O app anota quantas vezes
// você pediu: muitas vezes no mesmo treino = o coach sugere algo mais leve.
$('btn-mais15').addEventListener('click', () => {
  if (!player || player.pausado || extrasNaEtapa >= LIMITE_EXTRAS_ETAPA) return;
  extrasNaEtapa++;
  extras++;
  totalSeg += MAIS_FOLEGO;
  player.estender(MAIS_FOLEGO);
  vibrar(30);
  falar(f('mais15'), { interromper: true });
  $('btn-mais15').disabled = extrasNaEtapa >= LIMITE_EXTRAS_ETAPA;
  $('btn-mais15').textContent = extrasNaEtapa >= LIMITE_EXTRAS_ETAPA ? 'Respira… já vai' : '＋15 s de fôlego';
});

// Tocar em QUALQUER lugar pausa/continua.
$('tela-treino').addEventListener('click', (evento) => {
  if (evento.target.closest('button') || !player) return;
  if (player.pausado) {
    player.retomar();
    $('overlay-pausa').hidden = true;
    musica?.pausa(false);
  } else {
    player.pausar();
    $('overlay-pausa').hidden = false;
    musica?.pausa(true);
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
  musica?.fim(completo && decorrido >= MINIMO_PARA_CONTAR);
  musica = null;
  if (avisoMusica) setTimeout(() => mostrarToast(avisoMusica, { duracao: 7000 }), 800);

  if (decorrido < MINIMO_PARA_CONTAR) {
    falar(f('parouCedo'), { interromper: true });
    irPara('inicio');
    return;
  }

  $('btn-mais15').hidden = true;
  sessao = {
    duracaoSeg: Math.round(decorrido),
    completo,
    extras,
    kcal: kcalProporcional(treinoAtual, lerConfig().perfil, decorrido, totalSeg),
  };
  falar(f(completo ? 'fim' : 'encerrou'), { interromper: true });
  mostrarSecao('fim');
}

// ---------------- Carga e vibração ----------------

function textoCarga(ex) {
  if (!ex?.carga) return '';
  const { cargaHalterKg, pesoBarrinhaKg } = lerConfig();
  const kg = cargaHalterKg + (pesoBarrinhaKg ?? 0);
  return ex.carga === 'um' ? `🏋️ 1 halter · ${kg} kg` : `🏋️ 2 halteres · ${kg} kg cada`;
}

/** Vibração curta (Android). Liga/desliga em Ajustes. */
function vibrar(ms) {
  if (lerConfig().vibrar !== false && 'vibrate' in navigator) navigator.vibrate(ms);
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
  const todos = todosOsTreinos();

  // O avanço da semana, animado: o cérebro registra isso como recompensa.
  $('progresso-semana').textContent = `${Math.max(0, feitos - 1)}/${meta} → ${feitos}/${meta}`;
  const marco = marcoAtingido(todos);
  const seguidas = semanasSeguidas(todos, meta);
  const extra = [marco, seguidas >= 2 && feitos >= meta ? `🔥 ${seguidas} semanas seguidas na meta` : null].filter(Boolean).join(' · ');
  $('marco').hidden = !extra;
  $('marco').textContent = extra;

  $('msg-recompensa').textContent = RECOMPENSAS[Math.floor(Math.random() * RECOMPENSAS.length)];
  $('kcal-recompensa').textContent = sessao.kcal ? `🔥 ~${sessao.kcal} kcal gastas` : '';
  $('resumo-semana').textContent = faltam <= 0
    ? `Meta da semana batida: ${feitos}/${meta} 🎉`
    : `${feitos}/${meta} na semana — ${faltam === 1 ? 'falta 1' : `faltam ${faltam}`}.`;

  desenharConquistas(todos);
  desenharSugestao();
  mostrarSecao('recompensa');
}

/**
 * As surpresas do fim do treino: noite nº N, missão cumprida, título novo
 * e (às vezes) uma fala secreta. Cada uma só aparece quando acontece.
 */
function desenharConquistas(todos) {
  const config = lerConfig();
  const linhas = [];

  const habito = config.habito?.trim();
  if (habito) linhas.push(`🌙 Noite nº ${noitesTrocadas(todos)} trocando o ${habito} pelo treino`);

  const agora = missaoAtual();
  if (agora.cumprida && !missaoAtual(new Date(), { semUltimo: true }).cumprida) {
    linhas.push(`🎯 Missão da semana cumprida: ${agora.missao.texto.toLowerCase()}`);
  }

  const novos = titulosNovos(todos, config.titulos);
  if (novos.length) {
    const hoje = chaveDia(); // data local (AAAA-MM-DD)
    salvarConfig({ titulos: { ...config.titulos, ...Object.fromEntries(novos.map((t) => [t.id, hoje])) } });
    const t = novos.at(-1);
    linhas.push(`🎖 Título desbloqueado: ${t.nome} (${t.seguidos} treinos completos seguidos)`);
  }

  if (sessao?.completo) {
    const { estado, indice } = sortearSecreta(config.secreta);
    salvarConfig({ secreta: estado });
    if (indice !== null) {
      const texto = SECRETAS[indice];
      linhas.push(`🔓 Fala secreta ${estado.ouvidas.length}/${SECRETAS.length}: “${texto}”`);
      setTimeout(() => falar({ texto, arquivo: `secreta-${indice + 1}` }, { interromper: true }), 700);
    }
  }

  $('conquistas-recompensa').hidden = !linhas.length;
  preencher($('conquistas-recompensa'), ...linhas.map((l) => el('li', {}, l)));
}

function desenharSugestao() {
  preencher($('sugestao-recompensa'), cartaoSugestao(desenharSugestao));
}

$('btn-voltar').addEventListener('click', () => irPara('inicio'));

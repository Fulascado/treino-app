// ============================================================
// timer.js — o "motor" que toca um roteiro de etapas.
//
// Decisão-chave: NÃO contamos ticks ("a cada 1s, subtrai 1").
// setInterval atrasa, e o navegador desacelera abas em segundo
// plano — em 14 min o relógio derivaria vários segundos.
// Em vez disso guardamos o HORÁRIO em que a etapa termina e,
// a cada tick, calculamos quanto falta. Atrasos não acumulam.
//
// Este módulo não toca no DOM: avisa quem o usa por callbacks.
// ============================================================

const TICK_MS = 200; // checa 5x/s; a tela só muda quando o segundo muda

export function criarPlayer(roteiro, { aoMudarEtapa, aoTick, aoFinalizar } = {}) {
  let indice = 0;
  let fimEtapa = 0;              // performance.now() em que a etapa atual termina
  let restantePausadoMs = null;  // != null significa "pausado"
  let intervalo = null;
  let ultimoSegundo = null;
  const extra = roteiro.map(() => 0);  // segundos somados a cada etapa (+15s no descanso)

  // Pré-calcula quantos segundos já passaram ao entrar em cada etapa.
  const inicioDaEtapa = [];
  let acumulado = 0;
  for (const e of roteiro) {
    inicioDaEtapa.push(acumulado);
    acumulado += e.segundos;
  }

  function restanteMs() {
    return restantePausadoMs ?? (fimEtapa - performance.now());
  }

  /** Segundos de treino efetivamente decorridos (pausas não contam). */
  function decorrido() {
    const feitoNaEtapa = duracaoAtual() - Math.max(0, restanteMs()) / 1000;
    return inicioDaEtapa[indice] + feitoNaEtapa;
  }

  /** Duração da etapa atual, já contando os +15s. */
  function duracaoAtual() {
    return roteiro[indice].segundos + extra[indice];
  }

  function entrarNaEtapa(i, fim) {
    indice = i;
    fimEtapa = fim;
    ultimoSegundo = null;
    aoMudarEtapa?.(roteiro[i], i);
  }

  function tick() {
    const agora = performance.now();

    // "while" e não "if": se o celular travou por alguns segundos,
    // pode ter passado mais de uma etapa — avançamos até alcançar o tempo real.
    // A próxima etapa termina a partir do FIM da anterior (não de "agora"):
    // é isso que impede o atraso de se acumular.
    while (fimEtapa - agora <= 0) {
      if (indice >= roteiro.length - 1) {
        parar();
        aoFinalizar?.();
        return;
      }
      entrarNaEtapa(indice + 1, fimEtapa + roteiro[indice + 1].segundos * 1000);
    }

    const segundo = Math.ceil((fimEtapa - agora) / 1000);
    if (segundo !== ultimoSegundo) {
      ultimoSegundo = segundo;
      aoTick?.(segundo, roteiro[indice], decorrido(), duracaoAtual());
    }
  }

  function iniciar() {
    entrarNaEtapa(0, performance.now() + roteiro[0].segundos * 1000);
    tick();
    intervalo = setInterval(tick, TICK_MS);
  }

  /**
   * Estica a etapa ATUAL (o descanso) em N segundos. As próximas só começam
   * mais tarde; o tempo de treino decorrido continua correto.
   */
  function estender(segundos) {
    extra[indice] += segundos;
    for (let j = indice + 1; j < roteiro.length; j++) inicioDaEtapa[j] += segundos;
    if (restantePausadoMs !== null) restantePausadoMs += segundos * 1000;
    else fimEtapa += segundos * 1000;
    ultimoSegundo = null;
    if (intervalo !== null) tick();
  }

  function pausar() {
    if (intervalo === null) return;
    restantePausadoMs = fimEtapa - performance.now();
    clearInterval(intervalo);
    intervalo = null;
  }

  function retomar() {
    if (restantePausadoMs === null) return;
    fimEtapa = performance.now() + restantePausadoMs;
    restantePausadoMs = null;
    intervalo = setInterval(tick, TICK_MS);
    tick();
  }

  function parar() {
    clearInterval(intervalo);
    intervalo = null;
  }

  return {
    iniciar, pausar, retomar, parar, decorrido, estender,
    get pausado() { return restantePausadoMs !== null; },
  };
}

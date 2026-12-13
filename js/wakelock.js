// ============================================================
// wakelock.js — impede a tela de apagar durante o treino.
//
// O sistema SOLTA o bloqueio sozinho quando você sai do app
// (ex.: abre o WhatsApp). Por isso, ao voltar, pedimos de novo.
// Exige HTTPS (ou localhost) — no GitHub Pages funciona.
// ============================================================

let sentinela = null;   // objeto que representa o bloqueio ativo
let desejado = false;   // o app QUER a tela ligada agora?

async function pedir() {
  if (!('wakeLock' in navigator)) return false;
  try {
    sentinela = await navigator.wakeLock.request('screen');
    sentinela.addEventListener('release', () => { sentinela = null; });
    return true;
  } catch (erro) {
    // Ex.: bateria muito baixa / modo economia. Não é fatal.
    console.warn('Wake Lock indisponível:', erro.message);
    return false;
  }
}

export async function manterTelaLigada() {
  desejado = true;
  return pedir();
}

export async function liberarTela() {
  desejado = false;
  await sentinela?.release();
  sentinela = null;
}

document.addEventListener('visibilitychange', () => {
  if (desejado && document.visibilityState === 'visible' && !sentinela) pedir();
});

// ============================================================
// voice.js — fala (SpeechSynthesis) e bipes (Web Audio API).
//
// Regra dos navegadores: som só pode começar depois de um TOQUE
// do usuário (para sites não saírem falando sozinhos).
// Por isso iniciarAudio() é chamado dentro do clique em "Iniciar".
// ============================================================

let ctx = null;     // AudioContext — o "mixer" de áudio do navegador
let vozPt = null;
let perfil = { pitch: 1, rate: 1.05 };

/** Define tom e velocidade da voz (vem de PERFIS_VOZ em falas.js). */
export function definirPerfilVoz({ pitch, rate }) {
  perfil = { pitch, rate };
}

function escolherVoz() {
  const vozes = speechSynthesis.getVoices();
  vozPt = vozes.find((v) => v.lang === 'pt-BR')
       ?? vozes.find((v) => v.lang?.toLowerCase().startsWith('pt'))
       ?? null;
}

export function iniciarAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (AC && !ctx) ctx = new AC();
  ctx?.resume();

  if ('speechSynthesis' in window) {
    escolherVoz();
    // A lista de vozes carrega de forma assíncrona em alguns aparelhos.
    speechSynthesis.addEventListener('voiceschanged', escolherVoz);
  }
}

/**
 * Fala um texto. Por padrão entra na FILA (não corta a frase anterior).
 * Use { interromper: true } quando a nova frase é mais importante.
 */
export function falar(texto, { interromper = false } = {}) {
  if (!('speechSynthesis' in window)) return;
  if (interromper) speechSynthesis.cancel();

  const frase = new SpeechSynthesisUtterance(texto);
  frase.lang = 'pt-BR';
  if (vozPt) frase.voice = vozPt;
  frase.rate = perfil.rate;
  frase.pitch = perfil.pitch;
  speechSynthesis.speak(frase);
}

/** Bipe sintetizado: um oscilador com envelope rápido (sem arquivo de áudio). */
export function bipe(frequencia = 880, duracao = 0.12, volume = 0.35) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const ganho = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.value = frequencia;

  // Sobe e desce o volume rapidamente para não dar "estalo".
  ganho.gain.setValueAtTime(0.0001, t);
  ganho.gain.exponentialRampToValueAtTime(volume, t + 0.01);
  ganho.gain.exponentialRampToValueAtTime(0.0001, t + duracao);

  osc.connect(ganho).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duracao + 0.05);
}

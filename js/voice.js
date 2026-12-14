// ============================================================
// voice.js — COMO o app fala: MP3 gravado (se existir) ou a voz
// do celular (SpeechSynthesis) como reserva. E os bipes.
//
// Regra dos navegadores: som só pode começar depois de um TOQUE
// do usuário. Por isso iniciarAudio() é chamado dentro de um clique.
// ============================================================

// Reforço de volume para os MP3 (1 = original). O compressor evita
// distorção: segura os picos e deixa a voz alta por igual.
const GANHO_VOZ = 2.0;

let ctx = null;          // AudioContext — o "mixer" de áudio do navegador
let saidaVoz = null;     // entrada da cadeia: ganho -> compressor -> alto-falante
let vozPt = null;
let perfil = { pitch: 1, rate: 1.05, pastaAudio: null };
let bipesLigados = true;

/** Liga/desliga os bipes de contagem (3-2-1 e início de série). */
export function definirBipes(ligados) {
  bipesLigados = ligados !== false;
}

const buffers = new Map();  // url -> AudioBuffer | null (não existe) | Promise (carregando)
const fontesTocando = new Set();
let fimDaFila = 0;          // quando o último áudio da fila termina (ctx.currentTime)

// ---------------- Configuração ----------------

export function definirPerfilVoz(novoPerfil) {
  perfil = { ...novoPerfil };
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
    speechSynthesis.addEventListener('voiceschanged', escolherVoz);
  }
}

function cadeiaDeSaida() {
  if (saidaVoz) return saidaVoz;
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -24; // a partir daqui começa a "segurar"
  compressor.knee.value = 12;
  compressor.ratio.value = 6;
  compressor.attack.value = 0.003;
  compressor.release.value = 0.25;

  const ganho = ctx.createGain();
  ganho.gain.value = GANHO_VOZ;
  ganho.connect(compressor).connect(ctx.destination);
  saidaVoz = ganho;
  return saidaVoz;
}

// ---------------- MP3 ----------------

const urlDe = (arquivo) => `${perfil.pastaAudio}/${arquivo}.mp3`;

/** Baixa e decodifica um MP3 uma única vez (cache). null = não existe. */
function carregar(url) {
  if (buffers.has(url)) return Promise.resolve(buffers.get(url));
  const promessa = fetch(url)
    .then((r) => (r.ok ? r.arrayBuffer() : null))
    .then((dados) => (dados ? ctx.decodeAudioData(dados) : null))
    .catch(() => null)
    .then((buf) => { buffers.set(url, buf); return buf; });
  buffers.set(url, promessa);
  return promessa;
}

/** Chame no início do treino: baixa tudo antes de precisar. */
export function precarregarAudios(arquivos) {
  if (!ctx || !perfil.pastaAudio) return;
  arquivos.forEach((a) => carregar(urlDe(a)));
}

function tocarBuffer(buffer, interromper) {
  if (interromper) pararTudo();
  const fonte = ctx.createBufferSource();
  fonte.buffer = buffer;
  fonte.connect(cadeiaDeSaida());

  // Sem interromper = entra na fila, depois do que já está tocando.
  const inicio = Math.max(ctx.currentTime, fimDaFila);
  fonte.start(inicio);
  fimDaFila = inicio + buffer.duration;

  fontesTocando.add(fonte);
  fonte.onended = () => fontesTocando.delete(fonte);
}

// ---------------- Voz do celular (reserva) ----------------

function falarTTS(texto, interromper) {
  if (!('speechSynthesis' in window)) return;
  if (interromper) pararTudo();
  const frase = new SpeechSynthesisUtterance(texto);
  frase.lang = 'pt-BR';
  if (vozPt) frase.voice = vozPt;
  frase.rate = perfil.rate;
  frase.pitch = perfil.pitch;
  speechSynthesis.speak(frase);
}

function pararTudo() {
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  for (const f of fontesTocando) { try { f.stop(); } catch { /* já parou */ } }
  fontesTocando.clear();
  fimDaFila = 0;
}

// ---------------- API pública ----------------

/**
 * Fala algo. Aceita texto simples ou { texto, arquivo }.
 * Se houver MP3 para o perfil atual, toca o MP3; senão, a voz do celular.
 */
export function falar(fala, { interromper = false } = {}) {
  if (perfil.silencio) return; // perfil "Sem voz"
  const { texto, arquivo } = typeof fala === 'string' ? { texto: fala, arquivo: null } : fala;

  if (!arquivo || !perfil.pastaAudio || !ctx) return falarTTS(texto, interromper);

  const cache = buffers.get(urlDe(arquivo));
  if (cache instanceof AudioBuffer) return tocarBuffer(cache, interromper);
  if (cache === null) return falarTTS(texto, interromper);

  // Ainda carregando (ou nunca pedido): espera e decide.
  carregar(urlDe(arquivo)).then((buf) => (buf ? tocarBuffer(buf, interromper) : falarTTS(texto, interromper)));
}

/** Bipe sintetizado: um oscilador com envelope rápido (sem arquivo de áudio). */
export function bipe(frequencia = 880, duracao = 0.12, volume = 0.35) {
  if (!ctx || !bipesLigados) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const ganho = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.value = frequencia;
  ganho.gain.setValueAtTime(0.0001, t);
  ganho.gain.exponentialRampToValueAtTime(volume, t + 0.01);
  ganho.gain.exponentialRampToValueAtTime(0.0001, t + duracao);

  osc.connect(ganho).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duracao + 0.05);
}

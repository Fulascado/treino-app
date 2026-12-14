// ============================================================
// spotify.js — conversa com a Web API do Spotify (controle remoto).
//
// LOGIN (PKCE): o método feito para sites SEM servidor. Não existe
// senha secreta no código. Passo a passo:
//   1. o app cria um "verificador" aleatório e manda só o HASH dele;
//   2. você faz login NA PÁGINA DO SPOTIFY e autoriza;
//   3. o Spotify volta para o app com um código de uso único;
//   4. o app troca o código + o verificador original por um token.
// Quem roubasse o código no caminho não teria o verificador.
//
// O token fica em localStorage numa chave SEPARADA ('treino-app:spotify'),
// fora do backup: o arquivo de backup nunca carrega acesso à sua conta.
//
// Quem toca a música é o APP do Spotify no celular; daqui só vão comandos.
// ============================================================

const CHAVE_TOKEN = 'treino-app:spotify';
const CHAVE_LOGIN = 'treino-app:spotify-login'; // verificador + state, só durante o login
const CONTAS = 'https://accounts.spotify.com';
const API = 'https://api.spotify.com/v1';
const ESCOPOS = [
  'user-read-playback-state',     // ver aparelhos e o que está tocando
  'user-modify-playback-state',   // play, pausa, volume
  'playlist-read-private',        // listar as suas playlists
  'playlist-read-collaborative',
].join(' ');
const TEMPO_LIMITE_MS = 5000;

export class ErroSpotify extends Error {
  constructor(status, motivo, mensagem) {
    super(mensagem || motivo || `Spotify respondeu ${status}`);
    this.status = status;
    this.motivo = motivo;
  }
}

// ---------------- Endereço de retorno ----------------

/** O endereço que precisa estar cadastrado no painel do Spotify (com / no fim). */
export function enderecoRetorno() {
  return location.origin + location.pathname.replace(/index\.html$/, '');
}

// ---------------- Tokens ----------------

function lerToken() {
  try { return JSON.parse(localStorage.getItem(CHAVE_TOKEN)); } catch { return null; }
}
function gravarToken(t) {
  localStorage.setItem(CHAVE_TOKEN, JSON.stringify(t));
}
export const conectado = () => Boolean(lerToken()?.refresh);
export function desconectar() {
  localStorage.removeItem(CHAVE_TOKEN);
}

// ---------------- Login (PKCE) ----------------

const base64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)))
  .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

function aleatorio(n = 64) {
  const bytes = crypto.getRandomValues(new Uint8Array(n));
  return base64url(bytes).slice(0, n);
}

/** Leva você para a página de login do Spotify. */
export async function conectar(clientId) {
  const verificador = aleatorio(64);
  const state = aleatorio(16);
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verificador));
  localStorage.setItem(CHAVE_LOGIN, JSON.stringify({ verificador, state, clientId, quando: Date.now() }));

  const url = new URL(`${CONTAS}/authorize`);
  url.search = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: enderecoRetorno(),
    scope: ESCOPOS,
    state,
    code_challenge_method: 'S256',
    code_challenge: base64url(hash),
  });
  location.assign(url.toString());
}

/**
 * Chamado ao abrir o app: se a URL trouxe ?code= do Spotify, conclui o login.
 * Devolve null (não era retorno de login), { ok: true } ou { ok: false, erro }.
 */
export async function concluirLoginSeHouver() {
  const params = new URLSearchParams(location.search);
  if (!params.has('code') && !params.has('error')) return null;

  let pendente = null;
  try { pendente = JSON.parse(localStorage.getItem(CHAVE_LOGIN)); } catch { /* nada */ }
  localStorage.removeItem(CHAVE_LOGIN);
  // Limpa a URL na hora (o código é de uso único e não deve ficar no histórico).
  history.replaceState(null, '', `${enderecoRetorno()}#/ajustes`);

  if (params.has('error')) return { ok: false, erro: params.get('error') === 'access_denied' ? 'Você cancelou o login.' : `Spotify: ${params.get('error')}` };
  if (!pendente || params.get('state') !== pendente.state) return { ok: false, erro: 'Login expirado ou de outra aba. Tente conectar de novo.' };

  try {
    const token = await pedirToken({
      grant_type: 'authorization_code',
      code: params.get('code'),
      redirect_uri: enderecoRetorno(),
      client_id: pendente.clientId,
      code_verifier: pendente.verificador,
    });
    gravarToken({ ...token, clientId: pendente.clientId });
    return { ok: true };
  } catch (e) {
    return { ok: false, erro: e.message };
  }
}

async function pedirToken(corpo) {
  const resposta = await comTempoLimite(`${CONTAS}/api/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(corpo),
  });
  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) throw new ErroSpotify(resposta.status, dados.error, dados.error_description || 'Não foi possível entrar no Spotify.');
  return {
    acesso: dados.access_token,
    refresh: dados.refresh_token,
    expira: Date.now() + (dados.expires_in ?? 3600) * 1000,
  };
}

/** Token válido (renova sozinho quando faltar menos de 1 minuto). */
async function tokenValido(forcar = false) {
  const t = lerToken();
  if (!t?.refresh) throw new ErroSpotify(401, 'desconectado', 'Spotify não conectado.');
  if (!forcar && t.acesso && t.expira - Date.now() > 60_000) return t.acesso;
  const novo = await pedirToken({ grant_type: 'refresh_token', refresh_token: t.refresh, client_id: t.clientId });
  // O Spotify às vezes devolve um refresh novo; se não devolver, mantém o antigo.
  gravarToken({ ...t, ...novo, refresh: novo.refresh || t.refresh });
  return novo.acesso;
}

// ---------------- Chamadas ----------------

function comTempoLimite(url, opcoes = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TEMPO_LIMITE_MS);
  return fetch(url, { ...opcoes, signal: ctrl.signal }).finally(() => clearTimeout(timer));
}

async function chamar(metodo, caminho, corpo, tentativa = 0) {
  const acesso = await tokenValido(tentativa > 0);
  const resposta = await comTempoLimite(`${API}${caminho}`, {
    method: metodo,
    headers: { Authorization: `Bearer ${acesso}`, ...(corpo ? { 'Content-Type': 'application/json' } : {}) },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  if (resposta.status === 401 && tentativa === 0) return chamar(metodo, caminho, corpo, 1);
  if (resposta.status === 204 || resposta.status === 202) return null;
  const dados = await resposta.json().catch(() => null);
  if (!resposta.ok) throw new ErroSpotify(resposta.status, dados?.error?.reason, dados?.error?.message);
  return dados;
}

const comAparelho = (caminho, deviceId) => deviceId ? `${caminho}${caminho.includes('?') ? '&' : '?'}device_id=${encodeURIComponent(deviceId)}` : caminho;

export const eu = () => chamar('GET', '/me');

export async function minhasPlaylists() {
  const dados = await chamar('GET', '/me/playlists?limit=50');
  return (dados?.items ?? []).filter(Boolean).map((p) => ({ uri: p.uri, nome: p.name }));
}

export async function dispositivos() {
  const dados = await chamar('GET', '/me/player/devices');
  return dados?.devices ?? [];
}

/** contexto = uri de playlist; faixas = [uri, ...]. */
export function tocar({ contexto, faixas, deviceId } = {}) {
  const corpo = contexto ? { context_uri: contexto } : faixas ? { uris: faixas } : undefined;
  return chamar('PUT', comAparelho('/me/player/play', deviceId), corpo);
}
export const continuar = (deviceId) => chamar('PUT', comAparelho('/me/player/play', deviceId));
export const pausar = (deviceId) => chamar('PUT', comAparelho('/me/player/pause', deviceId));
export const volume = (pct, deviceId) => chamar('PUT', comAparelho(`/me/player/volume?volume_percent=${Math.round(pct)}`, deviceId));
export const aleatorioLigado = (ligado, deviceId) => chamar('PUT', comAparelho(`/me/player/shuffle?state=${ligado}`, deviceId));

/** O que está acontecendo agora: { tocando, aparelho } (null se nada ativo). */
export async function estado() {
  const dados = await chamar('GET', '/me/player');
  return dados ? { tocando: Boolean(dados.is_playing), aparelho: dados.device?.id ?? null } : null;
}

export async function faixa(id) {
  const t = await chamar('GET', `/tracks/${id}`);
  return t ? `${t.name} — ${(t.artists ?? []).map((a) => a.name).join(', ')}` : null;
}

// ---------------- Links ----------------

/**
 * Aceita o link de "Compartilhar → Copiar link" (open.spotify.com/...),
 * com ou sem /intl-pt/ e ?si=..., ou uma URI spotify:tipo:id.
 * Devolve { tipo, id, uri } ou null.
 */
export function lerLink(texto) {
  const t = String(texto ?? '').trim();
  const m = t.match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(track|playlist|album)\/([A-Za-z0-9]{22})/)
    ?? t.match(/^spotify:(track|playlist|album):([A-Za-z0-9]{22})$/);
  return m ? { tipo: m[1], id: m[2], uri: `spotify:${m[1]}:${m[2]}` } : null;
}

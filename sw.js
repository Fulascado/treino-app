// ============================================================
// sw.js — Service Worker: o "porteiro" entre o app e a internet.
//
// Estratégias:
//  - CÓDIGO (html/css/js): REDE PRIMEIRO, cache como reserva.
//    Online: sempre a versão nova (fim do "celular preso na versão
//    antiga"). Offline ou rede lenta (>3s): abre do cache na hora.
//  - ÁUDIOS e ÍCONES: CACHE PRIMEIRO. Não mudam; baixa uma vez só.
//
// A cada versão publicada, mude VERSAO: o cache antigo é apagado.
// ============================================================

const VERSAO = 'v0.15.0';
const CACHE = `treino-${VERSAO}`;

// O "esqueleto" do app: baixado na instalação para abrir offline.
const ESQUELETO = [
  './', './index.html', './manifest.json', './css/styles.css',
  './js/main.js', './js/router.js', './js/ui.js', './js/store.js', './js/player.js',
  './js/timer.js', './js/voice.js', './js/falas.js', './js/wakelock.js',
  './js/workouts.js', './js/exercicios.js', './js/anilhas.js', './js/metabolismo.js',
  './js/alimentos.js', './js/refeicoes.js', './js/progressao.js',
  './js/calibracao.js', './js/resumo.js', './js/catalogo.js', './js/dados/taco.js', './js/coach.js', './js/mapa.js', './js/conquistas.js', './js/spotify.js', './js/musica.js', './js/tema.js', './js/gamificacao.js',
  './js/telas/inicio.js', './js/telas/treinos.js', './js/telas/refeicoes.js',
  './js/telas/historico.js', './js/telas/ajustes.js', './js/telas/sugestao.js',
  './img/mapa-base.webp', './js/dados/mapa-formas.js',
  './icons/icon-192.png', './icons/icon-512.png',
];

self.addEventListener('install', (evento) => {
  evento.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(ESQUELETO))
      .then(() => self.skipWaiting()), // assume já, sem esperar fechar abas
  );
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches.keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n.startsWith('treino-') && n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (evento) => {
  const req = evento.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  const caminho = new URL(req.url).pathname;
  if (/\.(mp3|png|webp)$/.test(caminho)) {
    evento.respondWith(cachePrimeiro(req));
  } else {
    evento.respondWith(redePrimeiro(req));
  }
});

async function cachePrimeiro(req) {
  const salvo = await caches.match(req);
  if (salvo) return salvo;
  const resposta = await fetch(req);
  if (resposta.ok) (await caches.open(CACHE)).put(req, resposta.clone());
  return resposta;
}

async function redePrimeiro(req) {
  const cache = await caches.open(CACHE);
  try {
    // Corrida: rede x 3 segundos. Rede lenta não trava a abertura.
    const resposta = await Promise.race([
      fetch(req, { cache: 'no-cache' }),
      new Promise((_, rejeitar) => setTimeout(() => rejeitar(new Error('timeout')), 3000)),
    ]);
    if (resposta.ok) cache.put(req, resposta.clone());
    return resposta;
  } catch {
    const salvo = await cache.match(req, { ignoreSearch: true })
      ?? (req.mode === 'navigate' ? await cache.match('./index.html') : null);
    return salvo ?? Response.error();
  }
}

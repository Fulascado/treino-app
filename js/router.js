// ============================================================
// router.js — navegação por "hash" (#/inicio, #/treinos/normal).
//
// Por que hash? Tudo depois do # fica no navegador: o GitHub
// Pages sempre entrega o mesmo index.html e o JS decide a tela.
// De brinde, o botão "voltar" do Android funciona sozinho.
// ============================================================

import { $ } from './ui.js';

export const TELAS_APP = ['inicio', 'treinos', 'refeicoes', 'historico', 'ajustes'];
const TELAS_FOCO = ['treino', 'fim', 'recompensa']; // tela cheia, sem menu
const renderizadores = {};

/** Cada tela registra a função que a desenha. */
export function registrarTela(nome, funcao) {
  renderizadores[nome] = funcao;
}

/** Mostra uma seção e esconde as outras. */
export function mostrarSecao(nome) {
  for (const t of [...TELAS_APP, ...TELAS_FOCO]) $(`tela-${t}`).hidden = t !== nome;
  const foco = TELAS_FOCO.includes(nome);
  document.body.dataset.modo = foco ? 'foco' : 'app';
  document.body.dataset.fase = foco ? nome : 'app';
  window.scrollTo(0, 0);
}

/** Lê o hash atual e desenha a tela correspondente. */
export function navegar() {
  const [rota, ...parametros] = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  const nome = TELAS_APP.includes(rota) ? rota : 'inicio';

  mostrarSecao(nome);
  renderizadores[nome]?.(...parametros);

  document.querySelectorAll('.barra-nav a').forEach((a) => {
    a.classList.toggle('ativo', a.dataset.rota === nome);
  });
}

/** Vai para uma rota (funciona mesmo se já estiver nela). */
export function irPara(rota) {
  const alvo = `#/${rota}`;
  document.body.dataset.modo = 'app'; // saindo do modo foco de propósito
  if (location.hash === alvo) navegar();
  else location.hash = alvo;
}

window.addEventListener('hashchange', () => {
  // Durante o treino, ignorar navegação (evita sair sem querer).
  if (document.body.dataset.modo !== 'foco') navegar();
});

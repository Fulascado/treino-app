// ============================================================
// ui.js — ferramentas pequenas para montar a tela.
//
// el() cria elementos com segurança: todo texto entra como TEXTO
// (append de string = nó de texto), nunca como HTML. É a mesma
// proteção contra injeção de script do textContent.
// ============================================================

export const $ = (id) => document.getElementById(id);

/**
 * el('button', { class: 'btn', onclick: fn }, 'Texto', outroElemento)
 * - props "on..." viram eventos
 * - class, dataset e atributos comuns
 * - filhos: textos ou elementos (arrays são achatados)
 */
export function el(tag, props = {}, ...filhos) {
  const no = document.createElement(tag);
  for (const [chave, valor] of Object.entries(props)) {
    if (valor == null || valor === false) continue;
    if (chave === 'class') no.className = valor;
    else if (chave === 'dataset') Object.assign(no.dataset, valor);
    else if (chave.startsWith('on')) no.addEventListener(chave.slice(2), valor);
    else no.setAttribute(chave, valor === true ? '' : valor);
  }
  for (const filho of filhos.flat()) {
    if (filho == null || filho === false) continue;
    no.append(filho instanceof Node ? filho : String(filho));
  }
  return no;
}

/** Troca todo o conteúdo de um container. */
export function preencher(container, ...filhos) {
  container.replaceChildren(...filhos.flat().filter(Boolean));
}

export const formatarTempo = (seg) =>
  `${Math.floor(seg / 60)}:${String(Math.floor(seg % 60)).padStart(2, '0')}`;

export const NIVEIS = { minimo: '🔋 Mínimo', normal: '⚡ Normal', completo: '🔥 Completo' };
export const SENSACOES = { pesado: '😮‍💨', ok: '🙂', facil: '😎' };

/**
 * Barra simples: "Proteína  98 / 170 g" + texto de status opcional.
 */
export function medidor(rotulo, valor, meta, unidade, status = '') {
  const fmt = (n) => Math.round(n).toLocaleString('pt-BR');
  const pct = meta ? Math.min((valor / meta) * 100, 100) : 0;
  // Largura via .style (CSSOM): a CSP do app bloqueia o atributo style="".
  const preenchido = el('div', { class: 'medidor-preenchido' });
  preenchido.style.width = `${pct}%`;
  return el('div', { class: `medidor${meta && valor >= meta ? ' batido' : ''}` },
    el('div', { class: 'medidor-topo' },
      el('span', {}, rotulo),
      el('strong', {}, fmt(valor), el('small', {}, meta ? ` / ${fmt(meta)} ${unidade}` : ` ${unidade}`)),
    ),
    meta ? el('div', { class: 'medidor-barra' }, preenchido) : null,
    status ? el('span', { class: 'medidor-status' }, status) : null,
  );
}

/**
 * Calorias como FAIXA, não número exato: a meta tem uma zona
 * de ±faixa. Dentro dela = ✓. Passou = aviso neutro, sem vermelho.
 */
export function medidorFaixa(rotulo, valor, meta, faixa = 150) {
  const fmt = (n) => Math.round(n).toLocaleString('pt-BR');
  const arred = (n) => Math.round(n / 10) * 10;
  const escala = Math.max(meta + faixa * 2, valor);

  let estado, status;
  if (valor < meta - faixa) { estado = 'abaixo'; status = `restam ~${fmt(arred(meta - valor))} kcal`; }
  else if (valor <= meta + faixa) { estado = 'na-faixa'; status = '✓ dentro da faixa da meta'; }
  else { estado = 'acima'; status = `~${fmt(arred(valor - meta))} acima — tudo bem, a média da semana é o que conta`; }

  const zona = el('div', { class: 'medidor-zona' });
  zona.style.left = `${((meta - faixa) / escala) * 100}%`;
  zona.style.width = `${((faixa * 2) / escala) * 100}%`;
  const preenchido = el('div', { class: 'medidor-preenchido' });
  preenchido.style.width = `${Math.min(valor / escala, 1) * 100}%`;

  return el('div', { class: `medidor faixa ${estado}` },
    el('div', { class: 'medidor-topo' },
      el('span', {}, rotulo),
      el('strong', {}, fmt(valor), el('small', {}, ` / ${fmt(meta)} kcal`)),
    ),
    el('div', { class: 'medidor-barra' }, zona, preenchido),
    el('span', { class: 'medidor-status' }, status),
  );
}

// ---------------- Toast (aviso rápido na base da tela) ----------------

let toast = null;
let timerToast = null;

/** mostrarToast('Almoço registrado', { acao: { rotulo: 'Desfazer', fn } }) */
export function mostrarToast(texto, { acao = null, duracao = 5000 } = {}) {
  fecharToast();
  toast = el('div', { class: 'toast', role: 'status' },
    el('span', {}, texto),
    acao ? el('button', { class: 'toast-acao', onclick: () => { acao.fn(); fecharToast(); } }, acao.rotulo) : null,
  );
  document.body.append(toast);
  requestAnimationFrame(() => toast?.classList.add('visivel'));
  timerToast = setTimeout(fecharToast, duracao);
}

export function fecharToast() {
  clearTimeout(timerToast);
  toast?.remove();
  toast = null;
}

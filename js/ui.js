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
 * Barra de progresso com rótulo: "Calorias  1.240 / 1.870 kcal".
 * Sem meta, mostra só o valor.
 */
export function medidor(rotulo, valor, meta, unidade) {
  const fmt = (n) => Math.round(n).toLocaleString('pt-BR');
  const pct = meta ? Math.min((valor / meta) * 100, 100) : 0;
  const passou = meta && valor > meta * 1.05;
  // Largura via .style (CSSOM): a CSP do app bloqueia o atributo style="".
  const preenchido = el('div');
  preenchido.style.width = `${pct}%`;
  return el('div', { class: `medidor${passou ? ' passou' : ''}` },
    el('div', { class: 'medidor-topo' },
      el('span', {}, rotulo),
      el('strong', {}, fmt(valor), meta ? el('small', {}, ` / ${fmt(meta)} ${unidade}`) : el('small', {}, ` ${unidade}`)),
    ),
    meta ? el('div', { class: 'medidor-barra' }, preenchido) : null,
  );
}

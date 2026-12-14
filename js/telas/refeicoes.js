// ============================================================
// telas/refeicoes.js — registrar o que comeu com o mínimo de toques.
//
//  ⚡ Meu dia típico  -> registra as refeições que ainda faltam hoje
//  ↺ Repetir ontem    -> copia de ontem só o que ainda não tem hoje
//  +                  -> registra UMA refeição do jeito padrão
//  toque no nome      -> abre para trocar itens e porção (P/M/G)
//  toque num registro -> edita o que já foi registrado
// Todo registro mostra um aviso com "Desfazer" na base da tela.
// ============================================================

import { REFEICOES, ESTIMATIVAS_RAPIDAS, AJUSTES_RAPIDOS, PORCOES, rotuloPorcao,
         selecaoPadrao, selecaoDoRegistro, buscarRefeicao, alternar, gramasPadrao,
         itensDaSelecao, somar, montarRegistro, textoQtd } from '../refeicoes.js';
import { ALIMENTOS } from '../alimentos.js';
import { metasDeHoje } from '../resumo.js';
import { salvarRegistroRefeicao, atualizarRegistroRefeicao, refeicoesDoDia, salvarPesosPadrao,
         removerRegistrosRefeicao, totaisPorDia, chaveDia, lerConfig } from '../store.js';
import { $, el, preencher, medidor, medidorFaixa, mostrarToast } from '../ui.js';

export function renderRefeicoes() {
  const hoje = refeicoesDoDia();
  const totais = somar(hoje);
  const metas = metasDeHoje();
  const feitas = new Set(hoje.map((r) => r.refeicaoId));
  const pendentes = REFEICOES.filter((r) => !feitas.has(r.id));
  const deOntem = copiaveisDeOntem(hoje);

  preencher($('refeicoes-conteudo'),
    // ---------- Resumo do dia ----------
    el('div', { class: 'card resumo-dia' },
      metas
        ? medidorFaixa('Calorias', totais.kcal, metas.metaKcal)
        : medidor('Calorias', totais.kcal, null, 'kcal'),
      medidor('Proteína', totais.proteina, metas?.proteinaG, 'g',
        metas ? (totais.proteina >= metas.proteinaG ? '✓ meta de proteína batida' : `faltam ${Math.round(metas.proteinaG - totais.proteina)} g`) : ''),
      metas ? null : el('a', { class: 'link-botao', href: '#/ajustes' }, 'Configurar metas →'),
      textoMediaSemana(),
    ),

    // ---------- Atalhos de 1 toque ----------
    el('div', { class: 'atalhos' },
      el('button', {
        class: 'btn-atalho', disabled: pendentes.length === 0,
        onclick: () => registrarVarios(pendentes.map((r) => montarRegistro(r, selecaoPadrao(r), 1, { pesosPadrao: lerConfig().pesosPadrao })), 'do dia típico'),
      }, '⚡ Meu dia típico', el('small', {}, pendentes.length ? `${pendentes.length} refeições` : 'tudo registrado')),
      el('button', {
        class: 'btn-atalho', disabled: deOntem.length === 0,
        onclick: () => registrarVarios(deOntem, 'de ontem'),
      }, '↺ Repetir ontem', el('small', {}, deOntem.length ? `${deOntem.length} registros` : 'nada a copiar')),
    ),

    // ---------- Suas refeições ----------
    el('h3', {}, 'Suas refeições'),
    ...REFEICOES.map((r) => cartaoRefeicao(r, feitas.has(r.id))),

    // ---------- Fora da rotina ----------
    el('h3', {}, 'Fora da rotina'),
    blocoForaDaRotina(),

    // ---------- O que já foi registrado ----------
    el('h3', {}, `Hoje (${hoje.length})`),
    hoje.length === 0
      ? el('p', { class: 'card-meta' }, 'Nada registrado ainda.')
      : hoje.map(linhaRegistro),
  );
}

// ---------------- Registrar com "Desfazer" ----------------

function registrar(registro) {
  const salvo = salvarRegistroRefeicao(registro);
  renderRefeicoes();
  mostrarToast(`+${registro.kcal} kcal · ${registro.nome}`, {
    acao: { rotulo: 'Desfazer', fn: () => { removerRegistrosRefeicao(salvo.id); renderRefeicoes(); } },
  });
}

function registrarVarios(registros, origem) {
  const ids = registros.map((r) => salvarRegistroRefeicao(r).id);
  const kcal = registros.reduce((s, r) => s + r.kcal, 0);
  renderRefeicoes();
  mostrarToast(`${ids.length} registros ${origem} · +${kcal.toLocaleString('pt-BR')} kcal`, {
    acao: { rotulo: 'Desfazer', fn: () => { removerRegistrosRefeicao(...ids); renderRefeicoes(); } },
  });
}

/** De ontem, só as refeições que hoje ainda não têm (e os avulsos). */
function copiaveisDeOntem(hoje) {
  const ontem = refeicoesDoDia(chaveDia(Date.now() - 86_400_000));
  const jaTem = new Set(hoje.map((r) => (buscarRefeicao(r.refeicaoId) ? r.refeicaoId : `${r.nome}|${r.kcal}`)));
  return ontem
    .filter((r) => !jaTem.has(buscarRefeicao(r.refeicaoId) ? r.refeicaoId : `${r.nome}|${r.kcal}`))
    .map(({ id, data, dia, ...resto }) => resto);
}

// ---------------- Editor (usado para registrar E para editar) ----------------

/**
 * Chips por grupo + (P/M/G OU gramas) + total ao vivo + confirmar.
 * Refeições "pesáveis" (marmita, jantar) têm o modo ⚖️ gramas:
 * cada item vira um campo em g, já preenchido com o seu padrão.
 */
function editorRefeicao(refeicao, { selecao, porcao = 1, gramas = null, rotuloBotao, aoConfirmar }) {
  const pesosPadrao = lerConfig().pesosPadrao;
  const corpo = el('div', { class: 'ref-corpo' });
  const total = el('strong', { class: 'total-ao-vivo' });
  let modoPeso = Boolean(gramas);
  let gramasAtuais = { ...(gramas ?? {}) };

  const opcoesSelecionadas = () => refeicao.grupos.flatMap((g, i) => g.opcoes.filter((o) => selecao[i].has(o.id)));
  const calcular = () => itensDaSelecao(refeicao, selecao, modoPeso ? 1 : porcao, { gramas: modoPeso ? gramasAtuais : null, pesosPadrao });

  function atualizarTotal() {
    const t = somar(calcular());
    total.textContent = `${t.kcal} kcal · ${t.proteina} g proteína`;
    botao.disabled = t.kcal === 0;
  }

  const botao = el('button', {
    class: 'btn-principal btn-registrar',
    onclick: () => aoConfirmar(montarRegistro(refeicao, selecao, modoPeso ? 1 : porcao, { gramas: modoPeso ? gramasAtuais : null, pesosPadrao })),
  }, rotuloBotao);

  function desenhar() {
    // Ao entrar no modo peso, cada item começa com o seu peso padrão.
    if (modoPeso) {
      for (const o of opcoesSelecionadas()) gramasAtuais[o.id] ??= Math.round(gramasPadrao(refeicao, o, pesosPadrao));
    }
    const temConferir = opcoesSelecionadas().some((o) => ALIMENTOS[o.id]?.conferir);

    preencher(corpo,
      ...refeicao.grupos.map((g, i) => el('div', { class: 'grupo' },
        el('span', { class: 'grupo-rotulo' }, g.rotulo, g.tipo === 'uma' ? ' (escolha 1 ou nenhum)' : ''),
        el('div', { class: 'chips' },
          g.opcoes.map((o) => el('button', {
            class: 'chip', 'aria-pressed': String(selecao[i].has(o.id)),
            onclick: () => { alternar(selecao, i, g, o.id); desenhar(); },
          }, `${textoQtd(o.qtd)} ${ALIMENTOS[o.id]?.nome ?? o.id}${ALIMENTOS[o.id]?.conferir ? '*' : ''}`.trim()))),
      )),

      refeicao.pesavel ? el('button', {
        class: 'opcao alternar-peso', 'aria-pressed': String(modoPeso),
        onclick: () => { modoPeso = !modoPeso; desenhar(); },
      }, modoPeso ? '⚖️ Pesando em gramas' : '⚖️ Pesar em gramas') : null,

      modoPeso
        ? el('div', { class: 'grupo pesos' },
            opcoesSelecionadas().map((o) => el('label', { class: 'linha-peso' },
              el('span', {}, ALIMENTOS[o.id].nome),
              el('input', {
                class: 'campo campo-g', type: 'number', inputmode: 'numeric', min: 0, step: 5,
                value: gramasAtuais[o.id],
                // Só atualiza o total: redesenhar tiraria o foco do campo.
                oninput: (e) => { gramasAtuais[o.id] = Number(e.target.value) || 0; atualizarTotal(); },
              }),
              el('small', {}, 'g'),
            )),
            el('button', {
              class: 'link-botao',
              onclick: () => {
                const meus = Object.fromEntries(opcoesSelecionadas().map((o) => [o.id, gramasAtuais[o.id]]));
                salvarPesosPadrao(refeicao.id, meus);
                mostrarToast('Pesos salvos: o + já usa esses valores ✓');
              },
            }, '💾 Salvar estes pesos como meu padrão'),
          )
        : el('div', { class: 'grupo' },
            el('span', { class: 'grupo-rotulo' }, 'Tamanho do prato'),
            el('div', { class: 'opcoes-seg opcoes-3' },
              PORCOES.map(([fator, rotulo]) => el('button', {
                class: 'opcao', 'aria-pressed': String(porcao === fator),
                onclick: () => { porcao = fator; desenhar(); },
              }, rotulo))),
          ),

      total,
      temConferir ? el('p', { class: 'card-meta' }, '* valor estimado: confira o rótulo do produto que você usa') : null,
      botao,
    );
    atualizarTotal();
  }
  desenhar();
  return corpo;
}

function cartaoRefeicao(refeicao, jaFeita) {
  const pesosPadrao = lerConfig().pesosPadrao;
  const padrao = somar(itensDaSelecao(refeicao, selecaoPadrao(refeicao), 1, { pesosPadrao }));
  const temPesoProprio = Boolean(pesosPadrao[refeicao.id]);

  return el('details', { class: `card refeicao${jaFeita ? ' feita' : ''}` },
    el('summary', {},
      el('span', { class: 'ref-emoji' }, refeicao.emoji),
      el('span', { class: 'ref-info' },
        el('strong', {}, refeicao.nome),
        el('span', { class: 'card-meta' }, jaFeita ? '✓ registrado hoje' : `${padrao.kcal} kcal · ${padrao.proteina} g prot.${temPesoProprio ? ' · ⚖️ seus pesos' : ''}`),
        el('span', { class: 'ref-ajustar' }, 'ajustar itens ›'),
      ),
      el('button', {
        class: 'btn-mais', 'aria-label': `Registrar ${refeicao.nome}`,
        onclick: (e) => {
          e.preventDefault(); // não abrir/fechar o cartão
          registrar(montarRegistro(refeicao, selecaoPadrao(refeicao), 1, { pesosPadrao }));
        },
      }, '+'),
    ),
    editorRefeicao(refeicao, { selecao: selecaoPadrao(refeicao), rotuloBotao: 'Registrar', aoConfirmar: registrar }),
  );
}

// ---------------- Fora da rotina ----------------

function blocoForaDaRotina() {
  const nome = el('input', { class: 'campo', placeholder: 'O que comeu (opcional)' });
  const prot = el('input', { class: 'campo', type: 'number', inputmode: 'numeric', placeholder: 'prot. (g)' });
  const botao = el('button', { class: 'btn-secundario btn-adicionar' }, 'Adicionar');
  const kcal = el('input', {
    class: 'campo', type: 'number', inputmode: 'numeric', placeholder: 'kcal',
    // Botão "acende" quando há um número de kcal: sinal de que está pronto.
    oninput: () => botao.classList.toggle('pronto', Number(kcal.value) > 0),
  });
  botao.addEventListener('click', () => {
    const k = Number(kcal.value);
    if (!k) { kcal.focus(); return; }
    registrar({ refeicaoId: 'livre', nome: nome.value.trim() || 'Lançamento livre', porcao: 1, itens: [], kcal: k, proteina: Number(prot.value) || 0 });
  });

  const avulso = (nomeReg, k, p = 0) => ({ refeicaoId: 'estimativa', nome: nomeReg, porcao: 1, itens: [], kcal: k, proteina: p });

  return el('div', { class: 'card estimativas' },
    el('span', { class: 'grupo-rotulo' }, 'Belisco / extra'),
    el('div', { class: 'chips' },
      AJUSTES_RAPIDOS.map((k) => el('button', { class: 'chip chip-ajuste', onclick: () => registrar(avulso(`Extra +${k}`, k)) }, `+${k}`))),
    el('span', { class: 'grupo-rotulo' }, 'Refeição fora / fim de semana'),
    el('div', { class: 'chips' },
      ESTIMATIVAS_RAPIDAS.map((e) => el('button', { class: 'chip', onclick: () => registrar(avulso(e.nome, e.kcal, e.proteina)) }, `${e.nome} · ${e.kcal}`))),
    el('span', { class: 'grupo-rotulo' }, 'Digitar'),
    el('div', { class: 'linha-livre' }, nome, kcal, prot),
    botao,
  );
}

// ---------------- Registros de hoje (com edição) ----------------

function linhaRegistro(r) {
  const refeicao = buscarRefeicao(r.refeicaoId);
  const detalhe = r.itens.length
    ? r.itens.map((i) => (r.pesado && i.gramas ? `${i.nome} ${i.gramas}g` : i.nome)).join(', ') + (!r.pesado && r.porcao !== 1 ? ` (${rotuloPorcao(r.porcao)})` : '')
    : 'estimativa';

  // Refeição do catálogo: reabre os chips. Avulso: edita kcal/proteína.
  const editor = refeicao
    ? editorRefeicao(refeicao, {
        selecao: selecaoDoRegistro(refeicao, r), porcao: r.porcao, rotuloBotao: 'Salvar alterações',
        gramas: r.pesado ? Object.fromEntries(r.itens.map((i) => [i.id, i.gramas])) : null,
        aoConfirmar: (novo) => { atualizarRegistroRefeicao(r.id, novo); renderRefeicoes(); mostrarToast('Registro atualizado'); },
      })
    : editorAvulso(r);

  return el('details', { class: 'card linha-registro' },
    el('summary', {},
      el('div', { class: 'reg-info' },
        el('strong', {}, r.nome),
        el('span', { class: 'card-meta' }, detalhe),
      ),
      el('span', { class: 'reg-kcal' }, `${r.kcal}`, el('small', {}, ' kcal')),
      el('button', {
        class: 'btn-remover', 'aria-label': `Remover ${r.nome}`,
        onclick: (e) => {
          e.preventDefault();
          const { id, ...copia } = r;
          removerRegistrosRefeicao(id);
          renderRefeicoes();
          mostrarToast(`${r.nome} removido`, {
            acao: { rotulo: 'Desfazer', fn: () => { salvarRegistroRefeicao(copia, copia.dia); renderRefeicoes(); } },
          });
        },
      }, '✕'),
    ),
    editor,
  );
}

function editorAvulso(r) {
  const kcal = el('input', { class: 'campo', type: 'number', inputmode: 'numeric', value: r.kcal });
  const prot = el('input', { class: 'campo', type: 'number', inputmode: 'numeric', value: r.proteina });
  return el('div', { class: 'ref-corpo' },
    el('div', { class: 'linha-livre linha-2' },
      el('label', {}, el('span', { class: 'grupo-rotulo' }, 'kcal'), kcal),
      el('label', {}, el('span', { class: 'grupo-rotulo' }, 'proteína (g)'), prot),
    ),
    el('button', {
      class: 'btn-principal btn-registrar',
      onclick: () => {
        atualizarRegistroRefeicao(r.id, { kcal: Number(kcal.value) || 0, proteina: Number(prot.value) || 0 });
        renderRefeicoes();
        mostrarToast('Registro atualizado');
      },
    }, 'Salvar alterações'),
  );
}

function textoMediaSemana() {
  const dias = Object.values(totaisPorDia(7));
  if (dias.length < 2) return null;
  const media = Math.round(dias.reduce((s, d) => s + d.kcal, 0) / dias.length);
  return el('p', { class: 'card-meta' }, `Média dos últimos 7 dias: ${media.toLocaleString('pt-BR')} kcal/dia (${dias.length} dias registrados)`);
}

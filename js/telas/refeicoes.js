// ============================================================
// telas/refeicoes.js — registrar o que comeu com o mínimo de toques.
//
//  ⚡ Meu dia típico  -> registra todas as refeições ainda não feitas hoje
//  ↺ Repetir ontem    -> copia os registros de ontem
//  +                  -> registra UMA refeição do jeito padrão
//  toque no nome      -> abre para trocar itens e porção (P/M/G)
// ============================================================

import { REFEICOES, ESTIMATIVAS_RAPIDAS, PORCOES, rotuloPorcao, selecaoPadrao, alternar,
         itensDaSelecao, somar, montarRegistro, textoQtd } from '../refeicoes.js';
import { ALIMENTOS } from '../alimentos.js';
import { metasDoDia } from '../metabolismo.js';
import { salvarRegistroRefeicao, refeicoesDoDia, removerRegistroRefeicao, totaisPorDia,
         chaveDia, treinosDeHoje, lerConfig } from '../store.js';
import { $, el, preencher, medidor } from '../ui.js';

export function renderRefeicoes() {
  const hoje = refeicoesDoDia();
  const totais = somar(hoje);
  const kcalTreino = treinosDeHoje().reduce((s, r) => s + (r.kcal ?? 0), 0);
  const metas = metasDoDia(lerConfig().perfil, kcalTreino);
  const feitas = new Set(hoje.map((r) => r.refeicaoId));
  const ontem = refeicoesDoDia(chaveDia(Date.now() - 86_400_000));
  const pendentes = REFEICOES.filter((r) => !feitas.has(r.id));

  preencher($('refeicoes-conteudo'),
    // ---------- Resumo do dia ----------
    el('div', { class: 'card resumo-dia' },
      medidor('Calorias', totais.kcal, metas?.metaKcal, 'kcal'),
      medidor('Proteína', totais.proteina, metas?.proteinaG, 'g'),
      metas ? null : el('a', { class: 'link', href: '#/ajustes' }, 'Complete o perfil em Ajustes para ver as metas'),
      textoMediaSemana(),
    ),

    // ---------- Atalhos de 1 toque ----------
    el('div', { class: 'atalhos' },
      el('button', {
        class: 'btn-atalho', disabled: pendentes.length === 0,
        onclick: () => { pendentes.forEach((r) => salvarRegistroRefeicao(montarRegistro(r, selecaoPadrao(r)))); renderRefeicoes(); },
      }, '⚡ Meu dia típico', el('small', {}, pendentes.length ? `${pendentes.length} refeições` : 'tudo registrado')),
      el('button', {
        class: 'btn-atalho', disabled: ontem.length === 0 || hoje.length > 0,
        onclick: () => { ontem.forEach(({ id, data, dia, ...resto }) => salvarRegistroRefeicao(resto)); renderRefeicoes(); },
      }, '↺ Repetir ontem', el('small', {}, ontem.length ? `${ontem.length} registros` : 'nada ontem')),
    ),

    // ---------- Suas refeições ----------
    el('h3', {}, 'Suas refeições'),
    ...REFEICOES.map((r) => cartaoRefeicao(r, feitas.has(r.id))),

    // ---------- Fora da rotina ----------
    el('h3', {}, 'Fora da rotina / fim de semana'),
    blocoEstimativas(),

    // ---------- O que já foi registrado ----------
    el('h3', {}, `Hoje (${hoje.length})`),
    hoje.length === 0
      ? el('p', { class: 'card-meta' }, 'Nada registrado ainda.')
      : hoje.map(linhaRegistro),
  );
}

// ---------------- Cartão de uma refeição ----------------

function cartaoRefeicao(refeicao, jaFeita) {
  // Estado local deste cartão (não vai para o store até registrar).
  let selecao = selecaoPadrao(refeicao);
  let porcao = 1;
  const padrao = somar(itensDaSelecao(refeicao, selecao));

  const total = el('strong', { class: 'total-ao-vivo' });
  const corpo = el('div', { class: 'ref-corpo' });

  function desenharCorpo() {
    const t = somar(itensDaSelecao(refeicao, selecao, porcao));
    total.textContent = `${t.kcal} kcal · ${t.proteina} g proteína`;

    preencher(corpo,
      ...refeicao.grupos.map((g, i) => el('div', { class: 'grupo' },
        el('span', { class: 'grupo-rotulo' }, g.rotulo, g.tipo === 'uma' ? ' (escolha 1)' : ''),
        el('div', { class: 'chips' },
          g.opcoes.map((o) => el('button', {
            class: 'chip', 'aria-pressed': String(selecao[i].has(o.id)),
            onclick: () => { alternar(selecao, i, g, o.id); desenharCorpo(); },
          }, `${textoQtd(o.qtd)} ${ALIMENTOS[o.id].nome}`.trim()))),
      )),
      el('div', { class: 'grupo' },
        el('span', { class: 'grupo-rotulo' }, 'Tamanho do prato'),
        el('div', { class: 'opcoes-seg opcoes-3' },
          PORCOES.map(([fator, rotulo]) => el('button', {
            class: 'opcao', 'aria-pressed': String(porcao === fator),
            onclick: () => { porcao = fator; desenharCorpo(); },
          }, rotulo))),
      ),
      total,
      el('button', {
        class: 'btn-principal btn-registrar',
        onclick: () => { salvarRegistroRefeicao(montarRegistro(refeicao, selecao, porcao)); renderRefeicoes(); },
      }, 'Registrar'),
    );
  }
  desenharCorpo();

  return el('details', { class: `card refeicao${jaFeita ? ' feita' : ''}` },
    el('summary', {},
      el('span', { class: 'ref-emoji' }, refeicao.emoji),
      el('span', { class: 'ref-info' },
        el('strong', {}, refeicao.nome),
        el('span', { class: 'card-meta' }, jaFeita ? '✓ registrado hoje' : `${padrao.kcal} kcal · ${padrao.proteina} g prot.`),
      ),
      el('button', {
        class: 'btn-mais', 'aria-label': `Registrar ${refeicao.nome}`,
        onclick: (e) => {
          e.preventDefault(); // não abrir/fechar o cartão
          salvarRegistroRefeicao(montarRegistro(refeicao, selecaoPadrao(refeicao)));
          renderRefeicoes();
        },
      }, '+'),
    ),
    corpo,
  );
}

// ---------------- Estimativas rápidas ----------------

function blocoEstimativas() {
  const nome = el('input', { class: 'campo', placeholder: 'O que comeu (opcional)' });
  const kcal = el('input', { class: 'campo', type: 'number', inputmode: 'numeric', placeholder: 'kcal' });
  const prot = el('input', { class: 'campo', type: 'number', inputmode: 'numeric', placeholder: 'proteína (g)' });

  return el('div', { class: 'card estimativas' },
    el('p', { class: 'card-meta' }, 'Um toque registra uma estimativa média. Melhor estimar do que não registrar.'),
    el('div', { class: 'chips' },
      ESTIMATIVAS_RAPIDAS.map((e) => el('button', {
        class: 'chip',
        onclick: () => { salvarRegistroRefeicao({ refeicaoId: 'estimativa', nome: e.nome, porcao: 1, itens: [], kcal: e.kcal, proteina: e.proteina }); renderRefeicoes(); },
      }, `${e.nome} · ${e.kcal}`))),
    el('div', { class: 'linha-livre' }, nome, kcal, prot),
    el('button', {
      class: 'btn-secundario',
      onclick: () => {
        const k = Number(kcal.value);
        if (!k) { kcal.focus(); return; }
        salvarRegistroRefeicao({ refeicaoId: 'livre', nome: nome.value.trim() || 'Lançamento livre', porcao: 1, itens: [], kcal: k, proteina: Number(prot.value) || 0 });
        renderRefeicoes();
      },
    }, 'Adicionar'),
  );
}

// ---------------- Registros de hoje ----------------

function linhaRegistro(r) {
  const detalhe = r.itens.length
    ? r.itens.map((i) => i.nome).join(', ') + (r.porcao !== 1 ? ` (${rotuloPorcao(r.porcao)})` : '')
    : 'estimativa';
  return el('div', { class: 'card linha-registro' },
    el('div', {},
      el('strong', {}, r.nome),
      el('span', { class: 'card-meta' }, detalhe),
    ),
    el('span', { class: 'reg-kcal' }, `${r.kcal}`, el('small', {}, ' kcal')),
    el('button', {
      class: 'btn-remover', 'aria-label': `Remover ${r.nome}`,
      onclick: () => { removerRegistroRefeicao(r.id); renderRefeicoes(); },
    }, '✕'),
  );
}

function textoMediaSemana() {
  const dias = Object.values(totaisPorDia(7));
  if (dias.length < 2) return null;
  const media = Math.round(dias.reduce((s, d) => s + d.kcal, 0) / dias.length);
  return el('p', { class: 'card-meta' }, `Média dos últimos 7 dias: ${media.toLocaleString('pt-BR')} kcal/dia (${dias.length} dias registrados)`);
}

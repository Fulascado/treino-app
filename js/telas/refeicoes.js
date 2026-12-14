// ============================================================
// telas/refeicoes.js — registrar o que comeu com o mínimo de atrito.
//
// O dia é organizado por MOMENTOS (Manhã, Almoço, Tarde, Jantar,
// Extras). Em cada momento, sempre os mesmos 3 caminhos:
//   ⚡ minha refeição  -> um toque (refeições prontas)
//   🍳 montar prato    -> busca na TACO, gramas ou medida caseira
//   🤷 estimar         -> quando não dá para saber o que tinha
//
// Rotas:
//   #/refeicoes                    o dia
//   #/refeicoes/montar/<momento>   montar prato
//   #/refeicoes/minhas             minhas refeições + meus alimentos
//   #/refeicoes/editar/<id>        editar uma refeição pronta
//   #/refeicoes/alimento/novo      cadastrar alimento pelo rótulo
// ============================================================

import { MOMENTOS, ESTIMATIVAS_RAPIDAS, AJUSTES_RAPIDOS, PORCOES, rotuloPorcao,
         refeicoesAtuais, refeicoesDoMomento, buscarRefeicao, definirRefeicoes, momentoDoRegistro,
         novaRefeicaoDePrato, itensDoPrato, selecaoPadrao, selecaoDoRegistro, alternar, gramasPadrao,
         itensDaSelecao, somar, montarRegistro, textoQtd } from '../refeicoes.js';
import { buscarAlimento, buscar, medidasCaseiras, definirPersonalizados } from '../catalogo.js';
import { ALIMENTOS } from '../alimentos.js';
import { metasDeHoje } from '../resumo.js';
import { salvarRegistroRefeicao, atualizarRegistroRefeicao, refeicoesDoDia, salvarPesosPadrao,
         removerRegistrosRefeicao, totaisPorDia, chaveDia, lerConfig, salvarConfig,
         salvarRefeicoesProntas, lerAlimentosPersonalizados, salvarAlimentoPersonalizado,
         excluirAlimentoPersonalizado, aguaDoDia, salvarAgua } from '../store.js';
import { $, el, preencher, medidor, medidorFaixa, mostrarToast } from '../ui.js';

const container = () => $('refeicoes-conteudo');
const nomeMomento = (id) => MOMENTOS.find((m) => m.id === id) ?? MOMENTOS.at(-1);

export function renderRefeicoes(sub, arg) {
  if (sub === 'montar') return telaMontar(arg);
  if (sub === 'minhas') return telaMinhas();
  if (sub === 'editar') return telaEditar(arg);
  if (sub === 'alimento') return telaNovoAlimento();
  return telaDia();
}

/** Redesenha a tela atual (usado depois de registrar/remover). */
const redesenhar = () => renderRefeicoes(...location.hash.replace(/^#\/?refeicoes\/?/, '').split('/').filter(Boolean));

// ============================================================
// O DIA
// ============================================================

function telaDia() {
  const hoje = refeicoesDoDia();
  const totais = somar(hoje);
  const metas = metasDeHoje();
  const feitas = new Set(hoje.map((r) => r.refeicaoId));
  const tipicas = refeicoesAtuais().filter((r) => r.tipico && !feitas.has(r.id));
  const deOntem = copiaveisDeOntem(hoje);
  const pesosPadrao = lerConfig().pesosPadrao;

  preencher(container(),
    el('div', { class: 'card resumo-dia' },
      metas ? medidorFaixa('Calorias', totais.kcal, metas.metaKcal) : medidor('Calorias', totais.kcal, null, 'kcal'),
      medidor('Proteína', totais.proteina, metas?.proteinaG, 'g',
        metas ? (totais.proteina >= metas.proteinaG ? '✓ meta de proteína batida' : `faltam ${Math.round(metas.proteinaG - totais.proteina)} g`) : ''),
      metas ? null : el('a', { class: 'link-botao', href: '#/ajustes' }, 'Configurar metas →'),
      textoMediaSemana(),
    ),

    metas ? ajudaProteina(metas.proteinaG - totais.proteina) : null,

    el('div', { class: 'atalhos' },
      el('button', {
        class: 'btn-atalho', disabled: tipicas.length === 0,
        onclick: () => registrarVarios(tipicas.map((r) => montarRegistro(r, selecaoPadrao(r), 1, { pesosPadrao })), 'do dia típico'),
      }, '⚡ Meu dia típico', el('small', {}, tipicas.length ? `${tipicas.length} refeições` : 'tudo registrado')),
      el('button', {
        class: 'btn-atalho', disabled: deOntem.length === 0,
        onclick: () => registrarVarios(deOntem, 'de ontem'),
      }, '↺ Repetir ontem', el('small', {}, deOntem.length ? `${deOntem.length} registros` : 'nada a copiar')),
    ),

    ...MOMENTOS.map((m) => cartaoMomento(m, hoje.filter((r) => momentoDoRegistro(r) === m.id), feitas, pesosPadrao)),

    cartaoAgua(),

    el('a', { class: 'link-botao', href: '#/refeicoes/minhas' }, '✎ Minhas refeições e alimentos'),
  );
}

function cartaoMomento(momento, registros, feitas, pesosPadrao) {
  const total = somar(registros);
  const prontas = refeicoesDoMomento(momento.id);

  return el('section', { class: `card momento${registros.length ? ' com-registro' : ''}` },
    el('header', { class: 'momento-topo' },
      el('h3', {}, `${momento.emoji} ${momento.nome}`),
      registros.length ? el('span', { class: 'momento-total' }, `${total.kcal} kcal · ${total.proteina} g`) : null,
    ),

    registros.length ? el('div', { class: 'momento-registros' }, registros.map(linhaRegistro)) : null,

    // ⚡ Minhas refeições deste momento: um toque registra.
    prontas.length ? el('div', { class: 'chips' },
      prontas.map((r) => {
        const kcal = somar(itensDaSelecao(r, selecaoPadrao(r), 1, { pesosPadrao })).kcal;
        return el('button', {
          class: `chip chip-pronta${feitas.has(r.id) ? ' feita' : ''}`,
          onclick: () => registrar(montarRegistro(r, selecaoPadrao(r), 1, { pesosPadrao }), 'toque no item para ajustar'),
        }, `+ ${r.nome} · ${kcal}`);
      })) : null,

    el('div', { class: 'momento-acoes' },
      el('a', { class: 'btn-acao', href: `#/refeicoes/montar/${momento.id}` }, '🍳 Montar prato'),
      el('details', { class: 'estimar' },
        el('summary', { class: 'btn-acao' }, '🤷 Estimar'),
        blocoEstimar(momento.id),
      ),
    ),
  );
}

// ---------------- Ajuda para fechar a proteína ----------------

/**
 * Faltando proteína, sugere QUANTIDADES dos seus alimentos (básicos e
 * cadastrados por você), dos mais "proteicos por caloria" para baixo.
 * Um toque abre o Montar prato já com o alimento e as gramas.
 */
function ajudaProteina(faltam) {
  if (faltam < 15) return null;
  const meus = lerAlimentosPersonalizados();
  const candidatos = [...Object.entries(ALIMENTOS).map(([id, a]) => ({ id, ...a })), ...meus]
    // Só alimentos de REFEIÇÃO (porção de 80 g ou mais): nada de "250 g de presunto".
    .filter((a) => a.proteina >= 12 && a.porcaoG >= 80)
    .sort((a, b) => b.proteina / b.kcal - a.proteina / a.kcal)
    .slice(0, 3)
    .map((a) => {
      // O necessário para fechar, limitado a duas porções do alimento.
      const gramas = Math.min(a.porcaoG * 2, Math.ceil((faltam / (a.proteina / 100)) / 5) * 5);
      return { ...a, gramas, prot: Math.round((a.proteina * gramas) / 100), kcal: Math.round((a.kcal * gramas) / 100) };
    });
  if (!candidatos.length) return null;
  const momento = momentoPelaHora();
  return el('details', { class: 'card ajuda-proteina' },
    el('summary', {}, `💡 Para fechar a proteína (faltam ${Math.round(faltam)} g)`),
    el('div', { class: 'chips' },
      candidatos.map((c) => el('button', {
        class: 'chip',
        onclick: () => { pratos[momento] = [{ id: c.id, gramas: c.gramas }]; location.hash = `#/refeicoes/montar/${momento}`; },
      }, `${c.nome}: ${c.gramas} g → ${c.prot} g prot · ${c.kcal} kcal${c.prot < faltam - 2 ? ` (cobre ${c.prot} de ${Math.round(faltam)} g)` : ''}`))),
    el('p', { class: 'card-meta' }, 'Toque para montar o prato com essa quantidade (dá para ajustar).'),
  );
}

// ---------------- Registrar com "Desfazer" ----------------

function registrar(registro, dica = '') {
  const salvo = salvarRegistroRefeicao(registro);
  redesenhar();
  mostrarToast(`+${registro.kcal} kcal · ${registro.nome}${dica ? ` — ${dica}` : ''}`, {
    acao: { rotulo: 'Desfazer', fn: () => { removerRegistrosRefeicao(salvo.id); redesenhar(); } },
  });
}

function registrarVarios(registros, origem) {
  const ids = registros.map((r) => salvarRegistroRefeicao(r).id);
  const kcal = registros.reduce((s, r) => s + r.kcal, 0);
  redesenhar();
  mostrarToast(`${ids.length} registros ${origem} · +${kcal.toLocaleString('pt-BR')} kcal`, {
    acao: { rotulo: 'Desfazer', fn: () => { removerRegistrosRefeicao(...ids); redesenhar(); } },
  });
}

/** De ontem, só o que hoje ainda não tem. */
function copiaveisDeOntem(hoje) {
  const ontem = refeicoesDoDia(chaveDia(Date.now() - 86_400_000));
  const chave = (r) => (buscarRefeicao(r.refeicaoId) ? r.refeicaoId : `${r.nome}|${r.kcal}`);
  const jaTem = new Set(hoje.map(chave));
  return ontem.filter((r) => !jaTem.has(chave(r))).map(({ id, data, dia, ...resto }) => ({ ...resto, momento: momentoDoRegistro(resto) }));
}

// ---------------- Estimar ----------------

function blocoEstimar(momento) {
  const nome = el('input', { class: 'campo', placeholder: 'O que comeu (opcional)' });
  const prot = el('input', { class: 'campo', type: 'number', inputmode: 'numeric', placeholder: 'prot. (g)' });
  const botao = el('button', { class: 'btn-secundario btn-adicionar' }, 'Adicionar');
  const kcal = el('input', {
    class: 'campo', type: 'number', inputmode: 'numeric', placeholder: 'kcal',
    oninput: () => botao.classList.toggle('pronto', Number(kcal.value) > 0),
  });
  botao.addEventListener('click', () => {
    const k = Number(kcal.value);
    if (!k) { kcal.focus(); return; }
    registrar({ refeicaoId: 'livre', momento, nome: nome.value.trim() || 'Lançamento livre', porcao: 1, itens: [], kcal: k, proteina: Number(prot.value) || 0 });
  });
  const avulso = (n, k, p = 0) => ({ refeicaoId: 'estimativa', momento, nome: n, porcao: 1, itens: [], kcal: k, proteina: p });

  return el('div', { class: 'estimativas' },
    el('span', { class: 'grupo-rotulo' }, 'Belisco / extra'),
    el('div', { class: 'chips' },
      AJUSTES_RAPIDOS.map((k) => el('button', { class: 'chip chip-ajuste', onclick: () => registrar(avulso(`Extra +${k}`, k)) }, `+${k}`))),
    el('span', { class: 'grupo-rotulo' }, 'Refeição inteira (média)'),
    el('div', { class: 'chips' },
      ESTIMATIVAS_RAPIDAS.map((e) => el('button', { class: 'chip', onclick: () => registrar(avulso(e.nome, e.kcal, e.proteina)) }, `${e.nome} · ${e.kcal}`))),
    el('span', { class: 'grupo-rotulo' }, 'Digitar'),
    el('div', { class: 'linha-livre' }, nome, kcal, prot),
    botao,
  );
}

// ---------------- Registros (com edição) ----------------

function linhaRegistro(r) {
  const refeicao = buscarRefeicao(r.refeicaoId);
  const detalhe = r.itens.length
    ? r.itens.map((i) => (i.gramas && (r.pesado || r.refeicaoId === 'prato') ? `${i.nome} ${i.gramas}g` : i.nome)).join(', ')
      + (!r.pesado && r.porcao !== 1 ? ` (${rotuloPorcao(r.porcao)})` : '')
    : 'estimativa';

  let editor;
  if (refeicao) {
    editor = editorRefeicao(refeicao, {
      selecao: selecaoDoRegistro(refeicao, r), porcao: r.porcao, rotuloBotao: 'Salvar alterações',
      gramas: r.pesado ? Object.fromEntries(r.itens.map((i) => [i.id, i.gramas])) : null,
      aoConfirmar: (novo) => { atualizarRegistroRefeicao(r.id, novo); redesenhar(); mostrarToast('Registro atualizado'); },
    });
  } else if (r.refeicaoId === 'prato') {
    editor = editorPrato(r);
  } else {
    editor = editorAvulso(r);
  }

  return el('details', { class: 'linha-registro' },
    el('summary', {},
      el('div', { class: 'reg-info' }, el('strong', {}, r.nome), el('span', { class: 'card-meta' }, detalhe)),
      el('span', { class: 'reg-kcal' }, `${r.kcal}`, el('small', {}, ' kcal')),
      el('button', {
        class: 'btn-remover', 'aria-label': `Remover ${r.nome}`,
        onclick: (e) => {
          e.preventDefault();
          const { id, ...copia } = r;
          removerRegistrosRefeicao(id);
          redesenhar();
          mostrarToast(`${r.nome} removido`, { acao: { rotulo: 'Desfazer', fn: () => { salvarRegistroRefeicao(copia, copia.dia); redesenhar(); } } });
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
      onclick: () => { atualizarRegistroRefeicao(r.id, { kcal: Number(kcal.value) || 0, proteina: Number(prot.value) || 0 }); redesenhar(); mostrarToast('Registro atualizado'); },
    }, 'Salvar alterações'),
  );
}

/** Prato montado: edita as gramas de cada item. */
function editorPrato(r) {
  const prato = r.itens.map((i) => ({ id: i.id, gramas: i.gramas }));
  const total = el('strong', { class: 'total-ao-vivo' });
  const atualizar = () => { const t = somar(itensDoPrato(prato)); total.textContent = `${t.kcal} kcal · ${t.proteina} g proteína`; };
  atualizar();
  return el('div', { class: 'ref-corpo' },
    el('div', { class: 'grupo pesos' }, prato.map((p) => linhaGramas(buscarAlimento(p.id)?.nome ?? p.id, p, atualizar))),
    total,
    el('button', {
      class: 'btn-principal btn-registrar',
      onclick: () => { const itens = itensDoPrato(prato); atualizarRegistroRefeicao(r.id, { itens, ...somar(itens) }); redesenhar(); mostrarToast('Registro atualizado'); },
    }, 'Salvar alterações'),
  );
}

/** Linha "Nome [ 120 ] g" que atualiza o total sem redesenhar (mantém o foco). */
function linhaGramas(nome, item, aoMudar) {
  return el('label', { class: 'linha-peso' },
    el('span', {}, nome),
    el('input', {
      class: 'campo campo-g', type: 'number', inputmode: 'numeric', min: 0, step: 5, value: Math.round(item.gramas),
      oninput: (e) => { item.gramas = Number(e.target.value) || 0; aoMudar(); },
    }),
    el('small', {}, 'g'),
  );
}

// ---------------- Editor de refeição pronta (registrar/editar registro) ----------------

const rotuloOpcao = (o) => {
  const a = buscarAlimento(o.id);
  const nome = a?.nome ?? o.id;
  const qtd = o.g ? `${o.g} g` : textoQtd(o.qtd);
  return `${qtd} ${nome}${a?.conferir ? '*' : ''}`.trim();
};

function editorRefeicao(refeicao, { selecao, porcao = 1, gramas = null, rotuloBotao, aoConfirmar }) {
  const pesosPadrao = lerConfig().pesosPadrao;
  const corpo = el('div', { class: 'ref-corpo' });
  const total = el('strong', { class: 'total-ao-vivo' });
  let modoPeso = Boolean(gramas);
  const gramasAtuais = { ...(gramas ?? {}) };

  const selecionadas = () => refeicao.grupos.flatMap((g, i) => g.opcoes.filter((o) => selecao[i].has(o.id)));
  const opcoes = () => ({ gramas: modoPeso ? gramasAtuais : null, pesosPadrao });

  const botao = el('button', {
    class: 'btn-principal btn-registrar',
    onclick: () => aoConfirmar(montarRegistro(refeicao, selecao, modoPeso ? 1 : porcao, opcoes())),
  }, rotuloBotao);

  function atualizarTotal() {
    const t = somar(itensDaSelecao(refeicao, selecao, modoPeso ? 1 : porcao, opcoes()));
    total.textContent = `${t.kcal} kcal · ${t.proteina} g proteína`;
    botao.disabled = t.kcal === 0;
  }

  function desenhar() {
    if (modoPeso) for (const o of selecionadas()) gramasAtuais[o.id] ??= Math.round(gramasPadrao(refeicao, o, pesosPadrao));
    const temConferir = selecionadas().some((o) => buscarAlimento(o.id)?.conferir);

    preencher(corpo,
      ...refeicao.grupos.map((g, i) => el('div', { class: 'grupo' },
        el('span', { class: 'grupo-rotulo' }, g.rotulo, g.tipo === 'uma' ? ' (escolha 1 ou nenhum)' : ''),
        el('div', { class: 'chips' },
          g.opcoes.map((o) => el('button', {
            class: 'chip', 'aria-pressed': String(selecao[i].has(o.id)),
            onclick: () => { alternar(selecao, i, g, o.id); desenhar(); },
          }, rotuloOpcao(o)))),
      )),
      refeicao.pesavel ? el('button', {
        class: 'opcao alternar-peso', 'aria-pressed': String(modoPeso),
        onclick: () => { modoPeso = !modoPeso; desenhar(); },
      }, modoPeso ? '⚖️ Pesando em gramas' : '⚖️ Pesar em gramas') : null,
      modoPeso
        ? el('div', { class: 'grupo pesos' },
            selecionadas().map((o) => {
              const item = { gramas: gramasAtuais[o.id] };
              return linhaGramas(buscarAlimento(o.id)?.nome ?? o.id, item, () => { gramasAtuais[o.id] = item.gramas; atualizarTotal(); });
            }),
            el('button', {
              class: 'link-botao',
              onclick: () => {
                salvarPesosPadrao(refeicao.id, Object.fromEntries(selecionadas().map((o) => [o.id, gramasAtuais[o.id]])));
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
              }, rotulo)))),
      total,
      temConferir ? el('p', { class: 'card-meta' }, '* valor estimado: confira o rótulo do produto que você usa') : null,
      botao,
    );
    atualizarTotal();
  }
  desenhar();
  return corpo;
}

// ============================================================
// ÁGUA — só anotação do total do dia (não entra nas calorias)
// ============================================================

const PASSO_AGUA = 250; // ml por toque no − / +
const litros = (ml) => (ml / 1000).toLocaleString('pt-BR', { minimumFractionDigits: ml % 1000 ? 1 : 0, maximumFractionDigits: 2 });

function cartaoAgua() {
  const cartao = el('div', { class: 'card agua' });
  const desenhar = () => {
    const ml = aguaDoDia();
    const ajustar = (delta) => { salvarAgua(ml + delta); desenhar(); };
    preencher(cartao,
      el('span', { class: 'agua-rotulo' }, '💧 Água hoje'),
      el('div', { class: 'agua-controle' },
        el('button', { class: 'agua-btn', 'aria-label': 'Menos 250 ml', disabled: ml <= 0, onclick: () => ajustar(-PASSO_AGUA) }, '−'),
        el('button', { class: 'agua-valor', 'aria-label': 'Digitar litros', onclick: () => digitar() }, `${litros(ml)} L`),
        el('button', { class: 'agua-btn', 'aria-label': 'Mais 250 ml', onclick: () => ajustar(PASSO_AGUA) }, '+'),
      ),
    );
  };
  const digitar = () => {
    const ml = aguaDoDia();
    const campo = el('input', {
      type: 'number', inputmode: 'decimal', min: '0', max: '10', step: '0.1',
      class: 'agua-campo', value: ml ? String(ml / 1000) : '', placeholder: 'litros', 'aria-label': 'Litros de água hoje',
    });
    const salvar = () => {
      const valor = parseFloat(String(campo.value).replace(',', '.'));
      if (!Number.isNaN(valor)) salvarAgua(valor * 1000);
      desenhar();
    };
    campo.addEventListener('keydown', (e) => { if (e.key === 'Enter') campo.blur(); });
    campo.addEventListener('blur', salvar, { once: true });
    preencher(cartao, el('span', { class: 'agua-rotulo' }, '💧 Água hoje'), el('div', { class: 'agua-controle' }, campo, el('span', {}, 'L')));
    campo.focus();
  };
  desenhar();
  return cartao;
}

function textoMediaSemana() {
  const dias = Object.values(totaisPorDia(7));
  if (dias.length < 2) return null;
  const media = Math.round(dias.reduce((s, d) => s + d.kcal, 0) / dias.length);
  return el('p', { class: 'card-meta' }, `Média dos últimos 7 dias: ${media.toLocaleString('pt-BR')} kcal/dia (${dias.length} dias registrados)`);
}

// ============================================================
// MONTAR PRATO (busca na TACO)
// ============================================================

// O prato em construção sobrevive se você sair para cadastrar um alimento e voltar.
const pratos = {};

/** "agora" (atalho do ícone): escolhe o momento pela hora do dia. */
function momentoPelaHora() {
  const h = new Date().getHours();
  return h < 10 ? 'manha' : h < 15 ? 'almoco' : h < 18 ? 'tarde' : h < 22 ? 'jantar' : 'extra';
}

function telaMontar(momentoId = 'extra') {
  const momento = nomeMomento(momentoId === 'agora' ? momentoPelaHora() : momentoId);
  const prato = (pratos[momento.id] ??= []);
  const resultados = el('div', { class: 'resultados' });
  const listaPrato = el('div', { class: 'grupo pesos' });
  const total = el('strong', { class: 'total-ao-vivo' });
  const nomeSalvar = el('input', { class: 'campo', placeholder: 'Nome (ex.: Feijoada de sábado)' });
  let salvarComo = false;
  const blocoSalvar = el('div', { class: 'salvar-como', hidden: true }, nomeSalvar);

  const busca = el('input', {
    class: 'campo campo-busca', type: 'search', placeholder: 'Buscar alimento: arroz, frango, lasanha…',
    autocomplete: 'off', oninput: () => mostrarResultados(),
  });

  function mostrarResultados() {
    const achados = buscar(busca.value);
    if (!busca.value.trim()) { preencher(resultados); return; }
    preencher(resultados,
      achados.length === 0
        ? el('p', { class: 'card-meta' }, 'Nada encontrado. Tente outra palavra, ou ', el('a', { class: 'link', href: '#/refeicoes/alimento/novo' }, 'cadastre pelo rótulo'), '.')
        : achados.map((a) => el('button', {
            class: 'resultado', onclick: () => adicionar(a.id),
          },
            el('span', { class: 'res-nome' }, a.nome),
            el('span', { class: 'card-meta' }, `${Math.round(a.kcal)} kcal · ${a.proteina} g prot. por 100 g · ${a.fonte}`),
          )),
    );
  }

  function adicionar(id) {
    const a = buscarAlimento(id);
    prato.push({ id, gramas: a.porcaoG ?? 100 });
    busca.value = '';
    preencher(resultados);
    desenharPrato();
    busca.focus();
  }

  function atualizarTotal() {
    const t = somar(itensDoPrato(prato));
    total.textContent = prato.length ? `${t.kcal} kcal · ${t.proteina} g proteína` : 'Prato vazio: busque e toque num alimento.';
    registrarBtn.disabled = prato.length === 0;
  }

  function desenharPrato() {
    preencher(listaPrato, prato.map((item, i) => {
      const a = buscarAlimento(item.id);
      const medidas = medidasCaseiras(item.id).slice(0, 4);
      const campo = el('input', {
        class: 'campo campo-g', type: 'number', inputmode: 'numeric', min: 0, step: 5, value: Math.round(item.gramas),
        oninput: (e) => { item.gramas = Number(e.target.value) || 0; atualizarTotal(); },
      });
      return el('div', { class: 'item-prato' },
        el('div', { class: 'linha-peso' },
          el('span', {}, a?.nome ?? item.id),
          campo,
          el('button', { class: 'btn-remover', 'aria-label': 'Tirar do prato', onclick: () => { prato.splice(i, 1); desenharPrato(); } }, '✕'),
        ),
        // Medidas caseiras do IBGE: um toque preenche as gramas.
        medidas.length ? el('div', { class: 'chips chips-medida' },
          medidas.map(([nome, g]) => el('button', {
            class: 'chip', onclick: () => { item.gramas = g; campo.value = Math.round(g); atualizarTotal(); },
          }, `${nome} (${Math.round(g)} g)`))) : null,
      );
    }));
    atualizarTotal();
  }

  const registrarBtn = el('button', {
    class: 'btn-principal btn-registrar',
    onclick: () => {
      const itens = itensDoPrato(prato);
      const nome = salvarComo && nomeSalvar.value.trim() ? nomeSalvar.value.trim() : `Prato montado (${itens.length} itens)`;
      if (salvarComo) {
        if (!nomeSalvar.value.trim()) { nomeSalvar.focus(); return; }
        const nova = novaRefeicaoDePrato(nome, momento.id, prato);
        const lista = [...refeicoesAtuais(), nova];
        salvarRefeicoesProntas(lista);
        definirRefeicoes(lista);
      }
      salvarRegistroRefeicao({ refeicaoId: 'prato', momento: momento.id, nome, porcao: 1, itens, ...somar(itens) });
      pratos[momento.id] = [];
      mostrarToast(salvarComo ? `Registrado e salvo em "${momento.nome}" ✓` : `+${somar(itens).kcal} kcal · registrado`);
      location.hash = '#/refeicoes';
    },
  }, 'Registrar');

  preencher(container(),
    el('a', { class: 'voltar', href: '#/refeicoes' }, '‹ Refeições'),
    el('h2', {}, `🍳 Montar prato`),
    el('div', { class: 'opcoes-seg opcoes-5' },
      MOMENTOS.map((m) => el('a', { class: 'opcao', href: `#/refeicoes/montar/${m.id}`, 'aria-pressed': String(m.id === momento.id) }, m.emoji))),
    el('p', { class: 'card-meta' }, `Momento: ${momento.nome}. Busque os alimentos (TACO, já cozidos/prontos) e ajuste as gramas.`),
    busca,
    resultados,
    el('div', { class: 'card prato' },
      el('h3', {}, 'No prato'),
      listaPrato,
      total,
      el('button', {
        class: 'opcao', 'aria-pressed': 'false',
        onclick: (e) => {
          salvarComo = !salvarComo;
          e.currentTarget.setAttribute('aria-pressed', String(salvarComo));
          blocoSalvar.hidden = !salvarComo;
          if (salvarComo) nomeSalvar.focus();
        },
      }, '💾 Também salvar como minha refeição'),
      blocoSalvar,
      registrarBtn,
    ),
    el('p', { class: 'card-meta' }, 'Não achou? ', el('a', { class: 'link', href: '#/refeicoes/alimento/novo' }, 'Cadastre pelo rótulo da embalagem'), '.'),
  );
  desenharPrato();
}

// ============================================================
// MINHAS REFEIÇÕES E ALIMENTOS
// ============================================================

function telaMinhas() {
  const pesosPadrao = lerConfig().pesosPadrao;
  const meus = lerAlimentosPersonalizados();

  preencher(container(),
    el('a', { class: 'voltar', href: '#/refeicoes' }, '‹ Refeições'),
    el('h2', {}, '✎ Minhas refeições'),
    el('p', { class: 'card-meta' }, 'Toque para editar. ⚡ = faz parte do "Meu dia típico". Para criar uma nova, monte um prato e marque "salvar como minha refeição".'),
    ...MOMENTOS.map((m) => {
      const lista = refeicoesDoMomento(m.id);
      if (!lista.length) return null;
      return el('div', { class: 'grupo' },
        el('span', { class: 'grupo-rotulo' }, `${m.emoji} ${m.nome}`),
        lista.map((r) => el('a', { class: 'card linha-minha', href: `#/refeicoes/editar/${r.id}` },
          el('span', {}, `${r.tipico ? '⚡ ' : ''}${r.nome}`),
          el('span', { class: 'card-meta' }, `${somar(itensDaSelecao(r, selecaoPadrao(r), 1, { pesosPadrao })).kcal} kcal ›`),
        )),
      );
    }),

    el('h2', {}, '🏷️ Meus alimentos'),
    el('p', { class: 'card-meta' }, 'Produtos cadastrados pelo rótulo. Aparecem primeiro na busca.'),
    meus.length
      ? meus.map((a) => el('div', { class: 'card linha-minha' },
          el('span', {}, a.nome, el('br'), el('small', { class: 'card-meta' }, `${a.kcal} kcal · ${a.proteina} g prot. por 100 g`)),
          el('button', {
            class: 'btn-remover', 'aria-label': `Excluir ${a.nome}`,
            onclick: () => { excluirAlimentoPersonalizado(a.id); definirPersonalizados(lerAlimentosPersonalizados()); telaMinhas(); mostrarToast(`${a.nome} excluído`); },
          }, '✕')))
      : el('p', { class: 'card-meta' }, 'Nenhum ainda.'),
    el('a', { class: 'link-botao', href: '#/refeicoes/alimento/novo' }, '＋ Cadastrar alimento pelo rótulo'),
  );
}

// ---------------- Editar uma refeição pronta ----------------

function telaEditar(id) {
  const original = buscarRefeicao(id);
  if (!original) { location.hash = '#/refeicoes/minhas'; return; }
  const pesosPadrao = lerConfig().pesosPadrao;
  // Trabalha numa CÓPIA: nada muda até tocar em "Salvar".
  const r = structuredClone(original);
  // Pesos efetivos viram gramas explícitas na cópia (inclui os "meus pesos" salvos).
  for (const g of r.grupos) for (const o of g.opcoes) o.g = Math.round(gramasPadrao(original, o, pesosPadrao));

  const nome = el('input', { class: 'campo', value: r.nome });
  const corpo = el('div', { class: 'conteudo' });

  function desenhar() {
    preencher(corpo,
      el('label', { class: 'rotulo-campo' }, 'Nome'), nome,
      el('span', { class: 'rotulo-campo' }, 'Momento'),
      el('div', { class: 'opcoes-seg opcoes-5' },
        MOMENTOS.map((m) => el('button', { class: 'opcao', 'aria-pressed': String(r.momento === m.id), onclick: () => { r.momento = m.id; desenhar(); } }, m.emoji))),
      el('button', { class: 'opcao', 'aria-pressed': String(Boolean(r.tipico)), onclick: () => { r.tipico = !r.tipico; desenhar(); } },
        r.tipico ? '⚡ Faz parte do meu dia típico' : 'Não entra no dia típico'),

      ...r.grupos.map((g) => el('div', { class: 'card grupo-edicao' },
        el('strong', {}, g.rotulo, el('small', { class: 'card-meta' }, g.tipo === 'uma' ? ' · escolhe 1' : ' · vários')),
        g.opcoes.map((o, i) => el('div', { class: 'linha-opcao' },
          el('button', {
            class: 'estrela', 'aria-pressed': String(Boolean(o.padrao)), title: 'Vem marcado por padrão',
            onclick: () => { if (g.tipo === 'uma' && !o.padrao) g.opcoes.forEach((x) => { x.padrao = false; }); o.padrao = !o.padrao; desenhar(); },
          }, o.padrao ? '★' : '☆'),
          el('span', {}, buscarAlimento(o.id)?.nome ?? o.id),
          el('input', {
            class: 'campo campo-g', type: 'number', inputmode: 'numeric', min: 0, step: 5, value: o.g,
            oninput: (e) => { o.g = Number(e.target.value) || 0; },
          }),
          el('small', {}, 'g'),
          el('button', { class: 'btn-remover', onclick: () => { g.opcoes.splice(i, 1); desenhar(); } }, '✕'),
        )),
        buscaInline((id) => {
          g.opcoes.push({ id, g: buscarAlimento(id)?.porcaoG ?? 100, padrao: g.tipo !== 'uma' });
          desenhar();
        }),
      )),
      el('p', { class: 'card-meta' }, '★ = vem marcado quando você registra com um toque.'),
      el('button', {
        class: 'btn-principal btn-registrar',
        onclick: () => {
          r.nome = nome.value.trim() || r.nome;
          r.grupos = r.grupos.filter((g) => g.opcoes.length);
          const lista = refeicoesAtuais().map((x) => (x.id === r.id ? r : x));
          salvarRefeicoesProntas(lista);
          definirRefeicoes(lista);
          // As gramas agora moram na própria refeição: limpa os "meus pesos" antigos dela.
          const { [r.id]: _, ...outros } = lerConfig().pesosPadrao;
          salvarConfig({ pesosPadrao: outros });
          mostrarToast('Refeição salva ✓');
          location.hash = '#/refeicoes/minhas';
        },
      }, 'Salvar'),
      el('button', {
        class: 'btn-secundario btn-perigo',
        onclick: () => {
          const antes = refeicoesAtuais();
          const lista = antes.filter((x) => x.id !== r.id);
          salvarRefeicoesProntas(lista);
          definirRefeicoes(lista);
          location.hash = '#/refeicoes/minhas';
          mostrarToast(`"${r.nome}" excluída`, { acao: { rotulo: 'Desfazer', fn: () => { salvarRefeicoesProntas(antes); definirRefeicoes(antes); redesenhar(); } } });
        },
      }, 'Excluir refeição'),
    );
  }
  desenhar();

  preencher(container(),
    el('a', { class: 'voltar', href: '#/refeicoes/minhas' }, '‹ Minhas refeições'),
    el('h2', {}, `${r.emoji ?? '🍴'} Editar`),
    corpo,
  );
}

/** Campo de busca pequeno que chama aoEscolher(id). */
function buscaInline(aoEscolher) {
  const resultados = el('div', { class: 'resultados' });
  const campo = el('input', {
    class: 'campo', type: 'search', placeholder: '＋ adicionar alimento…', autocomplete: 'off',
    oninput: () => preencher(resultados, buscar(campo.value, 8).map((a) =>
      el('button', { class: 'resultado', onclick: () => aoEscolher(a.id) },
        el('span', { class: 'res-nome' }, a.nome), el('span', { class: 'card-meta' }, `${Math.round(a.kcal)} kcal/100 g`)))),
  });
  return el('div', { class: 'busca-inline' }, campo, resultados);
}

// ============================================================
// CADASTRAR ALIMENTO PELO RÓTULO
// ============================================================

function telaNovoAlimento() {
  const campo = (rotulo, attrs) => {
    const input = el('input', { class: 'campo', ...attrs });
    return [el('label', { class: 'rotulo-campo' }, rotulo), input];
  };
  const [lNome, nome] = campo('Nome', { placeholder: 'ex.: Danone caseiro, Pão Seven Boys' });
  const [lPorcao, porcaoG] = campo('Porção do rótulo (g ou ml)', { type: 'number', inputmode: 'decimal', placeholder: 'ex.: 50' });
  const [lKcal, kcal] = campo('Valor energético da porção (kcal)', { type: 'number', inputmode: 'decimal', placeholder: 'ex.: 130' });
  const [lProt, prot] = campo('Proteínas da porção (g)', { type: 'number', inputmode: 'decimal', placeholder: 'ex.: 4,5' });
  const aviso = el('p', { class: 'erro' });

  preencher(container(),
    el('a', { class: 'voltar', href: '#/refeicoes/minhas' }, '‹ Minhas refeições'),
    el('h2', {}, '🏷️ Cadastrar pelo rótulo'),
    el('p', { class: 'card-meta' }, 'Copie da tabela nutricional da embalagem, na coluna da PORÇÃO. O app converte para 100 g.'),
    el('div', { class: 'card conteudo' }, lNome, nome, lPorcao, porcaoG, lKcal, kcal, lProt, prot, aviso,
      el('button', {
        class: 'btn-principal btn-registrar',
        onclick: () => {
          const g = Number(porcaoG.value); const k = Number(kcal.value); const p = Number(prot.value) || 0;
          if (!nome.value.trim() || !g || !k) { aviso.textContent = 'Preencha nome, porção e kcal.'; return; }
          // 1 g de proteína = 4 kcal: se não fecha, provavelmente foi digitado errado.
          if (p * 4 > k + 1) { aviso.textContent = `Confira: ${p} g de proteína já dariam ${p * 4} kcal, mais que ${k}.`; return; }
          salvarAlimentoPersonalizado({ nome: nome.value.trim(), porcaoG: g, kcalPorcao: k, proteinaPorcao: p });
          definirPersonalizados(lerAlimentosPersonalizados());
          mostrarToast(`${nome.value.trim()} cadastrado ✓ — já aparece na busca`);
          history.back();
        },
      }, 'Salvar alimento'),
    ),
  );
  nome.focus();
}

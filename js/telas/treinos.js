// ============================================================
// telas/treinos.js — lista, detalhe e EDITOR de treinos.
//
// Rotas:
//   #/treinos                lista
//   #/treinos/<id>           detalhe (como fazer, montagem, começar)
//   #/treinos/editar/<id>    editor: ↑ ↓ reordenar, ⇄ trocar, ✕ remover,
//                            + adicionar, tempos e voltas
//
// Edição por TOQUE, não por arrastar: no celular, arrastar briga com
// a rolagem da tela e causa toques acidentais.
// ============================================================

import { treinosAtuais, obterTreino, buscarTreinoCompacto, padraoDe, definirTreinos, duplicar,
         minutosDoTreino, usaHalteres, hidratar } from '../workouts.js';
import { EXERCICIOS, CATEGORIAS, linkVideo, permitido, substitutos } from '../exercicios.js';
import { montarLado, descreverLado, pesoTotalHalter } from '../anilhas.js';
import { lerConfig, salvarTreinos } from '../store.js';
import { kcalDoTreino } from '../metabolismo.js';
import { iniciarTreino } from '../player.js';
import { cartaoSugestao } from './sugestao.js';
import { mapaDoExercicio, ehCardio } from '../mapa.js';
import { $, el, preencher, mostrarToast } from '../ui.js';

const perfilTreino = () => lerConfig().treino;

export function renderTreinos(sub, arg) {
  const container = $('treinos-conteudo');
  if (sub === 'editar') return preencher(container, editor(arg));
  if (sub && buscarTreinoCompacto(sub)) return preencher(container, detalhe(sub));
  preencher(container, lista());
}

// ---------------- Lista ----------------

function lista() {
  return [
    el('p', { class: 'subtitulo' }, 'Escolha pelo seu nível de energia hoje. Todos contam para a meta da semana.'),
    ...treinosAtuais().map((compacto) => {
      const t = obterTreino(compacto.id, perfilTreino());
      return el('a', { class: 'card card-treino', href: `#/treinos/${t.id}` },
        el('span', { class: 'card-emoji' }, t.emoji ?? '⭐'),
        el('div', {},
          el('strong', {}, t.nome),
          el('span', { class: 'card-meta' }, `${minutosDoTreino(t)} min · ${t.circuito.exercicios.length} exercícios · ${t.circuito.voltas} voltas${textoKcal(t)}`),
          el('span', { class: 'card-quando' }, t.quando),
        ),
        el('span', { class: 'card-seta' }, '›'),
      );
    }),
    el('p', { class: 'card-meta' }, '⚙️ Os treinos se adaptam ao seu equipamento e restrições em Ajustes.'),
  ];
}

// ---------------- Detalhe ----------------

function detalhe(id) {
  const treino = obterTreino(id, perfilTreino());
  const { circuito } = treino;
  return [
    el('a', { class: 'voltar', href: '#/treinos' }, '‹ Treinos'),
    el('h2', {}, `${treino.emoji ?? '⭐'} ${treino.nome}`),
    el('p', { class: 'subtitulo' }, treino.descricao),
    el('p', { class: 'resumo-treino' },
      `${minutosDoTreino(treino)} min · ${circuito.voltas} voltas · ${circuito.trabalho}s fazendo / ${circuito.transicao}s de transição`),
    blocoKcal(treino),

    // Transparência: o que mudou para caber no seu perfil.
    treino.trocas.length ? el('div', { class: 'card adaptado' },
      el('strong', {}, '🔁 Adaptado ao seu perfil'),
      el('ul', { class: 'conta' }, treino.trocas.map((t) => el('li', {}, `${t.de} → ${t.para} (${t.motivo})`))),
    ) : null,

    usaHalteres(treino) && cartaoSugestao(() => renderTreinos(id)),
    usaHalteres(treino) && blocoMontagem(),

    el('button', { class: 'btn-principal', onclick: () => iniciarTreino(treino) }, '▶ Começar'),
    el('div', { class: 'opcoes-seg' },
      el('a', { class: 'opcao', href: `#/treinos/editar/${id}` }, '✎ Editar'),
      el('button', { class: 'opcao', onclick: () => duplicarEEditar(id) }, '⧉ Duplicar'),
    ),

    el('h3', {}, 'Aquecimento'),
    ...unicos(treino.aquecimento).map((ex) => cartaoExercicio(ex)),
    el('h3', {}, `Circuito (repete ${circuito.voltas}×)`),
    ...circuito.exercicios.map((ex, i) => cartaoExercicio(ex, i + 1)),
  ];
}

function duplicarEEditar(id) {
  const novo = duplicar(buscarTreinoCompacto(id));
  const lista = [...treinosAtuais(), novo];
  salvarTreinos(lista);
  definirTreinos(lista);
  location.hash = `#/treinos/editar/${novo.id}`;
}

function textoKcal(treino) {
  const kcal = kcalDoTreino(treino, lerConfig().perfil);
  return kcal ? ` · ~${kcal} kcal` : '';
}

function blocoKcal(treino) {
  const perfil = lerConfig().perfil;
  const kcal = kcalDoTreino(treino, perfil);
  return kcal
    ? el('p', { class: 'card-meta' }, `🔥 Gasto estimado: ~${kcal} kcal além do repouso (para ${perfil.pesoKg} kg)`)
    : el('a', { class: 'link', href: '#/ajustes' }, '🔥 Informe seu peso em Ajustes para ver o gasto em calorias');
}

function blocoMontagem() {
  const { cargaHalterKg, pesoBarrinhaKg, anilhas } = lerConfig();
  const lado = montarLado(cargaHalterKg, anilhas);
  const total = pesoTotalHalter(cargaHalterKg, pesoBarrinhaKg);
  return el('div', { class: 'card montagem' },
    el('strong', {}, '🏋️ Monte os halteres antes de começar'),
    el('p', {}, `Cada lado de cada halter: ${descreverLado(lado)}`),
    el('p', { class: 'card-meta' },
      pesoBarrinhaKg
        ? `= ${total} kg por halter (${cargaHalterKg} kg de anilhas + ${pesoBarrinhaKg} kg da barrinha)`
        : `= ${cargaHalterKg} kg de anilhas por halter (+ a barrinha)`),
    el('a', { href: '#/ajustes', class: 'link' }, 'Mudar a carga em Ajustes'),
  );
}

function cartaoExercicio(ex, numero) {
  return el('details', { class: 'card exercicio' },
    el('summary', {},
      numero ? el('span', { class: 'numero' }, numero) : null,
      el('span', { class: 'ex-nome' }, ex.nome, ex.segundos ? el('small', {}, ` · ${ex.segundos}s`) : null),
      el('span', { class: 'ex-equip' }, ex.equipamento),
    ),
    el('div', { class: 'ex-corpo' },
      el('p', { class: 'ex-musculos' }, `Trabalha: ${ex.musculos}`),
      ehCardio(ex.id) ? null : el('div', { class: 'ex-mapa' }, mapaDoExercicio(ex.id)),
      el('ol', {}, ex.passos.map((p) => el('li', {}, p))),
      el('p', { class: 'ex-erros' }, el('strong', {}, '⚠️ Evite: '), ex.erros.join(' ')),
      el('p', { class: 'ex-facilitar' }, el('strong', {}, '🪶 Mais fácil: '), ex.facilitar),
      el('a', { class: 'link', href: linkVideo(ex.nome), target: '_blank', rel: 'noopener' }, '▶ Ver vídeos da execução no YouTube'),
    ),
  );
}

function unicos(lista) {
  const vistos = new Set();
  return lista.filter((e) => !vistos.has(e.id) && vistos.add(e.id));
}

// ============================================================
// EDITOR
// ============================================================

function editor(id) {
  const original = buscarTreinoCompacto(id);
  if (!original) { location.hash = '#/treinos'; return []; }
  const t = structuredClone(original); // nada muda até "Salvar"
  const perfil = perfilTreino();
  const corpo = el('div', { class: 'conteudo' });
  const nome = el('input', { class: 'campo', value: t.nome });
  let abertoTroca = null;      // 'aq-2' / 'ci-0': qual linha mostra substitutos
  let abertoAdicionar = null;  // 'aq' | 'ci'
  let categoriaAdicionar = null;

  const escolha = (rotulo, valores, atual, aoEscolher, sufixo = '') => el('div', { class: 'grupo' },
    el('span', { class: 'grupo-rotulo' }, rotulo),
    el('div', { class: `opcoes-seg opcoes-${valores.length}` },
      valores.map((v) => el('button', { class: 'opcao', 'aria-pressed': String(atual === v), onclick: () => { aoEscolher(v); desenhar(); } }, `${v}${sufixo}`))));

  /** Uma linha de exercício com ↑ ↓ ⇄ ✕. lista = array do treino; chave = 'aq' | 'ci'. */
  function linha(lista, i, chave) {
    const item = lista[i];
    const exId = chave === 'aq' ? item.id : item;
    const ex = EXERCICIOS[exId];
    const marca = `${chave}-${i}`;
    const mover = (d) => { const j = i + d; if (j < 0 || j >= lista.length) return; [lista[i], lista[j]] = [lista[j], lista[i]]; abertoTroca = null; desenhar(); };
    const trocarPor = (novoId) => { if (chave === 'aq') lista[i] = { ...item, id: novoId }; else lista[i] = novoId; abertoTroca = null; desenhar(); };
    const aviso = permitido(exId, perfil) ? null : el('small', { class: 'aviso-perfil' }, ' · será adaptado ao seu perfil');

    return el('div', { class: 'linha-editor' },
      el('div', { class: 'linha-editor-topo' },
        el('div', { class: 'setas' },
          el('button', { class: 'mini', disabled: i === 0, 'aria-label': 'Subir', onclick: () => mover(-1) }, '↑'),
          el('button', { class: 'mini', disabled: i === lista.length - 1, 'aria-label': 'Descer', onclick: () => mover(1) }, '↓'),
        ),
        el('span', { class: 'linha-editor-nome' }, ex?.nome ?? exId, aviso),
        chave === 'aq' ? el('input', {
          class: 'campo campo-seg', type: 'number', inputmode: 'numeric', min: 10, max: 300, step: 5, value: item.segundos,
          oninput: (e) => { item.segundos = Number(e.target.value) || 30; },
        }) : null,
        chave === 'aq' ? el('small', {}, 's') : null,
        el('button', { class: 'mini', 'aria-label': 'Trocar', 'aria-pressed': String(abertoTroca === marca), onclick: () => { abertoTroca = abertoTroca === marca ? null : marca; desenhar(); } }, '⇄'),
        el('button', { class: 'mini', 'aria-label': 'Remover', onclick: () => { lista.splice(i, 1); abertoTroca = null; desenhar(); } }, '✕'),
      ),
      abertoTroca === marca ? el('div', { class: 'chips substitutos' },
        substitutos(exId, perfil).map((s) => el('button', { class: 'chip', onclick: () => trocarPor(s.id) }, s.nome)),
      ) : null,
    );
  }

  /** "+ Adicionar exercício": escolhe a categoria, depois o exercício (só os possíveis no seu perfil). */
  function blocoAdicionar(chave, lista) {
    if (abertoAdicionar !== chave) {
      return el('button', { class: 'link-botao', onclick: () => { abertoAdicionar = chave; categoriaAdicionar = null; desenhar(); } }, '＋ Adicionar exercício');
    }
    const cats = chave === 'aq' ? ['aquecimento', 'cardio'] : ['pernas', 'empurrar', 'puxar', 'core', 'cardio'];
    const opcoes = Object.entries(EXERCICIOS)
      .filter(([eid, e]) => e.categoria === categoriaAdicionar && permitido(eid, perfil));
    return el('div', { class: 'card adicionar' },
      el('div', { class: 'chips' },
        cats.map((c) => el('button', { class: 'chip', 'aria-pressed': String(categoriaAdicionar === c), onclick: () => { categoriaAdicionar = c; desenhar(); } }, CATEGORIAS[c]))),
      categoriaAdicionar ? el('div', { class: 'chips' },
        opcoes.map(([eid, e]) => el('button', {
          class: 'chip',
          onclick: () => { lista.push(chave === 'aq' ? { id: eid, segundos: 30 } : eid); abertoAdicionar = null; desenhar(); },
        }, `＋ ${e.nome}`))) : el('p', { class: 'card-meta' }, 'Escolha um grupo.'),
      el('button', { class: 'link-botao', onclick: () => { abertoAdicionar = null; desenhar(); } }, 'Fechar'),
    );
  }

  function desenhar() {
    const previa = hidratar(t);
    const ehPadrao = Boolean(padraoDe(t.id));
    preencher(corpo,
      el('label', { class: 'rotulo-campo' }, 'Nome'), nome,
      escolha('Tempo fazendo', [30, 40, 45, 60], t.circuito.trabalho, (v) => { t.circuito.trabalho = v; }, 's'),
      escolha('Descanso / transição', [10, 15, 20, 30], t.circuito.transicao, (v) => { t.circuito.transicao = v; }, 's'),
      escolha('Voltas', [1, 2, 3, 4, 5], t.circuito.voltas, (v) => { t.circuito.voltas = v; }),
      el('p', { class: 'card-meta' }, `≈ ${minutosDoTreino(previa)} min no total`),

      el('h3', {}, 'Aquecimento'),
      ...t.aquecimento.map((_, i) => linha(t.aquecimento, i, 'aq')),
      blocoAdicionar('aq', t.aquecimento),

      el('h3', {}, 'Circuito'),
      ...t.circuito.exercicios.map((_, i) => linha(t.circuito.exercicios, i, 'ci')),
      blocoAdicionar('ci', t.circuito.exercicios),

      el('p', { class: 'card-meta' }, 'Dica: mantenha a mesma base por algumas semanas. Trocar tudo sempre atrapalha a evolução de carga.'),
      el('button', {
        class: 'btn-principal btn-registrar', disabled: t.circuito.exercicios.length === 0,
        onclick: () => {
          t.nome = nome.value.trim() || t.nome;
          const lista = treinosAtuais().map((x) => (x.id === t.id ? t : x));
          salvarTreinos(lista);
          definirTreinos(lista);
          mostrarToast('Treino salvo ✓');
          location.hash = `#/treinos/${t.id}`;
        },
      }, 'Salvar treino'),
      ehPadrao
        ? el('button', {
            class: 'btn-secundario',
            onclick: () => {
              const lista = treinosAtuais().map((x) => (x.id === t.id ? structuredClone(padraoDe(t.id)) : x));
              salvarTreinos(lista);
              definirTreinos(lista);
              mostrarToast('Treino restaurado ao padrão');
              location.hash = `#/treinos/${t.id}`;
            },
          }, '↺ Restaurar o padrão')
        : el('button', {
            class: 'btn-secundario btn-perigo',
            onclick: () => {
              const antes = treinosAtuais();
              const lista = antes.filter((x) => x.id !== t.id);
              salvarTreinos(lista);
              definirTreinos(lista);
              location.hash = '#/treinos';
              mostrarToast(`"${t.nome}" excluído`, { acao: { rotulo: 'Desfazer', fn: () => { salvarTreinos(antes); definirTreinos(antes); location.hash = `#/treinos/${t.id}`; } } });
            },
          }, 'Excluir treino'),
    );
  }
  desenhar();

  return [
    el('a', { class: 'voltar', href: `#/treinos/${id}` }, '‹ Voltar'),
    el('h2', {}, `✎ ${t.emoji ?? '⭐'} Editar treino`),
    corpo,
  ];
}

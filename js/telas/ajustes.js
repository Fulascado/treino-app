// ============================================================
// telas/ajustes.js — voz, carga dos halteres, meta e backup.
// ============================================================

import { PERFIS_VOZ, fala } from '../falas.js';
import { iniciarAudio, definirPerfilVoz, falar } from '../voice.js';
import { cargasPossiveis, montarLado, descreverLado } from '../anilhas.js';
import { lerConfig, salvarConfig, salvarPerfil, salvarPerfilTreino, exportarJSON, analisarBackup, importarBackup, lerRefeicoesProntas, lerAlimentosPersonalizados, lerTreinosSalvos } from '../store.js';
import { EQUIPAMENTOS } from '../exercicios.js';
import { definirTreinos, adaptar, treinosAtuais } from '../workouts.js';
import { ROTINAS, OBJETIVOS, formatarKcal } from '../metabolismo.js';
import { metasDeHoje } from '../resumo.js';
import { definirRefeicoes } from '../refeicoes.js';
import { definirPersonalizados } from '../catalogo.js';
import { $, el, preencher, mostrarToast } from '../ui.js';

export function renderAjustes() {
  const config = lerConfig();

  preencher($('ajustes-conteudo'),
    secaoPerfil(config.perfil),
    secaoTreino(config.treino),
    secaoLembrete(config.treino),

    secao('🔊 Voz do treino', 'Toque numa opção para escolher e ouvir.',
      el('div', { class: 'opcoes-seg opcoes-3' },
        Object.entries(PERFIS_VOZ).map(([chave, perfil]) =>
          el('button', {
            class: 'opcao', 'aria-pressed': String(config.modoVoz === chave),
            onclick: () => escolherVoz(chave),
          }, perfil.rotulo)),
      ),
      el('button', {
        class: 'opcao', 'aria-pressed': String(config.bipes !== false),
        onclick: () => { salvarConfig({ bipes: config.bipes === false }); renderAjustes(); },
      }, config.bipes !== false ? '🔔 Bipes de contagem ligados' : '🔕 Bipes desligados'),
      el('button', {
        class: 'opcao', 'aria-pressed': String(config.vibrar !== false),
        onclick: () => { salvarConfig({ vibrar: config.vibrar === false }); renderAjustes(); },
      }, config.vibrar !== false ? '📳 Vibração no 3-2-1 ligada' : '📴 Vibração desligada'),
    ),

    secao('🏋️ Carga dos halteres', 'Quanto de anilha em CADA halter. O app mostra como montar.',
      el('select', { class: 'campo', onchange: (e) => { salvarConfig({ cargaHalterKg: Number(e.target.value) }); renderAjustes(); } },
        cargasPossiveis(config.anilhas).map((kg) =>
          el('option', { value: kg, selected: kg === config.cargaHalterKg }, `${kg} kg de anilhas por halter`))),
      el('p', { class: 'card-meta' }, `Cada lado: ${descreverLado(montarLado(config.cargaHalterKg, config.anilhas))}`),

      el('label', { class: 'rotulo-campo' }, 'Peso de cada barrinha vazia (kg)'),
      el('input', {
        class: 'campo', type: 'number', min: 0, max: 10, step: 0.5, inputmode: 'decimal',
        placeholder: 'ex.: 1,5', value: config.pesoBarrinhaKg ?? '',
        onchange: (e) => salvarConfig({ pesoBarrinhaKg: e.target.value ? Number(e.target.value) : null }),
      }),
      el('p', { class: 'card-meta' },
        `Anilhas cadastradas: ${Object.entries(config.anilhas).map(([kg, n]) => `${n}× ${kg} kg`).join(', ')}`),
    ),

    secao('🎯 Meta semanal', 'Quantos treinos por semana (qualquer nível conta).',
      el('div', { class: 'opcoes-seg opcoes-4' },
        [2, 3, 4, 5].map((n) =>
          el('button', {
            class: 'opcao', 'aria-pressed': String(config.metaSemanal === n),
            onclick: () => { salvarConfig({ metaSemanal: n }); renderAjustes(); },
          }, String(n)))),
    ),

    secao('💾 Backup', `Seus dados ficam só neste celular. ${config.ultimoBackup ? `Último backup: ${new Date(config.ultimoBackup).toLocaleDateString('pt-BR')}.` : 'Você ainda não fez nenhum backup.'}`,
      el('div', { class: 'opcoes-seg' },
        el('button', { class: 'opcao', onclick: baixarBackup }, '⬇️ Baixar backup'),
        el('button', { class: 'opcao', onclick: () => $('arquivo-backup').click() }, '⬆️ Restaurar'),
      ),
      el('input', { id: 'arquivo-backup', type: 'file', accept: '.json,application/json', hidden: true, onchange: escolherArquivo }),
      el('div', { id: 'confirmar-backup' }),
    ),
  );
}

// ---------------- Perfil (peso, altura...) ----------------

function secaoPerfil(perfil) {
  const resultado = el('div', { class: 'resultado-metas' });
  const atualizar = () => preencher(resultado, resumoMetas());
  atualizar();

  // Campos numéricos: salvam ao sair do campo e só atualizam o
  // resumo (redesenhar tudo tiraria o foco do próximo campo).
  const campo = (rotulo, chave, attrs) => [
    el('label', { class: 'rotulo-campo' }, rotulo),
    el('input', {
      class: 'campo', type: 'number', inputmode: 'decimal', value: perfil[chave] ?? '', ...attrs,
      onchange: (e) => { salvarPerfil({ [chave]: e.target.value ? Number(e.target.value) : null }); atualizar(); },
    }),
  ];

  // Botões de escolha: salvam e redesenham a tela.
  const escolha = (chave, opcoes, classe = '') => el('div', { class: `opcoes-seg ${classe}` },
    Object.entries(opcoes).map(([valor, rotulo]) =>
      el('button', {
        class: 'opcao', 'aria-pressed': String(perfil[chave] === valor),
        onclick: () => { salvarPerfil({ [chave]: valor }); renderAjustes(); },
      }, rotulo)));

  return secao('👤 Seu perfil', 'Usado para calcular calorias do treino e suas metas do dia. Fica só no seu celular.',
    el('div', { class: 'grade-campos' },
      el('div', {}, campo('Peso (kg)', 'pesoKg', { min: 30, max: 250, step: 0.1, placeholder: 'ex.: 82' })),
      el('div', {}, campo('Altura (cm)', 'alturaCm', { min: 120, max: 230, step: 1, placeholder: 'ex.: 175' })),
      el('div', {}, campo('Idade', 'idade', { min: 14, max: 100, step: 1, placeholder: 'ex.: 30' })),
    ),
    el('label', { class: 'rotulo-campo' }, 'Sexo (muda a fórmula do gasto)'),
    escolha('sexo', { m: 'Masculino', f: 'Feminino' }),
    el('label', { class: 'rotulo-campo' }, 'Sua rotina fora do treino'),
    escolha('rotina', Object.fromEntries(Object.entries(ROTINAS).map(([k, v]) => [k, v.rotulo])), 'opcoes-lista'),
    el('label', { class: 'rotulo-campo' }, 'Objetivo'),
    escolha('objetivo', Object.fromEntries(Object.entries(OBJETIVOS).map(([k, v]) => [k, v.rotulo])), 'opcoes-lista'),
    resultado,
  );
}

function resumoMetas() {
  const m = metasDeHoje();
  if (!m) return el('p', { class: 'card-meta' }, 'Preencha peso, altura, idade e sexo para ver suas metas.');
  const calibrado = m.fonteGasto === 'calibrado';
  return [
    el('div', { class: 'metas-grade' },
      el('div', {}, el('span', {}, 'Meta de hoje'), el('strong', {}, formatarKcal(m.metaKcal))),
      el('div', {}, el('span', {}, 'Proteína'), el('strong', {}, `${m.proteinaG} g`)),
    ),
    el('ul', { class: 'conta' },
      el('li', {}, `Gasto basal (Mifflin-St Jeor): ${formatarKcal(m.basal)}`),
      el('li', {}, calibrado
        ? `Gasto da rotina MEDIDO pelos seus dados: ${formatarKcal(m.gastoRotina)} (fórmula daria ${formatarKcal(m.gastoFormula)})`
        : `Com a rotina (fator FAO): ${formatarKcal(m.gastoRotina)} — faixa provável ${formatarKcal(m.faixaGasto[0])}–${formatarKcal(m.faixaGasto[1])}`),
      m.kcalTreinosHoje ? el('li', {}, `+ treino de hoje: ${formatarKcal(m.kcalTreinosHoje)}`) : null,
      el('li', {}, `Proteína: ${m.pesoReferencia} kg de referência × fator do objetivo (faixa útil ${m.proteinaFaixa[0]}–${m.proteinaFaixa[1]} g)`),
    ),
    el('p', { class: 'card-meta' }, calibrado
      ? '✓ Meta calibrada com o seu peso real.'
      : 'Equações erram ±10% de pessoa para pessoa. Registre o peso em Histórico: em ~4 semanas o app mede o SEU gasto real.'),
  ];
}

// ---------------- Perfil de treino ----------------

/**
 * Equipamento, nível e restrições: é isso que decide QUAIS exercícios
 * o app usa (peso e idade servem para calorias, não para escolher exercício).
 */
function secaoTreino(t) {
  const mudar = (parcial) => { salvarPerfilTreino(parcial); renderAjustes(); };
  const trocas = treinosAtuais().flatMap((tr) => adaptar(tr, lerConfig().treino).trocas);

  return secao('🏋️ Seu treino', 'Os treinos se adaptam sozinhos a isto: trocam o que você não tem ou não deve fazer.',
    el('span', { class: 'rotulo-campo' }, 'Equipamentos que você tem'),
    el('div', { class: 'chips' },
      Object.entries(EQUIPAMENTOS).map(([id, rotulo]) => {
        const tem = t.equipamentos.includes(id);
        return el('button', {
          class: 'chip', 'aria-pressed': String(tem),
          onclick: () => mudar({ equipamentos: tem ? t.equipamentos.filter((x) => x !== id) : [...t.equipamentos, id] }),
        }, rotulo);
      })),
    el('span', { class: 'rotulo-campo' }, 'Nível'),
    el('div', { class: 'opcoes-seg' },
      [['iniciante', 'Iniciante'], ['intermediario', 'Intermediário']].map(([v, r]) =>
        el('button', { class: 'opcao', 'aria-pressed': String(t.nivel === v), onclick: () => mudar({ nivel: v }) }, r))),
    el('p', { class: 'card-meta' }, 'Iniciante usa versões mais fáceis (ex.: flexão inclinada no lugar da flexão no chão).'),
    el('button', {
      class: 'opcao', 'aria-pressed': String(t.evitarImpacto),
      onclick: () => mudar({ evitarImpacto: !t.evitarImpacto }),
    }, t.evitarImpacto ? '🦵 Evitando impacto (sem saltos e corda)' : '🦵 Evitar impacto (joelho/tornozelo)'),
    trocas.length
      ? el('p', { class: 'card-meta' }, `🔁 ${trocas.length} troca(s) automáticas nos seus treinos — veja em cada treino.`)
      : el('p', { class: 'card-meta' }, '✓ Todos os treinos cabem no seu perfil, sem trocas.'),
  );
}

// ---------------- Lembrete (Rotinas da Samsung) ----------------

/** Horário habitual -> instruções da Rotina já com o SEU horário. */
function secaoLembrete(t) {
  const campo = el('input', {
    class: 'campo', type: 'time', value: t.horario,
    onchange: (e) => { salvarPerfilTreino({ horario: e.target.value }); renderAjustes(); },
  });
  return secao('⏰ Lembrete diário', 'O app web não consegue se abrir sozinho num horário. O seu celular consegue: crie uma Rotina uma vez.',
    el('label', { class: 'rotulo-campo' }, 'Hora habitual do treino'), campo,
    el('p', { class: 'card-meta' }, 'Perto dessa hora, o Início mostra "É a sua hora. 🎯".'),
    el('details', { class: 'passos-rotina' },
      el('summary', { class: 'link-botao' }, `Como criar a Rotina das ${t.horario} (Samsung)`),
      el('ol', {},
        el('li', {}, 'Instale o app pelo Chrome (⋮ → Instalar app), se ainda não instalou.'),
        el('li', {}, 'Abra Configurações → Modos e Rotinas → aba Rotinas → ＋.'),
        el('li', {}, `Em "Se": Hora → ${t.horario} → repetir de segunda a sexta.`),
        el('li', {}, 'Em "Então": Apps → Abrir um app → escolha "Treino".'),
        el('li', {}, 'Salve com um nome, por exemplo "Hora do treino".'),
      ),
      el('p', { class: 'card-meta' }, 'Quer um toque a menos? Segure o ícone do app e arraste o atalho "▶ Treinar" para a tela inicial.'),
    ),
  );
}

function secao(titulo, descricao, ...conteudo) {
  return el('section', { class: 'card secao-ajuste' },
    el('h3', {}, titulo),
    el('p', { class: 'card-meta' }, descricao),
    ...conteudo);
}

function escolherVoz(chave) {
  salvarConfig({ modoVoz: chave });
  iniciarAudio();
  definirPerfilVoz(PERFIS_VOZ[chave]);
  if (PERFIS_VOZ[chave].silencio) mostrarToast('Voz desligada: o treino segue só com bipes e a tela');
  else falar(fala(chave, 'teste'), { interromper: true });
  renderAjustes();
}

/** Lê o arquivo, VALIDA, e só substitui depois de você confirmar. */
async function escolherArquivo(e) {
  const arquivo = e.target.files[0];
  e.target.value = ''; // permite escolher o mesmo arquivo de novo
  if (!arquivo) return;
  const area = $('confirmar-backup');
  try {
    const { dados, treinos, refeicoes } = analisarBackup(await arquivo.text());
    preencher(area, el('div', { class: 'card confirmar' },
      el('p', {}, `Backup com ${treinos} treinos e ${refeicoes} refeições.`),
      el('p', { class: 'card-meta' }, 'Isso SUBSTITUI os dados atuais deste celular.'),
      el('div', { class: 'opcoes-seg' },
        el('button', { class: 'opcao', 'aria-pressed': 'true', onclick: () => {
          if (importarBackup(dados)) {
            definirRefeicoes(lerRefeicoesProntas());
            definirPersonalizados(lerAlimentosPersonalizados());
            definirTreinos(lerTreinosSalvos());
            mostrarToast('Backup restaurado ✓');
            renderAjustes();
          }
        } }, 'Substituir'),
        el('button', { class: 'opcao', onclick: () => preencher(area) }, 'Cancelar'),
      ),
    ));
  } catch (erro) {
    preencher(area, el('p', { class: 'erro' }, `⚠️ ${erro.message}`));
  }
}

function baixarBackup() {
  // Blob = um "arquivo" criado na memória; o link com download o salva.
  const blob = new Blob([exportarJSON()], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = el('a', { href: url, download: `treino-backup-${new Date().toISOString().slice(0, 10)}.json` });
  link.click();
  URL.revokeObjectURL(url);
  salvarConfig({ ultimoBackup: new Date().toISOString() });
  mostrarToast('Backup baixado ✓ — guarde no Drive ou mande para você mesmo');
}

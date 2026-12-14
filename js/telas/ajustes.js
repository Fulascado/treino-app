// ============================================================
// telas/ajustes.js — voz, carga dos halteres, meta e backup.
// ============================================================

import { PERFIS_VOZ, fala } from '../falas.js';
import { iniciarAudio, definirPerfilVoz, falar } from '../voice.js';
import { cargasPossiveis, montarLado, descreverLado } from '../anilhas.js';
import { lerConfig, salvarConfig, exportarJSON } from '../store.js';
import { $, el, preencher } from '../ui.js';

export function renderAjustes() {
  const config = lerConfig();

  preencher($('ajustes-conteudo'),
    secao('🔊 Voz do treino', 'Toque numa opção para escolher e ouvir.',
      el('div', { class: 'opcoes-seg' },
        Object.entries(PERFIS_VOZ).map(([chave, perfil]) =>
          el('button', {
            class: 'opcao', 'aria-pressed': String(config.modoVoz === chave),
            onclick: () => escolherVoz(chave),
          }, perfil.rotulo)),
      ),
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

    secao('💾 Backup', 'Seus dados ficam só neste celular. Baixe uma cópia de vez em quando.',
      el('button', { class: 'btn-secundario', onclick: baixarBackup }, 'Baixar backup (.json)'),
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
  falar(fala(chave, 'teste'), { interromper: true });
  renderAjustes();
}

function baixarBackup() {
  // Blob = um "arquivo" criado na memória; o link com download o salva.
  const blob = new Blob([exportarJSON()], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = el('a', { href: url, download: `treino-backup-${new Date().toISOString().slice(0, 10)}.json` });
  link.click();
  URL.revokeObjectURL(url);
}

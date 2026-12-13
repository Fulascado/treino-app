// ============================================================
// falas.js — O QUE a voz diz, separado de COMO ela fala (voice.js).
//
// Cada evento do treino tem uma lista de frases; sorteamos uma
// a cada vez para não ficar repetitivo. Para criar um novo
// "personagem", basta adicionar um perfil aqui — o resto do app
// não muda.
// ============================================================

// pitch < 1 = mais grave; rate > 1 = mais rápido (soa mais "urgente").
export const PERFIS_VOZ = {
  sargento: { rotulo: 'Sargento 🪖', pitch: 0.7, rate: 1.2 },
  calmo:    { rotulo: 'Calmo 🧘',    pitch: 1.0, rate: 1.05 },
};

const FALAS = {
  calmo: {
    aquecimento: (ex, s) => [`${ex}. ${s} segundos.`],
    volta:       (v, t) => [`Volta ${v} de ${t}.`],
    preparar:    (ex) => [`Prepare: ${ex}.`],
    vai:         ['Vai!'],
    metade:      ['Metade.'],
    cincoMin:    ['Cinco minutos. Já conta. Se quiser, continue.'],
    pausa:       ['Pausado.'],
    fim:         ['Treino concluído. Mandou bem!'],
    encerrou:    ['Valeu! Treino registrado.'],
    parouCedo:   ['Tudo bem. Amanhã tem mais.'],
    teste:       ['Oi. Eu vou te acompanhar no treino.'],
  },

  sargento: {
    aquecimento: (ex, s) => [
      `${ex}! ${s} segundos! Acorda esse corpo, soldado!`,
      `${ex}! Mexe! O sofá não vai te deixar mais forte!`,
    ],
    volta: (v, t) => [`Volta ${v} de ${t}!`, `Rodada ${v}! Ninguém fica para trás!`],
    preparar: (ex) => [
      `Posição! ${ex}!`,
      `Próxima missão: ${ex}!`,
      `${ex}! Respira, que já vem!`,
    ],
    vai: ['VAI! VAI! VAI!', 'AGORA, SOLDADO!', 'MEXE!', 'SEM MOLEZA!'],
    metade: [
      'Metade! Não ouse parar!',
      'Metade! Aguenta firme!',
      'Metade! É só isso que você tem?',
    ],
    cincoMin: ['Cinco minutos! Já conta. Mas soldado de verdade termina a missão!'],
    pausa: ['Pausa?! Tá bom. Mas eu tô de olho em você!'],
    fim: [
      'MISSÃO CUMPRIDA! Dispensado, soldado. Vai descansar!',
      'Isso, soldado! Hoje você venceu o sofá!',
    ],
    encerrou: ['Recuo autorizado! Treino registrado, soldado.'],
    parouCedo: ['Recuando, soldado?! Amanhã eu te quero aqui de novo!'],
    teste: ['ATENÇÃO, SOLDADO! A partir de hoje, quem manda nesse treino sou eu!'],
  },
};

/** Sorteia uma frase do perfil para o evento. Cai no "calmo" se faltar. */
export function fala(perfil, evento, ...args) {
  const banco = FALAS[perfil]?.[evento] ?? FALAS.calmo[evento];
  const lista = typeof banco === 'function' ? banco(...args) : banco;
  return lista[Math.floor(Math.random() * lista.length)];
}

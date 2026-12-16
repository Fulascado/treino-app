// ============================================================
// falas.js — O QUE a voz diz, separado de COMO ela fala (voice.js).
//
// Cada fala é { texto, arquivo }:
//   - arquivo: nome do MP3 (sem extensão) na pasta do perfil
//   - texto:   reserva — se o MP3 não existir, a voz do celular lê isto
// Assim você pode gravar os áudios aos poucos sem quebrar nada.
// Os textos com tags para o ElevenLabs estão em audio/sargento/ROTEIRO.md
// ============================================================

// pitch < 1 = mais grave; rate > 1 = mais rápido (só afeta a voz do celular).
export const PERFIS_VOZ = {
  sargento: { rotulo: 'Sargento 🪖', pitch: 0.7, rate: 1.2,  pastaAudio: 'audio/sargento' },
  calmo:    { rotulo: 'Calmo 🧘',    pitch: 1.0, rate: 1.05, pastaAudio: null },
  // Sem voz: o app continua funcionando só com bipes (ou em silêncio, se os bipes estiverem desligados).
  mudo:     { rotulo: 'Sem voz 🔇',  pitch: 1.0, rate: 1.0,  pastaAudio: null, silencio: true },
};

/** "Rotação de ombros" -> "rotacao-de-ombros" (nome de arquivo seguro). */
export const slug = (texto) => texto
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

// Atalho para escrever as listas: F('texto', 'arquivo')
const F = (texto, arquivo = null) => ({ texto, arquivo });

const FALAS = {
  calmo: {
    // Sem dizer o tempo: você pode mudar o tempo no editor e a voz nunca erra.
    aquecimento: (ex) => [F(`${ex}.`)],
    volta:       (v, t) => [F(`Volta ${v} de ${t}.`)],
    preparar:    (ex) => [F(`Prepare: ${ex}.`)],
    vai:         [F('Vai!')],
    metade:      [F('Metade.')],
    cincoMin:    [F('Cinco minutos. Já conta. Se quiser, continue.')],
    pausa:       [F('Pausado.')],
    mais15:      [F('Mais quinze segundos. Respire fundo.'), F('Sem pressa. Recupere o fôlego.')],
    fim:         [F('Treino concluído. Mandou bem!')],
    encerrou:    [F('Valeu! Treino registrado.')],
    parouCedo:   [F('Tudo bem. Amanhã tem mais.')],
    teste:       [F('Oi. Eu vou te acompanhar no treino.')],
    inicio:      [F('Prepare-se. Começamos em cinco segundos.'), F('Bora começar. Celular no chão, respira.')],
    inicioBaixa: [
      F('Dia difícil, e mesmo assim você deu o play. Isso já é o mais importante.'),
      F('Hoje é leve. Sem pressa nenhuma.'),
      F('Cansado e aqui mesmo assim. Vamos devagar.'),
    ],
  },

  sargento: {
    // Arquivos novos (aquece-*) SEM o tempo; os antigos (aquecimento-*) diziam "60 segundos".
    aquecimento: (ex) => [F(`${ex}! Acorda esse corpo, soldado!`, `aquece-${slug(ex)}`)],
    // Treinos de 2 voltas usam os arquivos originais (volta-1, volta-2);
    // os de 3 voltas têm arquivos próprios (volta-1-de-3...).
    volta:       (v, t) => [F(`Volta ${v} de ${t}!`, t === 2 ? `volta-${v}` : `volta-${v}-de-${t}`)],
    preparar:    (ex) => [F(`Posição! ${ex}!`, `preparar-${slug(ex)}`)],
    vai: [
      F('VAI! VAI! VAI!', 'vai-1'),
      F('AGORA, SOLDADO!', 'vai-2'),
      F('MEXE!', 'vai-3'),
      F('SEM MOLEZA!', 'vai-4'),
    ],
    metade: [
      F('Metade! Não ouse parar!', 'metade-1'),
      F('Metade! Aguenta firme!', 'metade-2'),
      F('Metade! É só isso que você tem?', 'metade-3'),
    ],
    cincoMin:  [F('Cinco minutos! Já conta. Mas soldado de verdade termina a missão!', 'cinco-minutos')],
    pausa:     [F('Pausa?! Tá bom. Mas eu tô de olho em você!', 'pausa')],
    mais15: [
      F('Quinze segundos, soldado. Respira fundo e volta mais forte!', 'mais15-1'),
      F('Recupera o fôlego. Soldado esperto não quebra no meio da missão!', 'mais15-2'),
    ],
    fim: [
      F('MISSÃO CUMPRIDA! Dispensado, soldado. Vai descansar!', 'fim-1'),
      F('Isso, soldado! Hoje você venceu o sofá!', 'fim-2'),
    ],
    encerrou:  [F('Recuo autorizado! Treino registrado, soldado.', 'encerrou')],
    parouCedo: [F('Recuando, soldado?! Amanhã eu te quero aqui de novo!', 'parou-cedo')],
    teste:     [F('ATENÇÃO, SOLDADO! A partir de hoje, quem manda nesse treino sou eu!', 'teste')],
    inicio: [
      F('Em posição, soldado! Cinco segundos!', 'inicio-1'),
      F('Celular no chão! Começamos já!', 'inicio-2'),
    ],
    // Energia baixa: o sargento reconhece o esforço de ter começado.
    inicioBaixa: [
      F('Cansado e mesmo assim apareceu. Isso é disciplina, soldado!', 'inicio-baixa-1'),
      F('Hoje a missão é curta. O difícil você já fez: deu o play!', 'inicio-baixa-2'),
      F('Soldado cansado que treina vale por dois. Vamos!', 'inicio-baixa-3'),
    ],
  },
};

function listaDe(perfil, evento, args) {
  const banco = FALAS[perfil]?.[evento] ?? FALAS.calmo[evento];
  return typeof banco === 'function' ? banco(...args) : banco;
}

// Última fala sorteada por evento: nunca repetir a mesma duas vezes seguidas.
const ultima = {};

/** Sorteia uma fala { texto, arquivo } do perfil para o evento (sem repetir a anterior). */
export function fala(perfil, evento, ...args) {
  const lista = listaDe(perfil, evento, args);
  const chave = `${perfil}:${evento}`;
  const opcoes = lista.length > 1 ? lista.filter((f) => f.texto !== ultima[chave]) : lista;
  const escolhida = opcoes[Math.floor(Math.random() * opcoes.length)];
  ultima[chave] = escolhida.texto;
  return escolhida;
}

/**
 * Todos os arquivos que um treino pode usar — para pré-carregar
 * no início e não ter atraso na hora de tocar.
 */
export function arquivosDoTreino(perfil, treino) {
  const nomes = new Set();
  const add = (lista) => lista.forEach((f) => f.arquivo && nomes.add(f.arquivo));

  for (const [evento, banco] of Object.entries(FALAS[perfil] ?? {})) {
    if (typeof banco !== 'function') add(banco);
    else if (evento === 'aquecimento') treino.aquecimento.forEach((e) => add(banco(e.nome)));
    else if (evento === 'preparar') treino.circuito.exercicios.forEach((e) => add(banco(e.nome)));
    else if (evento === 'volta') for (let v = 1; v <= treino.circuito.voltas; v++) add(banco(v, treino.circuito.voltas));
  }
  return [...nomes];
}

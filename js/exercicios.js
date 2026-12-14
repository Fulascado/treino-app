// ============================================================
// exercicios.js — CATÁLOGO: cada exercício descrito uma única vez.
//
// Os treinos (workouts.js) só apontam para estes ids. Assim a
// explicação de "como fazer" fica num lugar só, e um mesmo
// exercício pode aparecer em vários níveis sem repetir texto.
//
// O id é o nome sem acento e com hífens (igual ao nome do MP3).
// carga: 'dois' = 2 halteres | 'um' = 1 halter | null = sem peso
// ============================================================

export const EXERCICIOS = {
  // ---------------- Aquecimento ----------------
  'corda-leve': {
    nome: 'Corda leve', equipamento: 'corda de pular', carga: null,
    musculos: 'Aquecimento geral, panturrilhas',
    dica: 'Ritmo tranquilo, só para o corpo acordar.',
    passos: [
      'Segure as pontas da corda na altura do quadril, cotovelos junto ao corpo.',
      'Gire a corda com os punhos — não com os braços inteiros.',
      'Pule baixo, só o suficiente para a corda passar, caindo na ponta dos pés.',
    ],
    erros: ['Pular alto demais: cansa à toa e faz mais barulho.'],
    facilitar: 'Sem corda: só saltite no lugar imitando o movimento.',
  },
  'agachamento-livre': {
    nome: 'Agachamento livre', equipamento: 'peso corporal', carga: null,
    musculos: 'Coxas, glúteos (aquecimento)',
    dica: 'Sem peso. Desça até onde for confortável.',
    passos: [
      'Pés na largura dos ombros, pontas levemente para fora.',
      'Leve o quadril para trás e para baixo, como se fosse sentar numa cadeira.',
      'Desça até onde conseguir manter as costas retas e os calcanhares no chão.',
      'Suba empurrando o chão com o pé inteiro.',
    ],
    erros: ['Joelhos caindo para dentro.', 'Calcanhares saindo do chão.'],
    facilitar: 'Coloque uma cadeira atrás e encoste nela de leve a cada repetição.',
  },
  'rotacao-de-ombros': {
    nome: 'Rotação de ombros', equipamento: 'peso corporal', carga: null,
    musculos: 'Ombros (mobilidade)',
    dica: 'Círculos grandes, para frente e para trás.',
    passos: [
      'Em pé, braços estendidos para os lados na altura dos ombros.',
      'Faça círculos pequenos e vá aumentando até ficarem grandes.',
      'Metade do tempo para frente, metade para trás.',
    ],
    erros: ['Encolher o pescoço — deixe os ombros longe das orelhas.'],
    facilitar: 'Faça com as mãos apoiadas nos ombros, girando os cotovelos.',
  },
  'polichinelo': {
    nome: 'Polichinelo', equipamento: 'peso corporal', carga: null,
    musculos: 'Aquecimento geral, cardio',
    dica: 'Abre e fecha no ritmo, respirando.',
    passos: [
      'Em pé, pés juntos, braços ao lado do corpo.',
      'Salte abrindo as pernas e levando os braços acima da cabeça.',
      'Salte de volta à posição inicial. Repita em ritmo constante.',
    ],
    erros: ['Cair com o pé chapado — aterrisse na ponta dos pés.'],
    facilitar: 'Sem salto: abra uma perna por vez enquanto sobe os braços.',
  },

  // ---------------- Pernas e glúteos ----------------
  'agachamento-goblet': {
    nome: 'Agachamento goblet', equipamento: '1 halter', carga: 'um',
    musculos: 'Coxas, glúteos, abdômen',
    dica: 'Halter junto ao peito. Desça controlando, suba firme.',
    passos: [
      'Segure UM halter na vertical, junto ao peito, com as duas mãos por baixo das anilhas de cima.',
      'Pés um pouco mais abertos que os ombros, pontas levemente para fora.',
      'Desça com o tronco o mais ereto possível; os cotovelos passam por dentro dos joelhos.',
      'Suba empurrando o chão, sem deixar o halter se afastar do peito.',
    ],
    erros: ['Arredondar as costas.', 'Deixar o halter descolar do peito.'],
    facilitar: 'Desça menos, ou faça sem peso.',
  },
  'avanco-alternado': {
    nome: 'Avanço alternado', equipamento: 'peso corporal', carga: null,
    musculos: 'Coxas, glúteos, equilíbrio',
    dica: 'Passo largo. Joelho de trás quase encosta no chão.',
    passos: [
      'Em pé, pés na largura do quadril.',
      'Dê um passo largo à frente com uma perna.',
      'Desça até os dois joelhos formarem um ângulo de ~90°; o joelho de trás quase toca o chão.',
      'Empurre com o pé da frente para voltar. Alterne as pernas.',
    ],
    erros: ['Joelho da frente caindo para dentro.', 'Tronco tombando para frente.'],
    facilitar: 'Apoie uma mão na parede. Para dificultar: segure um halter em cada mão.',
  },
  'levantamento-terra-romeno': {
    nome: 'Levantamento terra romeno', equipamento: '2 halteres', carga: 'dois',
    musculos: 'Parte de trás da coxa, glúteos, lombar',
    dica: 'Quadril para trás, costas retas, halteres colados na perna.',
    passos: [
      'Em pé, um halter em cada mão na frente das coxas, joelhos levemente dobrados (e fixos assim).',
      'Empurre o quadril para trás, deslizando os halteres rente às pernas.',
      'Desça até sentir a parte de trás da coxa esticar — normalmente no meio da canela.',
      'Volte empurrando o quadril para frente e contraindo os glúteos.',
    ],
    erros: ['Arredondar as costas (pare de descer antes disso).', 'Agachar em vez de levar o quadril para trás.'],
    facilitar: 'Desça menos e use carga menor até pegar o movimento.',
  },
  'elevacao-pelvica': {
    nome: 'Elevação pélvica', equipamento: 'tapete (+1 halter opcional)', carga: null,
    musculos: 'Glúteos, parte de trás da coxa',
    dica: 'Sobe o quadril, aperta o glúteo, segura 1 segundo.',
    passos: [
      'Deite de costas no tapete, joelhos dobrados, pés no chão perto do quadril.',
      'Opcional: apoie um halter sobre o quadril, segurando com as mãos.',
      'Empurre o chão com os calcanhares e suba o quadril até alinhar joelhos, quadril e ombros.',
      'Segure 1 segundo contraindo os glúteos e desça devagar.',
    ],
    erros: ['Arquear a lombar no topo — o movimento é do quadril, não das costas.'],
    facilitar: 'Faça sem o halter.',
  },

  // ---------------- Empurrar (peito, ombro, tríceps) ----------------
  'flexao-de-braco': {
    nome: 'Flexão de braço', equipamento: 'tapete', carga: null,
    musculos: 'Peito, ombros, tríceps, abdômen',
    dica: 'Joelhos no chão se precisar. Corpo reto como uma tábua.',
    passos: [
      'Mãos no chão um pouco mais abertas que os ombros.',
      'Corpo reto da cabeça aos pés (ou aos joelhos, na versão facilitada).',
      'Desça o peito até perto do chão, com os cotovelos a uns 45° do corpo.',
      'Empurre o chão até estender os braços.',
    ],
    erros: ['Quadril caído ou empinado.', 'Cotovelos totalmente abertos para os lados.'],
    facilitar: 'Joelhos no chão, ou mãos apoiadas num sofá/mesa firme.',
  },
  'supino-no-chao': {
    nome: 'Supino no chão', equipamento: '2 halteres + tapete', carga: 'dois',
    musculos: 'Peito, tríceps, ombros',
    dica: 'Desce até o braço tocar o chão, empurra para cima.',
    passos: [
      'Deite de costas no tapete, joelhos dobrados, pés no chão.',
      'Segure os halteres acima do peito com os braços estendidos.',
      'Desça até a parte de trás dos braços encostar no chão (cotovelos a ~45°).',
      'Empurre de volta até estender os braços.',
    ],
    erros: ['Bater os cotovelos com força no chão.', 'Abrir os cotovelos a 90°.'],
    facilitar: 'Carga menor.',
  },
  'desenvolvimento': {
    nome: 'Desenvolvimento', equipamento: '2 halteres', carga: 'dois',
    musculos: 'Ombros, tríceps',
    dica: 'Empurre acima da cabeça sem arquear a lombar.',
    passos: [
      'Em pé, halteres na altura dos ombros, palmas viradas para frente.',
      'Contraia abdômen e glúteos para travar a lombar.',
      'Empurre os halteres para cima até estender os braços.',
      'Desça controlando até a altura dos ombros.',
    ],
    erros: ['Arquear a lombar para "ajudar" a subir.'],
    facilitar: 'Faça sentado numa cadeira, com carga menor.',
  },

  // ---------------- Puxar (costas, bíceps) ----------------
  'remada-curvada': {
    nome: 'Remada curvada', equipamento: '2 halteres', carga: 'dois',
    musculos: 'Costas, bíceps',
    dica: 'Tronco inclinado, costas retas. Puxe os cotovelos para trás.',
    passos: [
      'Em pé, um halter em cada mão, joelhos levemente dobrados.',
      'Incline o tronco à frente (~45°) levando o quadril para trás, costas retas.',
      'Puxe os halteres em direção ao quadril, cotovelos rentes ao corpo.',
      'Desça controlando, sem deixar as costas arredondarem.',
    ],
    erros: ['Arredondar a lombar.', 'Dar impulso com o corpo.'],
    facilitar: 'Apoie uma mão numa cadeira e faça um braço por vez.',
  },
  'rosca-direta': {
    nome: 'Rosca direta', equipamento: '2 halteres', carga: 'dois',
    musculos: 'Bíceps',
    dica: 'Cotovelo parado, sobe e desce devagar.',
    passos: [
      'Em pé, braços estendidos ao lado do corpo, palmas para frente.',
      'Dobre os cotovelos subindo os halteres — os cotovelos não saem do lugar.',
      'Desça devagar até estender os braços.',
    ],
    erros: ['Balançar o corpo para subir o peso.'],
    facilitar: 'Carga menor ou alternando um braço por vez.',
  },

  // ---------------- Abdômen ----------------
  'prancha': {
    nome: 'Prancha', equipamento: 'tapete', carga: null,
    musculos: 'Abdômen, lombar, ombros',
    dica: 'Abdômen e glúteos contraídos. Respire devagar.',
    passos: [
      'Antebraços no chão, cotovelos logo abaixo dos ombros.',
      'Estique as pernas, apoiando na ponta dos pés.',
      'Corpo reto da cabeça aos pés; contraia abdômen e glúteos.',
      'Respire normalmente e segure.',
    ],
    erros: ['Quadril alto demais ou caído.', 'Prender a respiração.'],
    facilitar: 'Apoie os joelhos no chão.',
  },
};

/** Link de busca no YouTube para ver a execução em vídeo. */
export const linkVideo = (nome) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(`${nome} execução correta`)}`;

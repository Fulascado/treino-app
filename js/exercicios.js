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
  // ================= v0.10: novos (para trocar e variar) =================

  // ---------- Cardio sem impacto ----------
  'marcha-estacionaria': {
    nome: 'Marcha estacionária', equipamento: 'peso corporal', carga: null,
    musculos: 'Aquecimento geral, sem impacto',
    dica: 'Joelhos altos, braços acompanhando. Sem pular.',
    passos: ['Em pé, marche no lugar elevando os joelhos até a altura do quadril.', 'Balance os braços opostos às pernas, como numa corrida.', 'Aumente o ritmo aos poucos.'],
    erros: ['Curvar o tronco para trás ao subir o joelho.'],
    facilitar: 'Eleve menos os joelhos.',
  },
  'polichinelo-sem-salto': {
    nome: 'Polichinelo sem salto', equipamento: 'peso corporal', carga: null,
    musculos: 'Aquecimento geral, sem impacto',
    dica: 'Abre uma perna por vez, braços acima da cabeça.',
    passos: ['Em pé, pés juntos.', 'Leve uma perna para o lado enquanto sobe os braços acima da cabeça.', 'Volte e repita com a outra perna, alternando em ritmo constante.'],
    erros: ['Fazer devagar demais: mantenha o ritmo para aquecer.'],
    facilitar: 'Suba os braços só até a altura dos ombros.',
  },

  // ---------- Pernas ----------
  'agachamento-sumo': {
    nome: 'Agachamento sumô', equipamento: '1 halter', carga: 'um',
    musculos: 'Coxas (parte interna), glúteos',
    dica: 'Pés bem abertos, halter pendurado entre as pernas.',
    passos: ['Pés bem mais abertos que os ombros, pontas para fora.', 'Segure um halter com as duas mãos, braços esticados entre as pernas.', 'Desça com o tronco ereto, joelhos apontando para os pés.', 'Suba apertando os glúteos.'],
    erros: ['Joelhos caindo para dentro.'],
    facilitar: 'Sem peso, ou descendo menos.',
  },
  'agachamento-bulgaro': {
    nome: 'Agachamento búlgaro', equipamento: 'cadeira (+ halteres opcional)', carga: null,
    musculos: 'Coxas, glúteos, equilíbrio',
    dica: 'Pé de trás na cadeira, desça reto.',
    passos: ['De costas para uma cadeira firme, apoie o peito do pé de trás no assento.', 'O pé da frente fica um passo largo à frente.', 'Desça o joelho de trás em direção ao chão, tronco levemente inclinado.', 'Suba empurrando com o pé da frente. Troque de perna na metade do tempo.'],
    erros: ['Pé da frente perto demais da cadeira (o joelho passa muito da ponta do pé).'],
    facilitar: 'Sem cadeira: avanço parado com os dois pés no chão.',
  },
  'passada-reversa': {
    nome: 'Passada reversa', equipamento: 'peso corporal', carga: null,
    musculos: 'Coxas, glúteos (mais suave para o joelho)',
    dica: 'Passo para TRÁS, joelho da frente estável.',
    passos: ['Em pé, dê um passo largo para trás.', 'Desça até o joelho de trás quase tocar o chão.', 'Volte empurrando com o pé da frente. Alterne as pernas.'],
    erros: ['Tronco tombando para a frente.'],
    facilitar: 'Apoie uma mão na parede.',
  },
  'panturrilha-em-pe': {
    nome: 'Panturrilha em pé', equipamento: 'peso corporal (+ halteres opcional)', carga: null,
    musculos: 'Panturrilhas',
    dica: 'Sobe na ponta dos pés, segura, desce devagar.',
    passos: ['Em pé, pés na largura do quadril (apoie uma mão na parede se quiser).', 'Suba na ponta dos pés o mais alto que conseguir.', 'Segure 1 segundo e desça devagar.'],
    erros: ['Fazer rápido, quicando.'],
    facilitar: 'Sem halteres e com apoio na parede.',
  },

  // ---------- Empurrar ----------
  'flexao-inclinada': {
    nome: 'Flexão inclinada', equipamento: 'cadeira ou sofá', carga: null,
    musculos: 'Peito, ombros, tríceps',
    dica: 'Mãos no sofá ou cadeira, corpo reto.',
    passos: ['Apoie as mãos num sofá, cadeira firme ou mesa, um pouco mais abertas que os ombros.', 'Afaste os pés até o corpo ficar reto e inclinado.', 'Desça o peito até perto do apoio e empurre de volta.'],
    erros: ['Quadril caído.'],
    facilitar: 'Quanto mais alto o apoio, mais fácil (uma parede é o mais fácil).',
  },
  'elevacao-lateral': {
    nome: 'Elevação lateral', equipamento: '2 halteres', carga: 'dois',
    musculos: 'Ombros (lateral)',
    dica: 'Braços sobem pelos lados até a altura dos ombros.',
    passos: ['Em pé, halteres ao lado do corpo, cotovelos levemente dobrados.', 'Suba os braços pelos lados até a altura dos ombros.', 'Desça devagar.'],
    erros: ['Usar carga demais e balançar o corpo. Esse exercício pede pouco peso.'],
    facilitar: 'Use só as barrinhas, ou um braço por vez.',
  },
  'triceps-frances': {
    nome: 'Tríceps francês', equipamento: '1 halter', carga: 'um',
    musculos: 'Tríceps',
    dica: 'Halter atrás da cabeça, só o antebraço se mexe.',
    passos: ['Em pé ou sentado, segure UM halter com as duas mãos acima da cabeça.', 'Dobre os cotovelos levando o halter para trás da cabeça.', 'Estique os braços de volta, cotovelos apontando para cima.'],
    erros: ['Abrir os cotovelos para os lados.', 'Arquear a lombar.'],
    facilitar: 'Faça sentado, com menos carga.',
  },

  // ---------- Puxar ----------
  'remada-unilateral': {
    nome: 'Remada unilateral', equipamento: '1 halter + cadeira', carga: 'um',
    musculos: 'Costas, bíceps',
    dica: 'Uma mão na cadeira, puxe o halter até o quadril.',
    passos: ['Apoie uma mão e um joelho numa cadeira firme, costas retas.', 'Com a outra mão, deixe o halter pendurado.', 'Puxe o halter em direção ao quadril, cotovelo rente ao corpo.', 'Desça devagar. Troque de lado na metade do tempo.'],
    erros: ['Girar o tronco para puxar.'],
    facilitar: 'Carga menor.',
  },
  'rosca-martelo': {
    nome: 'Rosca martelo', equipamento: '2 halteres', carga: 'dois',
    musculos: 'Bíceps, antebraço',
    dica: 'Palmas viradas uma para a outra, cotovelo parado.',
    passos: ['Em pé, halteres ao lado do corpo com as palmas viradas para dentro.', 'Dobre os cotovelos subindo os halteres, sem mexer os cotovelos.', 'Desça devagar.'],
    erros: ['Balançar o corpo.'],
    facilitar: 'Alternando um braço por vez.',
  },
  'crucifixo-inverso': {
    nome: 'Crucifixo inverso', equipamento: '2 halteres', carga: 'dois',
    musculos: 'Ombros (posterior), costas (alta)',
    dica: 'Tronco inclinado, abra os braços como asas.',
    passos: ['Incline o tronco à frente com as costas retas, halteres pendurados.', 'Com os cotovelos levemente dobrados, abra os braços para os lados.', 'Aperte as escápulas no alto e desça devagar.'],
    erros: ['Usar carga demais e dar tranco.'],
    facilitar: 'Use só as barrinhas.',
  },
  'remada-curvada-com-barra': {
    nome: 'Remada curvada com barra', equipamento: 'barra', carga: null,
    musculos: 'Costas, bíceps',
    dica: 'Barra junto às coxas, puxe até o umbigo.',
    passos: ['Segure a barra com as mãos na largura dos ombros.', 'Incline o tronco à frente (~45°), costas retas, joelhos levemente dobrados.', 'Puxe a barra até a altura do umbigo.', 'Desça controlando.'],
    erros: ['Arredondar a lombar.'],
    facilitar: 'Menos anilhas na barra.',
  },

  'super-homem': {
    nome: 'Super-homem', equipamento: 'tapete', carga: null,
    musculos: 'Costas (lombar e alta), glúteos',
    dica: 'De bruços, tire braços e pernas do chão juntos.',
    passos: ['Deite de bruços no tapete, braços esticados à frente.', 'Contraia as costas e os glúteos e tire do chão, ao mesmo tempo, braços, peito e pernas.', 'Segure 1 segundo e desça devagar.'],
    erros: ['Jogar a cabeça para trás: olhe para o chão.'],
    facilitar: 'Levante só os braços, ou só as pernas.',
  },

  // ---------- Core ----------
  'prancha-lateral': {
    nome: 'Prancha lateral', equipamento: 'tapete', carga: null,
    musculos: 'Abdômen (laterais)',
    dica: 'Corpo reto de lado. Troque o lado na metade.',
    passos: ['Deite de lado, apoiado no antebraço, cotovelo abaixo do ombro.', 'Suba o quadril até o corpo ficar reto.', 'Segure. Troque de lado na metade do tempo.'],
    erros: ['Quadril caindo.'],
    facilitar: 'Apoie o joelho de baixo no chão.',
  },
  'perdigueiro': {
    nome: 'Perdigueiro', equipamento: 'tapete', carga: null,
    musculos: 'Abdômen, lombar, equilíbrio',
    dica: 'De quatro, estique braço e perna opostos.',
    passos: ['De quatro no tapete, mãos abaixo dos ombros e joelhos abaixo do quadril.', 'Estique um braço à frente e a perna oposta para trás.', 'Segure 1 segundo e volte. Alterne os lados.'],
    erros: ['Girar o quadril. Mantenha as costas paradas como uma mesa.'],
    facilitar: 'Estique só a perna, ou só o braço.',
  },
  'abdominal-curto': {
    nome: 'Abdominal curto', equipamento: 'tapete', carga: null,
    musculos: 'Abdômen',
    dica: 'Suba só os ombros do chão, sem puxar o pescoço.',
    passos: ['Deitado de costas, joelhos dobrados, pés no chão.', 'Mãos cruzadas no peito (ou levemente atrás da cabeça, sem puxar).', 'Contraia o abdômen e tire só os ombros do chão. Desça devagar.'],
    erros: ['Puxar a cabeça com as mãos.'],
    facilitar: 'Amplitude menor.',
  },
};

/** Link de busca no YouTube para ver a execução em vídeo. */
export const linkVideo = (nome) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(`${nome} execução correta`)}`;


// ============================================================
// v0.10 — METADADOS para filtrar, trocar e adaptar ao seu perfil.
//   categoria: aquecimento | cardio | pernas | empurrar | puxar | core
//   requer:    equipamentos SEM os quais não dá para fazer (tapete é conforto, não requisito)
//   impacto:   tem salto? (some se "Evitar impacto" estiver ligado)
//   regressao: versão mais fácil, usada no nível iniciante
//   alvo:      músculos principais e secundários (mapa muscular, v0.11)
// ============================================================

export const CATEGORIAS = {
  aquecimento: 'Aquecimento', cardio: 'Cardio', pernas: 'Pernas',
  empurrar: 'Empurrar (peito, ombro, tríceps)', puxar: 'Puxar (costas, bíceps)', core: 'Abdômen',
};

export const EQUIPAMENTOS = {
  halteres: 'Halteres', barra: 'Barra', corda: 'Corda de pular', cadeira: 'Cadeira firme / sofá',
};

const M = (categoria, requer = [], extra = {}) => ({ categoria, requer, impacto: false, ...extra });
const META = {
  'corda-leve':                M('cardio', ['corda'], { impacto: true, alvo: { p: ['panturrilha'], s: ['coracao'] } }),
  'agachamento-livre':         M('aquecimento', [], { alvo: { p: ['quadriceps', 'gluteos'], s: [] } }),
  'rotacao-de-ombros':         M('aquecimento', [], { alvo: { p: ['ombros'], s: [] } }),
  'polichinelo':               M('cardio', [], { impacto: true, alvo: { p: ['coracao'], s: ['panturrilha'] } }),
  'marcha-estacionaria':       M('cardio', [], { alvo: { p: ['coracao'], s: ['quadriceps'] } }),
  'polichinelo-sem-salto':     M('cardio', [], { alvo: { p: ['coracao'], s: ['ombros'] } }),

  'agachamento-goblet':        M('pernas', ['halteres'], { alvo: { p: ['quadriceps', 'gluteos'], s: ['abdomen'] } }),
  'agachamento-sumo':          M('pernas', ['halteres'], { alvo: { p: ['quadriceps', 'gluteos'], s: ['adutores'] } }),
  'agachamento-bulgaro':       M('pernas', ['cadeira'], { alvo: { p: ['quadriceps', 'gluteos'], s: ['posterior'] } }),
  'avanco-alternado':          M('pernas', [], { regressao: 'passada-reversa', alvo: { p: ['quadriceps', 'gluteos'], s: ['posterior'] } }),
  'passada-reversa':           M('pernas', [], { alvo: { p: ['quadriceps', 'gluteos'], s: ['posterior'] } }),
  'levantamento-terra-romeno': M('pernas', ['halteres'], { alvo: { p: ['posterior', 'gluteos'], s: ['lombar'] } }),
  'elevacao-pelvica':          M('pernas', [], { alvo: { p: ['gluteos'], s: ['posterior'] } }),
  'panturrilha-em-pe':         M('pernas', [], { alvo: { p: ['panturrilha'], s: [] } }),

  'flexao-de-braco':           M('empurrar', [], { regressao: 'flexao-inclinada', alvo: { p: ['peito'], s: ['ombros', 'triceps', 'abdomen'] } }),
  'flexao-inclinada':          M('empurrar', ['cadeira'], { alvo: { p: ['peito'], s: ['ombros', 'triceps'] } }),
  'supino-no-chao':            M('empurrar', ['halteres'], { alvo: { p: ['peito'], s: ['triceps', 'ombros'] } }),
  'desenvolvimento':           M('empurrar', ['halteres'], { alvo: { p: ['ombros'], s: ['triceps'] } }),
  'elevacao-lateral':          M('empurrar', ['halteres'], { alvo: { p: ['ombros'], s: [] } }),
  'triceps-frances':           M('empurrar', ['halteres'], { alvo: { p: ['triceps'], s: [] } }),

  'remada-curvada':            M('puxar', ['halteres'], { alvo: { p: ['costas'], s: ['biceps', 'lombar'] } }),
  'remada-unilateral':         M('puxar', ['halteres', 'cadeira'], { alvo: { p: ['costas'], s: ['biceps'] } }),
  'remada-curvada-com-barra':  M('puxar', ['barra'], { alvo: { p: ['costas'], s: ['biceps', 'lombar'] } }),
  'rosca-direta':              M('puxar', ['halteres'], { alvo: { p: ['biceps'], s: ['antebraco'] } }),
  'rosca-martelo':             M('puxar', ['halteres'], { alvo: { p: ['biceps', 'antebraco'], s: [] } }),
  'crucifixo-inverso':         M('puxar', ['halteres'], { alvo: { p: ['ombros'], s: ['costas'] } }),

  'super-homem':               M('puxar', [], { alvo: { p: ['lombar', 'costas'], s: ['gluteos'] } }),

  'prancha':                   M('core', [], { alvo: { p: ['abdomen'], s: ['ombros', 'lombar'] } }),
  'prancha-lateral':           M('core', [], { alvo: { p: ['abdomen'], s: ['ombros'] } }),
  'perdigueiro':               M('core', [], { alvo: { p: ['lombar', 'abdomen'], s: ['gluteos'] } }),
  'abdominal-curto':           M('core', [], { alvo: { p: ['abdomen'], s: [] } }),
};

// Junta os metadados em cada exercício (um lugar só para consultar).
for (const [id, meta] of Object.entries(META)) Object.assign(EXERCICIOS[id], meta);

/** O exercício pode ser feito com este perfil de treino? */
export function permitido(id, perfilTreino) {
  const e = EXERCICIOS[id];
  if (!e) return false;
  const tenho = new Set(perfilTreino?.equipamentos ?? Object.keys(EQUIPAMENTOS));
  if (!e.requer.every((r) => tenho.has(r))) return false;
  if (perfilTreino?.evitarImpacto && e.impacto) return false;
  return true;
}

/**
 * Substitutos para o ⇄ Trocar: mesma categoria (aquecimento e cardio
 * são intercambiáveis) e que você consegue fazer com o seu perfil.
 */
export function substitutos(id, perfilTreino) {
  const cat = EXERCICIOS[id]?.categoria;
  const grupo = cat === 'aquecimento' || cat === 'cardio' ? ['aquecimento', 'cardio'] : [cat];
  return Object.entries(EXERCICIOS)
    .filter(([outro, e]) => outro !== id && grupo.includes(e.categoria) && permitido(outro, perfilTreino))
    .map(([outro, e]) => ({ id: outro, ...e }));
}

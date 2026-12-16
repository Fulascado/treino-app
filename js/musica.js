// ============================================================
// musica.js — a trilha do treino: o que o Spotify faz em cada fase.
//
//   Prepare-se / aquecimento  -> playlist de AQUECIMENTO
//   1º "Vai!"                 -> troca para a playlist de TREINO
//   Descanso (se "pausar")    -> pausa enquanto o sargento fala; volta no 2
//   Reta final (~4 min)       -> MÚSICA DE EXPLOSÃO
//   Fim completo              -> MÚSICA DA VITÓRIA
//   Volume (se o aparelho aceitar) sobe a cada volta.
//
// Regra de ouro: a música NUNCA atrapalha o treino. Toda falha é
// engolida aqui (o timer não espera resposta do Spotify).
// Os comandos levam ~0,5–1 s: por isso as trocas saem 2 s ANTES do "Vai!".
// ============================================================

import * as spotifyPadrao from './spotify.js';

const ANTECEDENCIA = 2;         // s antes do fim da transição
const RETA_FINAL = 240;         // s restantes para soltar a música de explosão
const VOLUME_BASE = 70;         // % na 1ª volta; +10 a cada volta
const VOLUME_AQUECIMENTO = 60;
const CONFERIR_MS = 2500;       // depois de mandar tocar, confere se tocou mesmo
const CHAVE_DIARIO = 'treino-app:musica-diario';

/** Diário do último treino (sem nada sensível): para entender falhas. */
export function lerDiario() {
  try { return JSON.parse(localStorage.getItem(CHAVE_DIARIO)); } catch { return null; }
}

/**
 * cfg: config.musica. api: o módulo spotify (trocável nos testes).
 * aviso(texto): mostra um aviso curto ao usuário (uma vez).
 */
export function criarControleMusica(cfg, { api = spotifyPadrao, aviso = () => {} } = {}) {
  let ativo = Boolean(cfg?.ativo && api.conectado() && (cfg.aquecimento || cfg.treino));
  let aparelho = null;           // id do aparelho que toca
  let aceitaVolume = false;
  let volumeOriginal = null;
  let fase = 'nada';             // 'aquecimento' | 'treino' | 'explosao'
  let tocando = false;
  let totalSeg = 0;
  let etapaTratada = null;       // evita repetir o comando do "2 s antes"
  let avisou = false;
  let conferencia = null;
  let pausadoPorVoce = false;
  const diario = { inicio: new Date().toISOString(), comandos: 0, falhas: [], insistencias: 0 };
  const gravarDiario = () => { try { localStorage.setItem(CHAVE_DIARIO, JSON.stringify(diario)); } catch { /* sem espaço: ignora */ } };

  const falhou = (e, oque = '') => {
    console.warn('Música:', oque, e?.message ?? e);
    diario.falhas.push(`${oque || 'comando'}: ${e?.status ?? ''} ${e?.motivo ?? e?.message ?? e}`.replace(/\s+/g, ' ').trim());
    if (diario.falhas.length > 10) diario.falhas.shift();
    gravarDiario();
    if (!avisou && e?.status !== 404) { avisou = true; aviso('🎵 O Spotify não respondeu — o treino segue sem controlar a música.'); }
  };
  // Nunca await no caminho do timer: o treino não espera o Spotify.
  const manda = (promessa, oque = 'comando') => { diario.comandos++; return promessa.catch((e) => falhou(e, oque)); };

  /**
   * Confere (uma vez, 2,5 s depois) se a música está mesmo tocando quando
   * deveria. Se não estiver, insiste com "continuar". Resolve o caso de o
   * comando se perder ou o celular segurar o áudio enquanto a voz toca.
   */
  function conferirDepois() {
    clearTimeout(conferencia);
    conferencia = setTimeout(async () => {
      if (!ativo || !tocando) return;
      try {
        const agora = await api.estado();
        if (ativo && tocando && agora && !agora.tocando) {
          diario.insistencias++;
          manda(api.continuar(aparelho), 'insistir');
        }
      } catch (e) { falhou(e, 'conferir'); }
    }, CONFERIR_MS);
  }

  function tocarPlaylist(qual) {
    const pl = cfg[qual] ?? cfg.treino ?? cfg.aquecimento;
    if (!pl) return;
    fase = qual;
    tocando = true;
    manda(api.tocar({ contexto: pl.uri, deviceId: aparelho }), `tocar ${qual}`);
    conferirDepois();
  }
  function ajustarVolume(pct) {
    if (aceitaVolume && cfg.subirVolume) manda(api.volume(Math.min(100, pct), aparelho), 'volume');
  }

  return {
    get ativo() { return ativo; },

    /** No play. Acha o aparelho (o app do Spotify precisa estar aberto). */
    async inicio(segundosTotais) {
      if (!ativo) return;
      totalSeg = segundosTotais;
      try {
        const lista = await api.dispositivos();
        const escolhido = lista.find((d) => d.is_active) ?? lista.find((d) => d.type === 'Smartphone') ?? lista[0];
        if (!escolhido) {
          ativo = false;
          diario.falhas.push('nenhum aparelho: o Spotify não estava aberto');
          gravarDiario();
          aviso('🎵 Abra o app do Spotify (dê play em qualquer música) para a trilha funcionar no próximo treino.');
          return;
        }
        aparelho = escolhido.id;
        aceitaVolume = Boolean(escolhido.supports_volume);
        volumeOriginal = escolhido.volume_percent ?? null;
        manda(api.aleatorioLigado(true, aparelho));
        // Sem playlist de aquecimento, a de treino já começa no "Prepare-se".
        tocarPlaylist(cfg.aquecimento ? 'aquecimento' : 'treino');
        ajustarVolume(VOLUME_AQUECIMENTO);
      } catch (e) {
        ativo = false;
        falhou(e, 'achar o aparelho');
      }
    },

    /** Mudou de etapa (preparo, aquecimento, transição, trabalho). */
    etapa(etapa) {
      if (!ativo || !aparelho) return;
      if (etapa.tipo === 'transicao') {
        if (etapa.inicioDaVolta) ajustarVolume(VOLUME_BASE + 10 * ((etapa.volta ?? 1) - 1));
        // Descanso: a música abre espaço para a voz (só depois que o treino pegou ritmo).
        if (cfg.descanso === 'pausar' && tocando && fase !== 'aquecimento') {
          tocando = false;
          clearTimeout(conferencia);
          manda(api.pausar(aparelho), 'pausar');
        }
      } else if (etapa.tipo === 'trabalho' && tocando) {
        conferirDepois(); // no "Vai!": se a música não voltou, insiste
      }
    },

    /** A cada segundo. Faz as trocas 2 s antes do "Vai!". */
    tick(restante, etapa, decorrido) {
      // Respiros do aquecimento não trocam a música (a playlist pesada entra só no 1º "Vai!" do circuito).
      if (!ativo || !aparelho || etapa.tipo !== 'transicao' || etapa.aquecimento || restante > ANTECEDENCIA || etapaTratada === etapa) return;
      etapaTratada = etapa;
      const faltaTreino = totalSeg - decorrido;
      if (cfg.explosao && fase !== 'explosao' && faltaTreino <= RETA_FINAL) {
        fase = 'explosao';
        tocando = true;
        manda(api.tocar({ faixas: [cfg.explosao.uri], deviceId: aparelho }), 'tocar explosão');
        ajustarVolume(100);
        conferirDepois();
      } else if (fase === 'aquecimento') {
        // Fim do aquecimento: entra a playlist pesada (se só houver uma, ela segue).
        if (cfg.treino) tocarPlaylist('treino');
        else fase = 'treino';
      } else if (!tocando) {
        tocando = true;
        manda(api.continuar(aparelho), 'continuar');
        conferirDepois();
      }
    },

    /** Você tocou na tela para pausar/continuar o treino. */
    pausa(pausado) {
      if (!ativo || !aparelho) return;
      if (pausado) {
        if (tocando) { tocando = false; pausadoPorVoce = true; clearTimeout(conferencia); manda(api.pausar(aparelho), 'pausar'); }
      } else if (pausadoPorVoce) {
        // Só religa se foi a SUA pausa que parou a música (no descanso ela segue pausada).
        pausadoPorVoce = false;
        tocando = true;
        manda(api.continuar(aparelho), 'continuar');
        conferirDepois();
      }
    },

    /** Treino acabou. Completo: música da vitória. Volume volta ao que era. */
    fim(completo) {
      if (!ativo || !aparelho) return;
      clearTimeout(conferencia);
      if (completo && cfg.vitoria) manda(api.tocar({ faixas: [cfg.vitoria.uri], deviceId: aparelho }), 'tocar vitória');
      diario.fim = new Date().toISOString();
      gravarDiario();
      if (aceitaVolume && cfg.subirVolume && volumeOriginal != null) {
        // Depois da vitória começar (a ordem dos comandos não é garantida).
        setTimeout(() => manda(api.volume(volumeOriginal, aparelho), 'volume'), 1500);
      }
      ativo = false;
    },
  };
}

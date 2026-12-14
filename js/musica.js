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

  const falhou = (e) => {
    console.warn('Música:', e?.message ?? e);
    if (!avisou && e?.status !== 404) { avisou = true; aviso('🎵 O Spotify não respondeu — o treino segue sem controlar a música.'); }
  };
  const manda = (promessa) => promessa.catch(falhou); // nunca await no caminho do timer

  function tocarPlaylist(qual) {
    const pl = cfg[qual] ?? cfg.treino ?? cfg.aquecimento;
    if (!pl) return;
    fase = qual;
    tocando = true;
    manda(api.tocar({ contexto: pl.uri, deviceId: aparelho }));
  }
  function ajustarVolume(pct) {
    if (aceitaVolume && cfg.subirVolume) manda(api.volume(Math.min(100, pct), aparelho));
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
        falhou(e);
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
          manda(api.pausar(aparelho));
        }
      }
    },

    /** A cada segundo. Faz as trocas 2 s antes do "Vai!". */
    tick(restante, etapa, decorrido) {
      if (!ativo || !aparelho || etapa.tipo !== 'transicao' || restante > ANTECEDENCIA || etapaTratada === etapa) return;
      etapaTratada = etapa;
      const faltaTreino = totalSeg - decorrido;
      if (cfg.explosao && fase !== 'explosao' && faltaTreino <= RETA_FINAL) {
        fase = 'explosao';
        tocando = true;
        manda(api.tocar({ faixas: [cfg.explosao.uri], deviceId: aparelho }));
        ajustarVolume(100);
      } else if (fase === 'aquecimento') {
        // Fim do aquecimento: entra a playlist pesada (se só houver uma, ela segue).
        if (cfg.treino) tocarPlaylist('treino');
        else fase = 'treino';
      } else if (!tocando) {
        tocando = true;
        manda(api.continuar(aparelho));
      }
    },

    /** Você tocou na tela para pausar/continuar o treino. */
    pausa(pausado) {
      if (!ativo || !aparelho) return;
      if (pausado && tocando) { tocando = false; manda(api.pausar(aparelho)); }
      else if (!pausado && !tocando && fase !== 'nada') { tocando = true; manda(api.continuar(aparelho)); }
    },

    /** Treino acabou. Completo: música da vitória. Volume volta ao que era. */
    fim(completo) {
      if (!ativo || !aparelho) return;
      if (completo && cfg.vitoria) manda(api.tocar({ faixas: [cfg.vitoria.uri], deviceId: aparelho }));
      if (aceitaVolume && cfg.subirVolume && volumeOriginal != null) {
        // Depois da vitória começar (a ordem dos comandos não é garantida).
        setTimeout(() => manda(api.volume(volumeOriginal, aparelho)), 1500);
      }
      ativo = false;
    },
  };
}

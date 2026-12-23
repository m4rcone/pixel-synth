import type { SiteTexts } from "@/i18n/en/site";
import { readout } from "@/i18n/pt-br/numbers";

export const SITE: SiteTexts = {
  locale: "pt-br",

  readout,

  chooseImage: "Escolher imagem",
  dropImage: "Solte para abrir no editor",

  playAnimation: "Reproduzir a animação",
  pauseAnimation: "Pausar a animação",

  compare: {
    label: "Comparar com o original",
    original: "Original",
    result: "Resultado",
    value: (percent) => `${percent}% do original`,
    views: "Comparar",
    split: "Dividir",
    at: (scale) => `em ${scale}`,
  },

  strip: { back: "Obras anteriores", on: "Mais obras" },

  copy: {
    copy: "Copiar",
    copied: (code) => `${code} copiado`,
    done: "Copiado",
    failed: "Não copiou",
    blocked: "O navegador bloqueou a área de transferência.",
  },

  consent: {
    title: "Cookies de estatísticas",
    text: "O PixelSynth usa cookies do Google Analytics para contar as visitas e saber quais páginas e ferramentas são usadas. De um jeito ou de outro, as suas imagens não saem do seu dispositivo.",
    privacy: "Privacidade",
    decline: "Recusar",
    accept: "Aceitar",
    settings: "Preferências de cookies",
  },
};

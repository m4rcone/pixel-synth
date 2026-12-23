import type { EffectPagesTexts } from "@/i18n/en/effects";
import { EFFECTS } from "@/lib/effects";

export const EFFECT_PAGES: EffectPagesTexts = {
  index: {
    title: "Efeitos para fotos: retícula, risografia, ASCII",
    description:
      "Oito efeitos para fotos e GIFs, e como fazer cada um: retícula, risografia, CMYK, 1-bit, pixel art, arte ASCII, gravura e GIF com dithering.",
    name: "Efeitos",
    heading: "Retícula, ASCII e mais seis efeitos",
    text: "Cada um tem uma página que mostra como fazer, quais controles usar e em que formato salvar. Todos abrem no editor com uma imagem sua.",
    card: {
      title: "Efeitos para fotos",
      text: "Retícula, risografia, CMYK, 1-bit, pixel art, ASCII, gravura e GIFs.",
      alt: `${EFFECTS.length} imagens, cada uma feita com um dos efeitos`,
    },
  },

  cardAlt: "Uma imagem feita com este efeito, e as cores dela",

  chooseGif: "Escolher GIF",
  chooseImage: "Escolher imagem",
  openThis: "Abrir o exemplo",
  note: "A sua imagem abre no editor com estes ajustes e não sai do seu dispositivo.",
  before: (shows) => `${shows}, antes do efeito`,

  recipes: "Três pontos de partida",
  useOnImage: "Usar na minha imagem",
  useOnGif: "Usar no meu GIF",

  still: {
    title: "Decida se os pontos devem se mexer",
    alt: (shows, algorithm) => `${shows}, em preto e branco com ${algorithm}`,
    ordered: {
      name: "Bayer 4×4 fica parado",
      text: "Um dithering ordenado decide cada pixel pelo lugar dele numa grade. Onde o GIF não se mexe, os pontos também não se mexem.",
    },
    diffused: {
      name: "Floyd–Steinberg cintila",
      text: "A difusão de erro passa o erro de arredondamento de cada pixel para os vizinhos, e qualquer mudança mexe nos pontos do quadro inteiro. Treme como filme antigo.",
    },
  },

  files: "Qual arquivo salvar",
  formats: {
    png: "PNG",
    svg: "SVG",
    gif: "GIF",
    plates: "Chapas",
    text: "Texto",
  },

  related: "Veja também",
  algorithms: "Algoritmos",
  palettes: "Paletas",
  next: "Próximo efeito",
};

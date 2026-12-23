import type { GalleryPagesTexts } from "@/i18n/en/gallery";
import { siteConfig } from "@/lib/site-config";
import { WORKS } from "@/lib/works";

export const GALLERY_PAGES: GalleryPagesTexts = {
  index: {
    title: "Arte com dithering: retícula, pixel art e ASCII",
    description: `${WORKS.length} imagens feitas no editor do PixelSynth: retícula, risografia, CMYK, pixel art, ASCII e mais. Veja de onde cada uma partiu e abra com os ajustes dela.`,
    name: "Galeria",
    heading: "Galeria",
    text: {
      before: `${WORKS.length} imagens, todas feitas com o editor.`,
      point: "Passe o mouse sobre uma imagem parada para ver a original.",
      after:
        "Cada uma tem uma página com os ajustes usados e abre no editor, pronta para você mudar.",
    },

    filter: "Mostrar obras por efeito",
    all: "Todas",
    showing: (count, effect) => `Mostrando ${count} obras: ${effect}`,
    works: "Obras",
    yours: "Este lugar é para uma obra sua",

    sources: {
      title: "De onde vêm as imagens",
      text: (made) =>
        `${made} delas começaram como cenas em 3D feitas para o ${siteConfig.name}, muitas com modelos que o Poly Haven distribui de graça. As outras são fotografias em domínio público ou com licença CC0, da NASA, do Metropolitan Museum (The Met), do Wikimedia Commons, do StockSnap e do rawpixel. Cada página dá o crédito da imagem, com um link para a original quando ela está em outro site.`,
    },

    card: {
      title: "Galeria",
      text: `${WORKS.length} imagens feitas com o editor. Abra qualquer uma com os ajustes dela.`,
      alt: "Quatro imagens da galeria do PixelSynth",
    },
  },

  // "Tigre: 1-bit e ajustes", "Concha: gravura e ajustes".
  title: (title, effect) =>
    `${title}: ${effect.replace(/^[A-Z](?=[a-zà-ú])/, (letter) => letter.toLowerCase())} e ajustes`,
  description: (alt) => `${alt}. Com o original e os ajustes.`,
  cardAlt: "Uma imagem da galeria do PixelSynth e as cores dela",
  credit: (by) => `${by}, com dithering do ${siteConfig.name}`,

  before: (shows) => `${shows}, antes do efeito`,
  works: "Obras",
  previous: (title) => `Obra anterior: ${title}`,
  next: (title) => `Próxima obra: ${title}`,

  open: "Abrir no editor",
  useOnImage: "Usar na minha imagem",
  useOnGif: "Usar no meu GIF",
  download: (format) => `Baixar ${format}`,

  how: "Como fazer isto com uma imagem sua:",
  source: "Fonte:",
  from: (title) => `“${title}”. Fonte:`,
  and: "e",
  sources: {
    polyHaven: (model) => `${model}, modelo 3D do Poly Haven`,
    met: (id) => `The Met, ${id}`,
    nasa: (id) => `Acervo de imagens da NASA, ${id}`,
    commons: () => "Wikimedia Commons",
    stocksnap: () => "StockSnap",
    rawpixel: () => "rawpixel",
  },
  licenses: { CC0: "CC0", "Public domain": "Domínio público" },
};

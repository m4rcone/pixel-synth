import type { PalettePagesTexts } from "@/i18n/en/palettes";
import { PANEL } from "@/i18n/pt-br/panel";
import {
  MAX_PALETTE_COLORS,
  MIN_PALETTE_COLORS,
  PALETTE_PRESETS,
} from "@/lib/palettes";

export const PALETTE_PAGES: PalettePagesTexts = {
  index: {
    title: "Paletas de cores retrô: Game Boy, NES, PICO-8",
    description: `${PALETTE_PRESETS.length} paletas de cores com códigos hex, e a sua imagem com dithering em qualquer uma: Game Boy, NES, PICO-8, CGA, ZX Spectrum, Riso, cianótipo ou uma paleta sua.`,
    name: "Paletas",
    collection: "Paletas de cores",
    heading: "Paletas de cores, do Game\u00a0Boy à risografia",
    text: `${PALETTE_PRESETS.length} paletas, cada uma com os códigos hex e uma imagem desenhada só com as cores dela. Use uma delas numa imagem sua ou traga as suas cores.`,
    open: "Testar com a sua imagem",

    filter: "Mostrar paletas",
    all: "Todas",
    showing: (group) => `Mostrando paletas: ${group}`,

    groups: {
      "Consoles & computers": {
        name: PANEL.paletteGroups["Consoles & computers"],
        text: "As cores das máquinas de onde vem a pixel art, com os códigos hex da referência mais conhecida de cada uma.",
      },
      "Print & photo": {
        name: PANEL.paletteGroups["Print & photo"],
        text: "Tintas, papéis e tons de laboratório fotográfico. Vão do escuro ao claro: seguem a luz da imagem e deixam as cores dela de fora.",
      },
      Dynamic: {
        name: PANEL.paletteGroups.Dynamic,
        text: `De ${MIN_PALETTE_COLORS} a ${MAX_PALETTE_COLORS} cores, tiradas da sua imagem ou escolhidas por você.`,
      },
    },
    own: {
      extracted:
        "O editor acha as cores que representam a imagem inteira. Aqui são oito, tiradas da foto de um balão.",
      custom:
        "Escolha as cores uma a uma, cole códigos hex ou abra uma paleta do Lospec ou do programa que você usa.",
    },
    alt: (shows, colors) => `${shows}, em ${colors} cores`,

    faq: [
      {
        question: "Como aplico uma paleta a uma imagem?",
        answer: [
          "Abra a imagem no editor, escolha Paleta em Cor e depois uma da lista. Numa imagem parada, cada paleta aparece conforme você percorre a lista, antes da escolha. Qualquer um dos ",
          { text: "algoritmos de dithering", href: "/algorithms" },
          " funciona com qualquer paleta.",
        ],
      },
      {
        question: "Qual é a diferença entre aproximar por cor e por brilho?",
        answer: [
          "Por cor, cada parte da imagem recebe a cor da paleta mais parecida com ela. Por brilho, as cores da paleta são ordenadas da mais escura à mais clara e aplicadas aos tons da imagem, sejam quais forem as cores dela: é assim que quatro verdes desenham um pôr do sol. Cada paleta já começa do jeito que mais combina com ela, e você muda isso em Aproximar por.",
        ],
      },
      {
        question: "Posso usar uma paleta do Lospec?",
        answer: [
          "Sim. Escolha Personalizada, depois Importar, e cole os códigos hex ou abra o arquivo: HEX, GPL, PAL ou o TXT do Paint.NET. As cores ficam salvas no navegador, e um link de compartilhamento também as leva.",
        ],
      },
      {
        question: "Dá para extrair uma paleta de uma foto?",
        answer: [
          `Sim. Escolha Da imagem e diga quantas cores quer, de ${MIN_PALETTE_COLORS} a ${MAX_PALETTE_COLORS}. Editar cores transforma o resultado numa paleta Personalizada, em que você muda uma por uma.`,
        ],
      },
    ],

    card: {
      title: "Paletas de cores",
      text: `${PALETTE_PRESETS.length} paletas, com todos os códigos hex: consoles, computadores, impressão e fotografia.`,
      alt: "Quatro imagens, nas paletas Game Boy, PICO-8, CGA e Riso",
    },
  },

  heading: (name) => `Paleta ${name}`,
  title: (name) => `Paleta ${name}: códigos hex e exemplos`,
  about: (name) => `Paleta de cores ${name}`,
  card: (name, colors) => ({
    title: `Paleta ${name}`,
    text: `As ${colors} cores, com todos os códigos hex, e um editor grátis que aplica dithering com elas.`,
  }),
  cardAlt: "Uma imagem com dithering nesta paleta, sobre as cores dela",

  chooseImage: "Escolher imagem",
  openThis: "Abrir o exemplo",
  note: "A sua imagem abre no editor nestas cores e não sai do seu dispositivo.",

  codes: {
    title: "Códigos hex",
    list: (name) => `Cores da paleta ${name}`,
    copyAll: (colors) => `Copiar as ${colors}`,
    copied: (colors) => `${colors} códigos hex copiados`,
    download: "Baixar o",
    help: "Clique numa cor para copiar o código. O arquivo .hex é o formato do Lospec; o .gpl serve para o GIMP e o Aseprite.",
    color: (index) => `Cor ${index}`,
  },

  facts: {
    title: "Sobre estas cores",
    year: "Data",
    hardware: "Hardware",
    process: "Processo",
    colors: "Cores",
    matchBy: PANEL.matchBy,
  },

  examples: "As mesmas cores, distribuídas por quatro algoritmos",
  exampleAlt: (picture, algorithm) => `${picture}, com ${algorithm}`,
  steps: {
    screen: (name) => `Como deixar uma imagem com cara de ${name}`,
    print: (name) => `Como aplicar a paleta ${name} a uma imagem`,
  },
  works: (name) => `Obras na paleta ${name}`,
  related: "Outras paletas",
  next: "Próxima paleta",
};

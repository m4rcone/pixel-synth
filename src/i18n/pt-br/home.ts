import type { HomeTexts } from "@/i18n/en/home";
import { readout, spellNumberCapital } from "@/i18n/pt-br/numbers";
import { ALGORITHMS } from "@/lib/algorithms";
import { EXPORT_FACTORS } from "@/lib/editor/export";
import { MIN_DOT_MM, PRINT_DPI_TARGETS } from "@/lib/editor/print";
import { MAX_IMAGE_SIZE } from "@/lib/editor/resize";
import {
  MAX_PALETTE_COLORS,
  MIN_PALETTE_COLORS,
  PALETTE_PRESETS,
} from "@/lib/palettes";

const ENLARGED = EXPORT_FACTORS.filter((factor) => factor > 1).map(
  (factor) => `×${factor}`,
);

/** "150, 300, 600 ou 1200". */
const DPIS = `${PRINT_DPI_TARGETS.slice(0, -1).join(", ")} ou ${PRINT_DPI_TARGETS.at(-1)}`;

export const HOME: HomeTexts = {
  card: {
    title: "Dithering, retícula e pixel art online",
    alt: "Uma baleia passando diante da lua cheia, desenhada de cinco jeitos lado a lado: em tintas de risografia, pontos de retícula, linhas de gravura, caracteres ASCII e pixels",
  },

  intro:
    "O PixelSynth é um editor de dithering grátis que roda no navegador. Abra uma foto ou um GIF, escolha um estilo e salve para a tela ou para a gráfica. A imagem não sai do seu dispositivo.",

  stage: {
    scene: "Uma baleia passando diante da lua cheia, sobre o mar",
    headline:
      "Transforme qualquer imagem em tinta, pontos, linhas, letras ou pixels",
    opening: "Transforme qualquer imagem em",
    look: "Estilo",
    names: {
      ink: "Tinta",
      dots: "Pontos",
      lines: "Linhas",
      letters: "Letras",
      pixels: "Pixels",
    },
    lines: {
      ink: "Azul, rosa e preto de risografia, com dithering Floyd–Steinberg.",
      dots: "Uma retícula de pontos redondos, em azul-marinho e laranja.",
      lines: "Uma retícula de linhas que sobem onde a imagem é mais clara.",
      letters:
        "Caracteres ASCII escolhidos pelo tom. Digite as suas palavras e o desenho sai com elas.",
      pixels: "Quatro cores numa grade Bayer 4×4, a um quarto do tamanho.",
    },
    failed: "Não deu para desenhar isso nesta página.",
    openLook: "Abrir este estilo no editor",
    opens: "A sua imagem já abre neste estilo",
    dropped: ", e dá para soltá-la em qualquer lugar da página",
    placeholder: "Digite as suas palavras",
    palettes: {
      custom: "Personalizada",
      gameboy: "Game Boy",
      pico8: "PICO-8",
      "cga-cyan-magenta": "CGA",
    },
  },
  resetSlider: (label) => `Voltar ao padrão: ${label}`,

  effects: {
    title: "Comece por um efeito",
    text: "Cada um tem uma página que mostra como fazer e quais controles usar.",
    point: "Passe o mouse sobre uma imagem parada para ver a original.",
  },

  editor: {
    title: "Este é o editor",
    picture: (work) =>
      `O editor com ${work} aberto, em retícula vermelha. O painel lista Estilos, Dithering, Filtros, Cor e Tamanho.`,
    sections: {
      looks:
        "Pixel art, Game Boy e Jornal para começar, cada um na sua resolução. Sobram dois lugares para guardar estilos seus.",
      dither: `${ALGORITHMS.length} algoritmos. Percorra a lista com o mouse ou com as setas e cada um aparece na sua foto antes de você escolher. O escolhido traz os controles dele: forma do ponto, tamanho e ângulo da retícula, caracteres ou difusão de erro.`,
      adjust:
        "Contraste, brilho e gama. Em Mais filtros: ponto preto e ponto branco, saturação, nitidez, ruído, desfoque, contornos e inversão.",
      color: `1-bit com até três cores de ponto, ${PALETTE_PRESETS.length} paletas ou a sua, CMYK ou RGB. Também dá para deixar as tintas fora de registro ou vazar uma cor, que fica transparente.`,
      size: "Com quantos pixels a imagem é desenhada. Ali também ficam o padrão que se repete sem emenda e a largura de impressão.",
    },
    hold: "Segure a barra de espaço para ver o original.",
    more: [
      "Dá para desfazer qualquer mudança e cortar ou girar a imagem a qualquer momento. Em Compartilhar há um link que abre ",
      { text: "o editor", href: "/editor" },
      " com os seus ajustes, pronto para a imagem de outra pessoa.",
    ],
  },

  palettes: {
    title: `${spellNumberCapital(PALETTE_PRESETS.length, "f")} paletas, ou as cores que você quiser`,
    presets:
      "As cores de consoles, computadores domésticos e processos de impressão. A biblioteca de paletas, por enquanto em inglês, conta de onde cada uma vem e traz os códigos hex para copiar.",
    own: `O editor também aceita de ${MIN_PALETTE_COLORS} a ${MAX_PALETTE_COLORS} cores tiradas da sua imagem, de uma lista de códigos hex ou de um arquivo de paleta baixado do Lospec.`,
  },

  print: {
    title: "Um arquivo por tinta",
    picture: (work) =>
      `${work}, da galeria, em pontos de retícula nas cores ciano, magenta, amarelo e preto`,
    plates:
      "Serigrafia e risografia pedem as tintas separadas. Exporte como Chapas e o editor salva um ZIP com um arquivo para cada uma, todos do mesmo tamanho e em registro, mais a imagem que elas formam juntas. Os arquivos são PNG ou SVG, em preto para fotolito ou cada um na cor da própria tinta.",
    modes:
      "Funciona em todos os modos de cor. CMYK dá quatro chapas, 1-bit até três, e uma paleta dá uma para cada cor, menos a mais clara, que fica por conta do papel.",
    open: "Abrir esta impressão no editor",
    plate: {
      cyan: "A chapa do ciano",
      magenta: "A chapa do magenta",
      yellow: "A chapa do amarelo",
      black: "A chapa do preto",
    },
    dotsPng:
      "Um detalhe da impressão em PNG: pontos feitos de pixels quadrados",
    dotsSvg: "O mesmo detalhe em SVG: pontos de contorno liso",
    edges: {
      title: "Pontos com contorno de verdade",
      text: "Um PNG desenha os pontos com pixels quadrados. Em SVG, uma retícula em uma tinta, CMYK ou RGB ganha contornos lisos, com uma camada por tinta. Eles ficam nítidos em qualquer tamanho, num cartaz ou na plotter.",
    },
    width: {
      title: "Largura em milímetros",
      text: `Diga a largura de impressão, em milímetros, centímetros ou polegadas, e os PNGs, as chapas e os SVGs saem com ela. Em Exportar aparecem as ampliações que chegam a ${DPIS} DPI. Se um pixel ficar com menos de ${readout(String(MIN_DOT_MM))} mm, fino demais para um fotolito ou uma tela de serigrafia, o painel avisa.`,
      riso: [
        "Vai imprimir em risografia? Comece pela ",
        { text: "paleta Riso", href: "/palettes/riso" },
        ": rosa fluorescente, azul e preto, com os códigos hex que as gráficas usam para essas tintas.",
      ],
    },
  },

  algorithms: {
    title: `${ALGORITHMS.length} algoritmos no mesmo rosto`,
    text: "O dithering decide quais pixels recebem tinta, e cada algoritmo decide de um jeito. Cada um tem uma página que mostra como funciona, por enquanto em inglês.",
    open: "Abrir no editor",
  },

  features: [
    `${ALGORITHMS.length} algoritmos de dithering`,
    "Retículas com cinco formas de ponto, de tamanho e ângulo ajustáveis",
    "Retícula em CMYK e em RGB",
    `${PALETTE_PRESETS.length} paletas, paletas personalizadas e paletas tiradas da imagem`,
    "Arte ASCII, salva como imagem ou como texto",
    "Dithering de GIFs animados",
    "Um arquivo por tinta para serigrafia e risografia",
    "Exportação em SVG com pontos de retícula vetoriais",
    "Tamanho de impressão em milímetros, centímetros ou polegadas",
    "As imagens são processadas no dispositivo e nunca enviadas",
  ],
  browser: "Precisa de um navegador atual",

  faq: [
    {
      question: "O que é dithering?",
      answer: [
        "É desenhar uma imagem com menos cores do que ela tem. As poucas que sobram são distribuídas em pontos e, de longe, o olho mistura esses pontos e volta a ver cinzas e degradês. É assim que os jornais imprimem fotos e que os primeiros computadores as mostravam. Os ",
        { text: "algoritmos", href: "/algorithms" },
        " são regras diferentes para decidir onde vai cada ponto.",
      ],
    },
    {
      question: "O PixelSynth é grátis?",
      answer: ["Sim. Não tem cadastro, marca d’água nem limite de uso."],
    },
    {
      question: "As minhas imagens são enviadas para algum lugar?",
      answer: [
        "Não. O editor roda no navegador: a imagem sai do seu disco, entra na aba e fica por ali. Dá para conferir: abra uma, desligue a internet e continue trabalhando. Só as chapas, o SVG e os GIFs animados precisam de internet na primeira vez que você os usa, para baixar o código que os gera; a imagem continua no seu dispositivo. A ",
        { text: "página de privacidade", href: "/privacy" },
        " lista o que o site registra.",
      ],
    },
    {
      question: "Quais arquivos posso abrir e salvar?",
      answer: [
        `O editor abre PNG, JPEG, WebP, AVIF, BMP e GIF, e reduz para ${MAX_IMAGE_SIZE} px o que passar disso. Salva PNG, GIF, SVG, um ZIP com um arquivo por tinta e, no ASCII, texto puro. PNGs e GIFs podem sair ampliados ${ENLARGED.slice(0, -1).join(", ")} ou ${ENLARGED.at(-1)}, e cada pixel continua um quadrado nítido.`,
      ],
    },
    {
      question: "Serve para serigrafia ou risografia?",
      answer: [
        "Sim. Em Repetição e impressão, ligue o Tamanho de impressão e digite a largura. Depois escolha Chapas em Exportar. Você recebe um ZIP com um PNG ou um SVG por tinta, todos do mesmo tamanho e em registro. ",
        { text: "CMYK", href: "/effects/cmyk-halftone" },
        " faz quatro chapas. Uma paleta, como a ",
        { text: "Riso", href: "/palettes/riso" },
        ", faz uma para cada cor, menos a mais clara, que fica por conta do papel.",
      ],
    },
    {
      question: "Serve para gravação a laser?",
      answer: [
        "Sim. Use 1-bit, com ",
        { text: "Stucki", href: "/algorithms/stucki" },
        " ou ",
        { text: "Atkinson", href: "/algorithms/atkinson" },
        ". Em Tamanho de saída, digite a largura em pixels que a gravação pede (no máximo, a da própria imagem) e, em Tamanho de impressão, a largura em milímetros. Exportar vai sugerir um tamanho maior, mas salve o PNG em ×1: ele leva a largura em milímetros para o programa do laser. Se ×1 não estiver na lista, desligue o Tamanho de impressão, salve em ×1 e defina a largura no programa do laser. Desligue também o dithering desse programa, ou ele vai refazer os pontos.",
      ],
    },
    {
      question: "Posso vender o que eu fizer com ele?",
      answer: [
        "Sim. O PixelSynth não reivindica nenhum direito sobre as suas imagens. Os direitos do resultado seguem os da imagem de origem: confira quando ela não for sua.",
      ],
    },
    {
      question: "Funciona no celular?",
      answer: [
        "Sim, no navegador, com os mesmos controles em abas embaixo da imagem.",
      ],
    },
  ],
};

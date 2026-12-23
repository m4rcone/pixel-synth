import type { ShellTexts } from "@/i18n/en/shell";
import { ALGORITHMS } from "@/lib/algorithms";

export const SHELL: ShellTexts = {
  title: "Dithering, retícula e pixel art online | PixelSynth",
  description: `Transforme fotos e GIFs em retícula, risografia, pixel art ou ASCII. Editor de dithering grátis, com ${ALGORITHMS.length} algoritmos, que roda no navegador.`,
  appName: "PixelSynth: dithering, retícula e pixel art",

  skip: "Pular para o conteúdo",
  breadcrumb: "Você está em",
  home: "Início",
  newTab: "(abre em outra aba)",
  questions: "Perguntas",
  colors: (count) => `${count} cores`,

  author: (author) =>
    author === "Various researchers"
      ? "Vários pesquisadores"
      : author.replace(" & ", " e "),
  specimen: (algorithm, palette) =>
    `Um busto de mármore em três quartos, em ${algorithm}, ${palette ? `na paleta ${palette}` : "em branco sobre preto"}`,

  footer: {
    title: "Agora teste com a sua imagem",
    openEditor: "Abrir o editor",
    promise:
      "Grátis, sem cadastro e sem marca d’água. A imagem não sai do seu dispositivo.",
    map: "Mapa do site",
    editor: "Editor",
    sampleImage: "Testar com a imagem de exemplo",
    sampleGif: "Testar com o GIF de exemplo",
    gallery: "Galeria",
    effects: "Efeitos",
    library: "Biblioteca",
    algorithms: "Algoritmos",
    palettes: "Paletas",
    countAlgorithms: (count) => `${count} algoritmos`,
    countPalettes: (count) => `${count} paletas`,
    about: "Sobre",
    source: "Código no GitHub",
    idea: "Sugerir um recurso",
    bug: "Relatar um erro",
    privacy: "Privacidade",
  },

  editorPage: {
    title: "Editor de dithering",
    description: `Abra uma foto ou um GIF e aplique dithering no navegador: ${ALGORITHMS.length} algoritmos, paletas retrô, CMYK, filtros e exportação em PNG ou GIF. Nada é enviado.`,
    name: "Editor do PixelSynth",
    card: {
      title: "Dithering em qualquer imagem",
      text: `Abra uma foto ou um GIF, escolha um de ${ALGORITHMS.length} algoritmos e exporte em PNG ou GIF. Nada sai do seu dispositivo.`,
      alt: "Quatro imagens feitas com o editor do PixelSynth: um tigre em 1-bit, um carro em pontos CMYK, um gato nos verdes do Game Boy e uma flor em caracteres",
    },
  },

  notFound: {
    title: "Página não encontrada",
    heading: "Esta página não existe",
    text: "Talvez o endereço tenha sido digitado errado, ou a página tenha mudado de lugar.",
    home: "Ir para a página inicial",
    editor: "Abrir o editor",
    picture: (words) =>
      `O número lá em cima é o ASCII do editor, escrevendo “${words}” sem parar.`,
    ascii: "Desenhe uma imagem com as suas palavras",
  },
};

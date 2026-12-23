import type { RecipeTexts } from "@/i18n/en/recipe";
import { spellNumber } from "@/i18n/pt-br/numbers";

export const RECIPE: RecipeTexts = {
  on: "Sim",
  customPalette: (colors) => `Personalizada, ${colors} cores`,

  caption: {
    screen: (what, size, angle) =>
      `${what === "dots" ? "pontos" : "linhas"} de ${size}${angle ? ` a ${angle}` : ""}`,
    characters: {
      standard: "caracteres do conjunto padrão",
      detailed: "caracteres do conjunto detalhado",
      blocks: "blocos",
      digits: "dígitos",
      custom: "caracteres escolhidos",
      text: "palavras",
    },
    cmyk: "em CMYK",
    rgb: "em RGB",
    custom: (colors) => `em ${spellNumber(colors, "f")} cores`,
    extracted: "nas cores da própria imagem",
    palette: (name) => `na paleta ${name}`,
    dotColors: (colors) => `em pontos de ${spellNumber(colors, "f")} cores`,
    whiteOnBlack: "em branco sobre preto",
    blackOnWhite: "em preto sobre branco",
    noPaper: "em uma tinta, sem papel",
    oneInk: "em uma tinta sobre papel colorido",
  },
};

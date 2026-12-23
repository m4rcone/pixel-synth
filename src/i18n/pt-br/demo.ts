import type { DemoTexts } from "@/i18n/en/demo";

const count = (n: number) => n.toLocaleString("pt-BR");

export const DEMO: DemoTexts = {
  kernels: "Difusão de erro",
  none: "Nenhuma",
  notes: {
    "floyd-steinberg":
      "A parte do erro que cada vizinho recebe: tudo é passado adiante.",
    atkinson:
      "Seis oitavos do erro seguem adiante, e o resto é descartado: tons mais claros e nítidos.",
    "jarvis-judice-ninke":
      "Doze vizinhos em três linhas dividem o erro: mais suave e mais lento.",
    none: "Nada é passado adiante: cada pixel é arredondado sozinho, e o sombreado se quebra em áreas chapadas.",
  },
  pixel: "pixel",

  picture: ({ columns, rows }, kernel, done) =>
    `Uma esfera sombreada, de ${columns} por ${rows} pixels. Difusão de erro: ${kernel}. ${count(done)} de ${count(columns * rows)} pixels prontos.`,
  play: "Iniciar a varredura",
  pause: "Pausar a varredura",
  scanned: "Pixels percorridos",
  place: (row, rows, pixel, columns) =>
    `Linha ${row} de ${rows}, pixel ${pixel} de ${columns}`,
  finished: (pixels) => `Todos os ${count(pixels)} pixels prontos`,
  brightness: (before, after) =>
    `Brilho: ${before} na entrada, ${after} na saída`,
};

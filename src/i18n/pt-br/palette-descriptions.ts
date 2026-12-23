import type { PresetId } from "@/lib/figures";

/** O que é cada paleta, em uma ou duas frases: o texto do cartão dela. */
export const PALETTE_DESCRIPTIONS: Record<PresetId, string> = {
  gameboy:
    "Os quatro verdes da tela do portátil original, de 1989. Qualquer imagem continua legível, porque os tons seguem o brilho dela.",
  "gameboy-pocket":
    "Os quatro tons do Game Boy Pocket, de 1996, muito mais cinzentos que a tela verde do original.",
  pico8:
    "As 16 cores do console de fantasia PICO-8, um clássico da pixel art independente.",
  "apple-ii":
    "As seis cores do modo de alta resolução do Apple II (1977): preto, branco, verde, roxo, laranja e azul.",
  "cga-cyan-magenta":
    "A paleta 1 da CGA do IBM PC, em alta intensidade (1981): a cara dos primeiros jogos de DOS.",
  "cga-green-red":
    "A paleta 0 da CGA, em alta intensidade: verde, vermelho e amarelo sobre preto.",
  ega: "As 16 cores padrão da placa EGA, da IBM (1984).",
  "zx-spectrum":
    "As 8 cores normais e as 7 brilhantes do Sinclair ZX Spectrum (o preto aparece uma vez só).",
  c64: "As 16 cores do Commodore 64 na calibração “Pepto”, muito usada por emuladores.",
  msx: "As 15 cores do TMS9918, o chip de vídeo da Texas Instruments usado nos computadores MSX (1983), convertidas a partir da ficha técnica.",
  nes: "As 54 cores do Nintendo Entertainment System. O console as gerava como sinal de TV, então não há um conjunto RGB oficial: estas seguem uma aproximação NTSC comum.",
  "grayscale-4":
    "Preto, dois cinzas e branco, em passos iguais (#000000, #555555, #AAAAAA, #FFFFFF): o passo seguinte ao 1-bit.",
  newsprint:
    "Tinta sobre papel-jornal amarelado. Ainda é 1-bit, sem preto nem branco puros.",
  sepia:
    "Quatro tons da viragem em sépia dos laboratórios fotográficos, do marrom profundo ao papel.",
  cyanotype: "Azul da Prússia sobre papel, do processo fotográfico de 1842.",
  riso: "As tintas Fluorescent Pink e Blue da Riso, mais o preto, sobre um papel quase branco.",
};

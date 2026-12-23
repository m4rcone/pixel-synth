const UNITS = [
  "zero",
  "um",
  "dois",
  "três",
  "quatro",
  "cinco",
  "seis",
  "sete",
  "oito",
  "nove",
  "dez",
  "onze",
  "doze",
  "treze",
  "quatorze",
  "quinze",
  "dezesseis",
  "dezessete",
  "dezoito",
  "dezenove",
];
const TENS = [
  "",
  "",
  "vinte",
  "trinta",
  "quarenta",
  "cinquenta",
  "sessenta",
  "setenta",
  "oitenta",
  "noventa",
];

/** What is counted takes "um" and "dois", or "uma" and "duas". */
export type Gender = "m" | "f";

const unit = (n: number, gender: Gender) =>
  gender === "f" && (n === 1 || n === 2) ? ["uma", "duas"][n - 1] : UNITS[n];

/** A count in words, as running text spells it: "vinte e três". */
export function spellNumber(n: number, gender: Gender): string {
  if (!Number.isInteger(n) || n < 0 || n > 99) return String(n);
  if (n < 20) return unit(n, gender);
  const rest = n % 10;
  return TENS[Math.floor(n / 10)] + (rest ? ` e ${unit(rest, gender)}` : "");
}

/** The same, to open a sentence: "Vinte e três". */
export function spellNumberCapital(n: number, gender: Gender): string {
  const word = spellNumber(n, gender);
  return word[0].toUpperCase() + word.slice(1);
}

/**
 * A number as the editor writes it, with a decimal comma and, for the Line
 * Screen's distances, "linha" in place of "line": singular below two, as in
 * "1,50 linha".
 */
export function readout(shown: string): string {
  return shown
    .replace(/(\d)\.(\d)/g, "$1,$2")
    .replace(/(-?[\d,]+) lines?\b/, (_, number: string) => {
      const count = Math.abs(Number(number.replace(",", ".")));
      return `${number} ${count < 2 ? "linha" : "linhas"}`;
    });
}

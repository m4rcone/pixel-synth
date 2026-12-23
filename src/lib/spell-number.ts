const UNITS = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
  "thirteen",
  "fourteen",
  "fifteen",
  "sixteen",
  "seventeen",
  "eighteen",
  "nineteen",
];
const TENS = [
  "",
  "",
  "twenty",
  "thirty",
  "forty",
  "fifty",
  "sixty",
  "seventy",
  "eighty",
  "ninety",
];

/** A count in words, as running text spells it: "twenty-three". */
export function spellNumber(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 99) return String(n);
  if (n < 20) return UNITS[n];
  const unit = n % 10;
  return TENS[Math.floor(n / 10)] + (unit ? `-${UNITS[unit]}` : "");
}

/** The same, to open a sentence: "Twenty-three". */
export function spellNumberCapital(n: number): string {
  const word = spellNumber(n);
  return word[0].toUpperCase() + word.slice(1);
}

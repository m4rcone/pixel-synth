import type { AlgorithmMethodTexts } from "@/i18n/en/algorithm-method";
import { spellNumber } from "@/i18n/pt-br/numbers";

/** "oitavos", "dezesseis avos": em que se contam os pesos. */
function parts(divisor: number) {
  const words: Record<number, string> = {
    2: "meios",
    3: "terços",
    4: "quartos",
    5: "quintos",
    6: "sextos",
    7: "sétimos",
    8: "oitavos",
    9: "nonos",
    10: "décimos",
  };
  return words[divisor] ?? `${spellNumber(divisor, "m")} avos`;
}

const DECIDE = "  pixel = cinza < t ? preto : branco";
const WITH_PALETTE =
  "# com uma paleta, t desloca a cor antes de cor_mais_próxima";

export const ALGORITHM_METHOD: AlgorithmMethodTexts = {
  facts: {
    neighbors: "Vizinhos",
    weights: "Pesos",
    byGray: "Conforme o cinza",
    carried: "Erro repassado",
    all: "Todo",
    memory: "Memória do erro",
    pixels: (count) => `${count} pixels`,
    classes: "Matriz de classes",
    matrix: "Matriz",
    levels: "Níveis de cinza",
    mix: "Mistura de cores",
    mixed: (colors) => `${colors} cores da paleta`,
    dots: "Retícula padrão",
    lines: "Linhas padrão",
    screen: (size, angle) => `${size} px a ${angle}°`,
    cell: "Célula",
    edges: "Filtro de contornos",
    sobel: "Sobel, 3×3",
    ramp: "Escala padrão",
    characters: (count) => `${count} caracteres`,
    thresholds: "Limiares",
    random: "Aleatórios, com semente",
    scan: "Varredura",
    scans: {
      serpentine: "Serpentina",
      raster: "Linha a linha",
      curve: "Curva de Hilbert",
      classes: "Classe por classe",
      any: "Qualquer ordem",
    },
  },

  diagrams: {
    row: (n) => `Linha ${n}`,
    column: (n) => `Coluna ${n}`,

    weights: {
      title: "Pesos do erro",
      caption: (divisor) =>
        `Pesos da difusão de erro, em frações de ${divisor}, conforme a posição em relação ao pixel atual`,
      note: (divisor) =>
        `Partes do erro de arredondamento, em ${parts(divisor)}.`,
      dropped: (share) => `Os outros ${share} são descartados.`,
      mirrored: "Nas linhas da direita para a esquerda, os pesos se espelham.",
      columns: (steps) =>
        steps === 0
          ? "Mesma coluna"
          : `${Math.abs(steps)} à ${steps < 0 ? "esquerda" : "direita"}`,
      rows: (steps) => (steps === 0 ? "Mesma linha" : `${steps} abaixo`),
      pixel: "pixel",
      current: "Pixel atual",
    },
    variable: {
      title: "Pesos por nível de cinza",
      caption: "Parte do erro que cada vizinho recebe, por nível de cinza",
      note: (levels) =>
        `Partes do erro em alguns dos ${levels} níveis que vão do preto ao cinza médio; os cinzas mais claros espelham os mais escuros.`,
      gray: "Cinza",
      next: "Pixel seguinte",
      behind: "Abaixo, atrás",
      below: "Abaixo",
    },
    curve: {
      title: "Ordem de visita",
      caption: (side) =>
        `Ordem em que uma curva de Hilbert visita ${side}×${side} pixels`,
      note: (side, memory, times) =>
        `Como uma curva de Hilbert percorre ${side}×${side} pixels. Cada pixel recebe os erros dos últimos ${memory}, cada um com um peso: o do mais novo é ${times} vezes o do mais antigo.`,
    },
    classes: {
      title: "Matriz de classes",
      caption:
        "A matriz de classes de Knuth: a ordem em que os pixels são decididos",
      note: (side) =>
        `A ordem em que os pixels são decididos em cada bloco de ${side}×${side}, a começar pela classe 0. O erro só passa para classes mais altas.`,
    },
    matrix: {
      title: "Matriz de limiares",
      caption: "Ordem dos limiares",
      cornerCaption: (shown, side) =>
        `Ordem dos limiares, canto superior esquerdo de ${shown}×${shown} da matriz de ${side}×${side}`,
      note: (last) =>
        `A ordem dos limiares, de 0 a ${last.toLocaleString("pt-BR")}, na matriz que se repete pela imagem toda: um pixel fica branco quando o brilho dele passa do limiar daquele lugar.`,
      corner: (shown, side) =>
        `Aqui, o canto superior esquerdo: ${shown}×${shown} de ${side}×${side}.`,
    },
    screen: {
      titles: {
        dots: "Célula da retícula",
        lines: "Célula das linhas",
        hatch: "Célula da hachura",
      },
      caption: (draws, size) =>
        `Ordem dos limiares numa célula de ${size}×${size} ${{ dots: "da retícula", lines: "da retícula de linhas", hatch: "da hachura" }[draws]}, a 0°`,
      notes: {
        dots: (size) =>
          `A ordem em que os pixels de uma célula de ${size}×${size} recebem tinta, a 0°: o centro primeiro, e o ponto cresce conforme o tom escurece.`,
        lines: (size) =>
          `A ordem em que os pixels de uma entrelinha de ${size} pixels recebem tinta, a 0°: o meio primeiro, e a linha engrossa conforme o tom escurece.`,
        hatch: (size, start) =>
          `A ordem em que os pixels de uma célula de ${size}×${size} recebem tinta, a 0°: primeiro as linhas do meio, um traço que engrossa. Com ${start}% de tinta, as colunas do meio começam a cruzá-lo; quando os dois traços têm a mesma espessura, engrossam juntos.`,
      },
    },
    edges: {
      title: "Caracteres de linha",
      caption: "O caractere de linha de cada direção de contorno",
      label: "Contorno",
      directions: {
        upright: "Vertical",
        rising: "Subindo",
        level: "Horizontal",
        falling: "Descendo",
      },
      note: "O caractere que uma célula recebe quando um contorno passa por ela, conforme a direção dele; cada um cobre 45°. As outras células recebem um caractere pelo tom.",
    },
    ramp: {
      title: "Escala de caracteres",
      caption:
        "A escala padrão, do caractere mais leve ao mais pesado, com o número de pixels que cada um preenche",
      label: "Tinta",
      note: (cell, count) =>
        `A escala padrão, ordenada pela quantidade de pixels que cada caractere preenche na célula de ${cell}. Os ${count} caracteres dividem os tons por igual, do vazio ao cheio.`,
    },
    character: "Caractere",
    space: "Espaço",
    random: {
      title: "Limiares",
      note: "Um limiar aleatório para cada pixel, vindo de um gerador com semente: o grão não muda enquanto você edita, e o botão Sortear cria outro.",
    },
  },

  code: {
    caption:
      "Pseudocódigo, escrito a partir dos pesos e das matrizes que o editor usa.",

    diffusion: (serpentine, taps) => [
      "para cada linha y, de cima para baixo:",
      ...(serpentine
        ? [
            "  # linhas ímpares vão da direita para a esquerda, com dx espelhado",
            "  para cada x da linha:",
          ]
        : ["  para cada x, da esquerda para a direita:"]),
      "    antigo = pixel[x][y]",
      "    novo = cor_mais_próxima(antigo)",
      "    pixel[x][y] = novo",
      "    erro = antigo - novo",
      ...taps.map(
        ({ x, y, share }) => `    pixel[${x}][${y}] += erro * ${share}`,
      ),
    ],
    variable: () => [
      "P = 128 linhas de pesos (dir, baixo_esq, baixo), do preto ao cinza médio",
      "para cada linha y, de cima para baixo:",
      "  # linhas ímpares vão da direita para a esquerda, com dx espelhado",
      "  para cada x da linha:",
      "    antigo = pixel[x][y]",
      "    nível = original[x][y]  # 0…255",
      "    (dir, baixo_esq, baixo) = P[min(nível, 255 - nível)]",
      "    novo = cor_mais_próxima(antigo)",
      "    pixel[x][y] = novo",
      "    erro = (antigo - novo) / (dir + baixo_esq + baixo)",
      "    pixel[x+1][y  ] += erro * dir",
      "    pixel[x-1][y+1] += erro * baixo_esq",
      "    pixel[x  ][y+1] += erro * baixo",
    ],
    curve: (memory, weights) => [
      `fila = últimos ${memory} erros, do mais antigo ao mais novo, todos 0`,
      `p = ${weights.join(", ")}`,
      "para cada pixel ao longo de uma curva de Hilbert:",
      `  antigo = pixel + soma(fila[i] * p[i]) / ${weights.at(-1)}`,
      "  novo = cor_mais_próxima(antigo)",
      "  tira da fila o erro mais antigo",
      "  põe na fila pixel - novo  # com o valor original",
      "  pixel = novo",
    ],
    classes: (side) => [
      `C = matriz de classes de ${side}×${side}, repetida pela imagem`,
      `para cada classe k = 0 … ${side * side - 1}:`,
      "  para cada pixel (x, y) com C[x][y] = k:",
      "    antigo = pixel[x][y]",
      "    novo = cor_mais_próxima(antigo)",
      "    pixel[x][y] = novo",
      "    restantes = vizinhos com C > k",
      "    # 2 para os lados, 1 para os cantos",
      "    para cada n em restantes:",
      "      pixel[n] += (antigo - novo) * peso[n] / soma(peso[restantes])",
    ],
    matrix: (side) => [
      `M = matriz de ${side}×${side}, com os números 0…${side * side - 1}`,
      "para cada pixel (x, y):",
      `  t = (M[y mod ${side}][x mod ${side}] + 0.5) / ${side * side} * 255`,
      DECIDE,
      WITH_PALETTE,
    ],
    knoll: () => [
      "M = matriz de 4×4, com os números 0…15",
      "para cada cor c da imagem:",
      "  mistura = [], erro = 0",
      "  repete 16 vezes:",
      "    escolha = cor_mais_próxima(c + erro)",
      "    põe a escolha na mistura",
      "    erro += c - escolha",
      "  ordena a mistura do escuro ao claro",
      "para cada pixel (x, y):",
      "  pixel = mistura da cor dele [M[y mod 4][x mod 4]]",
      "# em 1-bit, ou ao aproximar por brilho: Bayer 4×4",
    ],
    yliluoma: () => [
      "M = matriz de 8×8, com os números 0…63",
      "para cada cor c da imagem:",
      "  para cada par (a, b) de cores da paleta, s = 0…64:",
      "    misturada = a + (b - a) * s / 64",
      "    nota = diferença(c, misturada)",
      "         + 0.1 * (|s/64 - 0.5| + 0.5) * diferença(a, b)",
      "  fica com o par e o s de menor nota",
      "para cada pixel (x, y):",
      "  pixel = M[y mod 8][x mod 8] < s ? b : a",
      "# em 1-bit, ou ao aproximar por brilho: Bayer 8×8",
    ],
    dots: () => [
      "para cada pixel (x, y):",
      "  (u, v) = (x, y) girado pelo ângulo, em células",
      "  (a, b) = distância até o centro da célula (0…1)",
      "  s = ponto(a, b)  # redondo, elipse, quadrado, losango ou cruz",
      "  # ordem: a parte dos pixels com s menor",
      "  t = 1 - ordem(s)  # o centro recebe tinta primeiro",
      "  pixel = cinza < t * 255 ? tinta : papel",
      WITH_PALETTE,
    ],
    lines: () => [
      "para cada pixel (x, y):",
      "  # u ao longo das linhas, v na perpendicular, em entrelinhas",
      "  (u, v) = (x, y) girado pelo ângulo da retícula",
      "  v += deslocamento * cinza_desfocado / 255",
      "  v += onda * sen(2π * u / comprimento_de_onda)",
      "  d = distância de v até o meio da linha (0…1)",
      "  t = 1 - d",
      "  pixel = cinza < t * 255 ? tinta : papel",
      WITH_PALETTE,
    ],
    hatch: (start) => [
      "para cada pixel (x, y):",
      "  # u ao longo das primeiras linhas, v na perpendicular, em entrelinhas",
      "  (u, v) = (x, y) girado pelo ângulo da retícula",
      "  d1 = distância de v até o meio da linha (0…1)",
      "  d2 = distância de u até o meio da linha transversal (0…1)",
      `  # em ${start}, as primeiras esperam as segundas chegarem lá`,
      `  s = min(d1 <= ${start} ? d1 : d1 + ${start}, d2 + ${start})`,
      "  # ordem: a parte dos pixels com s menor",
      "  t = 1 - ordem(s)",
      "  pixel = cinza < t * 255 ? tinta : papel",
      WITH_PALETTE,
    ],
    ascii: (cell) => [
      "escala = os caracteres do conjunto, do mais leve ao mais pesado",
      `para cada célula de ${cell} pixels:`,
      "  g = cinza médio dos pixels da célula",
      "  t = g / 255  # ou 1 - g / 255, com caracteres escuros",
      "  n = tamanho(escala)",
      "  desenha escala[min(n - 1, piso(t * n))] na célula",
      "# com uma paleta, a célula tem duas cores: a mais escura atrás",
      "# e, na frente, a que mais se aproxima ao se misturar com ela",
    ],
    edges: (cell) => [
      `para cada célula de ${cell} pixels:`,
      "  xx = yy = xy = 0",
      "  para cada pixel da célula:",
      "    (gx, gy) = gradiente de Sobel do cinza",
      "    xx += gx * gx;  yy += gy * gy;  xy += gx * gy",
      "  forte = xx + yy >= mínimo² * pixels  # mínimo: vem de Contornos",
      "  firme = hypot(xx - yy, 2 * xy) >= 0.4 * (xx + yy)",
      "  se forte e firme:",
      "    a = atan2(2 * xy, xx - yy) / 2  # a direção do gradiente",
      "    desenha |, /, - ou \\, o perpendicular à direção a",
      "  senão:",
      "    desenha o caractere da célula pelo tom, como o ASCII",
    ],
    random: () => [
      "inicia o gerador aleatório com a semente",
      "para cada pixel (x, y):",
      "  t = aleatório() * 255",
      DECIDE,
      WITH_PALETTE,
    ],
  },
};

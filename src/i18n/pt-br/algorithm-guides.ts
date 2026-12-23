import { PANEL } from "@/i18n/pt-br/panel";
import type { AlgorithmWords } from "@/lib/algorithm-guides";
import type { AlgorithmId } from "@/lib/algorithms";
import { PIXEL_ART_LINK } from "@/lib/editor/pixel-art";
import type { FaqEntry, FaqPart } from "@/lib/faq";
import { paletteHref } from "@/lib/palette-guides";
import type { PaletteId } from "@/lib/palettes";

const algo = (slug: AlgorithmId, text?: string): FaqPart => ({
  text: text ?? PANEL.algorithms[slug],
  href: `/algorithms/${slug}`,
});

const palette = (id: PaletteId, text = PANEL.palettes[id]): FaqPart => ({
  text,
  href: paletteHref(id),
});

const RETRO_PALETTES: FaqPart[] = [
  palette("gameboy"),
  ", ",
  palette("pico8"),
  " ou ",
  palette("nes"),
];

/** As mais conhecidas entre as que o editor aproxima por cor. */
const COLOR_PALETTES: FaqPart[] = [
  palette("pico8"),
  ", ",
  palette("nes"),
  " ou ",
  palette("ega"),
];

const DIFFUSION_FLICKER: FaqPart[] = [
  "Cintila, como quase toda difusão de erro: uma mudança pequena num quadro tira do lugar todos os pontos seguintes. Para GIFs, ",
  algo("bayer-8-8"),
  " e ",
  algo("blue-noise"),
  " mantêm os pontos no lugar.",
];

const ORDERED_STABLE =
  "Muito estável. O limiar de cada pixel só depende do lugar dele, então o que não se mexe fica idêntico de um quadro para o outro, sem cintilar.";

/** `name` com o artigo: "o Burkes". */
const colorFaq = (name: string): FaqEntry => ({
  question: `Posso usar ${name} com paletas de cores?`,
  answer: [
    "Sim, com qualquer uma. Numa paleta de muitas cores, como a ",
    palette("nes"),
    `, ${name} trabalha nos canais vermelho, verde e azul. Numa que vai do escuro ao claro, como a `,
    palette("gameboy"),
    ", segue essa escala pelo brilho. Em Aproximar por, na seção Cor, você troca um jeito pelo outro.",
  ],
});

/**
 * As páginas dos algoritmos. As comparações seguem a ordem do guia em inglês
 * (lib/algorithm-guides.ts), de onde vem quem é comparado com quem. As
 * “minhocas” são o que em inglês se chama worms: cada página que as cita diz
 * o que são.
 */
export const ALGORITHM_WORDS: Record<AlgorithmId, AlgorithmWords> = {
  "floyd-steinberg": {
    description:
      "Veja como o dithering Floyd–Steinberg passa o erro para 4 vizinhos, compare com o Atkinson e o Bayer e teste de graça, com a sua imagem, no navegador.",
    intro:
      "O Floyd–Steinberg é o algoritmo de dithering por difusão de erro mais usado que existe. Publicado por Robert W. Floyd e Louis Steinberg em 1976, ele reduz uma imagem em cores ou em tons de cinza a poucas cores, até a preto e branco puros, sem perder os degradês suaves e os detalhes finos.",
    method: [
      "A imagem é percorrida pixel por pixel. Cada pixel é arredondado para a cor disponível mais próxima, e o erro de arredondamento passa para quatro vizinhos que ainda não foram processados: 7/16 para a direita, 3/16 para baixo à esquerda, 5/16 para baixo e 1/16 para baixo à direita. Como todo o erro segue adiante, o brilho médio de cada área se mantém: um cinza de 25% sai com mais ou menos um pixel aceso a cada quatro.",
      "Os pesos foram escolhidos para que um cinza liso de 50% vire um xadrez perfeito. Nas linhas que a varredura em serpentina percorre da direita para a esquerda, o PixelSynth espelha esses pesos.",
    ],
    use: {
      bestFor: [
        "fotos, retratos e degradês em que você quer o máximo de detalhe com pouquíssimas cores.",
      ],
      worksWith: [
        "1-bit e paletas retrô pequenas, como ",
        ...RETRO_PALETTES,
        ".",
      ],
      watchOut: [
        "“minhocas” (worms), fileirinhas de pontos que aparecem nos meios-tons lisos e nas áreas quase brancas ou quase pretas.",
      ],
      animation: DIFFUSION_FLICKER,
    },
    compare: [
      "Suave, detalhado, equilibrado",
      "Mais contraste, cara de Mac clássico, menos detalhe nas sombras",
      "Mais suave, com menos “minhocas”, mais lento",
      "Grade visível, estável em animação",
    ],
    faq: [
      {
        question: "O Floyd–Steinberg é o melhor algoritmo de dithering?",
        answer: [
          "Para imagens paradas, é o mais versátil. O ",
          algo("atkinson"),
          " dá mais contraste, o ",
          algo("jarvis-judice-and-ninke-jjn"),
          " faz degradês mais suaves, e o ",
          algo("bayer-8-8", "Bayer"),
          " e o ",
          algo("blue-noise"),
          " são melhores para animações.",
        ],
      },
      colorFaq("o Floyd–Steinberg"),
      {
        question: "Como me livro das “minhocas”?",
        answer: [
          "Diminua a Difusão de erro, para menos erro passar de um pixel a outro, coloque um pouco de Ruído, em Filtros, ou troque por um algoritmo que espalhe mais o erro, como o ",
          algo("stucki"),
          ".",
        ],
      },
    ],
  },

  "jarvis-judice-and-ninke-jjn": {
    description:
      "O dithering Jarvis–Judice–Ninke espalha o erro por 12 vizinhos e faz degradês mais suaves que o Floyd–Steinberg. Exemplos, comparação e editor grátis.",
    intro:
      "O Jarvis–Judice–Ninke (JJN) é um algoritmo de difusão de erro que distribui o erro de cada pixel por 12 vizinhos, em três linhas. J. F. Jarvis, C. N. Judice e W. H. Ninke, do Bell Labs, o descreveram em 1976, o mesmo ano do Floyd–Steinberg, num levantamento de maneiras de mostrar imagens de tom contínuo em telas de dois níveis. O alcance maior dá degradês mais suaves e menos artefatos, ao custo de velocidade.",
    method: [
      "Os pixels são processados um a um e arredondados para a cor disponível mais próxima. O erro é dividido em 48 partes: 7 e 5 vão para os dois pixels seguintes da mesma linha, e as duas linhas de baixo recebem pesos que diminuem com a distância, 3, 5, 7, 5, 3 e depois 1, 3, 5, 3, 1.",
      "Como o erro de cada pixel é dividido entre três vezes mais vizinhos do que no Floyd–Steinberg, nenhum deles recebe um empurrão grande, e os pontos se acomodam numa textura mais uniforme e menos estruturada. O preço são três vezes mais cálculos por pixel, e as bordas finas saem um pouco menos nítidas.",
    ],
    use: {
      bestFor: [
        "fotos com degradês grandes e suaves, como céu e pele, em que o Floyd–Steinberg deixa “minhocas”, fileirinhas de pontos.",
      ],
      worksWith: ["1-bit, tons de cinza e paletas de poucas cores."],
      watchOut: [
        "a demora maior em imagens grandes e as bordas um pouco menos nítidas que as do ",
        algo("floyd-steinberg"),
        " ou as do ",
        algo("stucki"),
        ".",
      ],
      animation: DIFFUSION_FLICKER,
    },
    compare: [
      "Suave, uniforme, um pouco menos nítido",
      "Mais nítido e rápido, com mais “minhocas”",
      "Os mesmos vizinhos, um pouco mais nítido",
      "Perto do JJN, com menos cálculos",
    ],
    faq: [
      {
        question: "O dithering JJN é lento?",
        answer: [
          "Um pouco. Ele atualiza 12 vizinhos por pixel em vez de 4, cerca de três vezes o trabalho do Floyd–Steinberg. O PixelSynth faz as contas em segundo plano: imagens grandes demoram um pouco mais, mas a página continua respondendo.",
        ],
      },
      {
        question: "Por que ele se chama JJN?",
        answer: [
          "Por causa dos autores, J. F. Jarvis, C. N. Judice e W. H. Ninke, que o publicaram em 1976. Em inglês, ele também é conhecido como minimized average error, erro médio minimizado.",
        ],
      },
    ],
  },

  stucki: {
    description:
      "O dithering Stucki refina o Jarvis–Judice–Ninke com pesos mais simples, para detalhes nítidos e limpos. Veja como funciona, compare e teste de graça.",
    intro:
      "O Stucki é um algoritmo de difusão de erro apresentado por Peter Stucki, da IBM Research, em 1981. Usa os mesmos 12 vizinhos do Jarvis–Judice–Ninke, mas com pesos que são potências de dois e caem mais depressa com a distância. O resultado é mais nítido e limpo, e muito detalhado.",
    method: [
      "Cada pixel é arredondado para a cor disponível mais próxima, e o erro é dividido em 42 partes: 8 e 4 para os dois pixels seguintes da mesma linha, 2, 4, 8, 4, 2 na linha de baixo e 1, 2, 4, 2, 1 duas linhas abaixo.",
      "Pesos em potências de dois saíam baratos para o hardware da época, porque multiplicar por 8, 4 ou 2 é só deslocar bits. E, como fica mais erro perto do pixel atual do que no JJN (8/42 em vez de 7/48), as bordas continuam mais nítidas, enquanto o alcance largo ainda suaviza os degradês.",
    ],
    use: {
      bestFor: [
        "fotos e ilustrações detalhadas em que você quer a suavidade do JJN com bordas mais nítidas.",
      ],
      worksWith: [
        "1-bit, gravação a laser e paletas de cinza, como ",
        palette("grayscale-4"),
        ".",
      ],
      watchOut: [
        "o mesmo custo do JJN, 12 vizinhos por pixel; o ",
        algo("burkes"),
        " fica quase igual com menos cálculos.",
      ],
      animation: DIFFUSION_FLICKER,
    },
    compare: [
      "Nítido, limpo, detalhado",
      "Os mesmos vizinhos, um pouco menos nítido",
      "Quase idêntico, em duas linhas, mais rápido",
      "Alcance menor, mais “minhocas” (fileirinhas de pontos)",
    ],
    faq: [
      {
        question: "O Stucki é bom para gravação a laser?",
        answer: [
          "Sim. Ele mantém os detalhes finos e faz pontos limpos e bem separados. Fique em 1-bit, ajuste o Tamanho de saída para um pixel por ponto do laser, ligue o Tamanho de impressão com a largura da peça e salve o PNG em ×1, e não no tamanho maior que Exportar sugere: o programa do laser abre o arquivo nessa largura, um pixel por ponto. Depois, desligue o dithering do próprio programa.",
        ],
      },
      {
        question: "Por que o Stucki divide por 42?",
        answer: [
          "Porque os pesos somam 42: dividir por 42 distribui exatamente todo o erro. Os pesos em si são potências de dois, que o hardware dos anos 1980 aplicava deslocando bits.",
        ],
      },
    ],
  },

  burkes: {
    description:
      "O dithering Burkes usa os pesos do Stucki em duas linhas em vez de três: quase a mesma qualidade com menos cálculos. Como funciona, exemplos e editor grátis.",
    intro:
      "O Burkes é um algoritmo de difusão de erro de Daniel Burkes, divulgado em 1988 como uma simplificação do Stucki. Ele mantém as duas primeiras linhas de pesos do Stucki e corta a terceira, e assim o erro de cada pixel chega a 7 vizinhos em vez de 12. O resultado é quase igual ao do Stucki e fica pronto um pouco antes.",
    method: [
      "Cada pixel é arredondado para a cor disponível mais próxima, e o erro é dividido em 32 partes: 8 e 4 vão para os dois pixels seguintes da mesma linha, e 2, 4, 8, 4, 2, para os cinco pixels de baixo. São só duas linhas.",
      "Dividir por 32 é um único deslocamento de bits, o que não vale para o 42 do Stucki, e só a linha seguinte precisa ficar na memória. Sem a terceira linha, a textura fica um pouco menos suave que a do Stucki em degradês grandes, mas na maioria das imagens é difícil ver a diferença.",
    ],
    use: {
      bestFor: [
        "imagens grandes e testes rápidos, quando você quer uma qualidade parecida com a do Stucki.",
      ],
      worksWith: [
        "1-bit, tons de cinza e paletas retrô, como ",
        ...RETRO_PALETTES,
        ".",
      ],
      watchOut: [
        "padrões um pouco mais visíveis que no ",
        algo("stucki"),
        " ou no ",
        algo("jarvis-judice-and-ninke-jjn", "JJN"),
        " em degradês largos e suaves.",
      ],
      animation: DIFFUSION_FLICKER,
    },
    compare: [
      "Nítido, equilibrado, eficiente",
      "Um pouquinho mais suave, mais lento",
      "4 vizinhos, mais “minhocas”",
      "Só 3/4 do erro, mais contraste",
    ],
    faq: [
      {
        question: "Quando escolher o Burkes em vez do Floyd–Steinberg?",
        answer: [
          "Quando o ",
          algo("floyd-steinberg"),
          " deixa “minhocas”, fileirinhas de pontos, nas áreas lisas. O Burkes espalha mais o erro, por 7 vizinhos em duas linhas, e a textura sai mais uniforme, com menos cálculos que no Stucki ou no JJN.",
        ],
      },
      colorFaq("o Burkes"),
    ],
  },

  sierra: {
    description:
      "O dithering Sierra distribui o erro por 10 vizinhos em três linhas, perto da qualidade do JJN com menos cálculos. Veja como funciona, compare e teste de graça.",
    intro:
      "O Sierra, às vezes chamado de Sierra-3, é um algoritmo de difusão de erro que Frankie Sierra publicou em 1989. Ele distribui o erro de cada pixel por 10 vizinhos em três linhas, quase os mesmos do Jarvis–Judice–Ninke, com pesos mais simples. As texturas saem naturais e nítidas, e os degradês, suaves, a um custo menor que o do JJN.",
    method: [
      "Cada pixel é arredondado para a cor disponível mais próxima, e o erro é dividido em 32 partes: 5 e 3 para os dois pixels seguintes da linha, 2, 4, 5, 4, 2 na linha de baixo e 2, 3, 2 nos três pixels centrais duas linhas abaixo.",
      "Em relação ao JJN, o Sierra tira os dois cantos externos da última linha e divide por 32, um deslocamento de bits, em vez de 48. Isso economiza cálculos em todos os pixels e mantém o alcance largo, de três linhas, que suaviza os degradês e reduz as “minhocas”, as fileirinhas de pontos.",
    ],
    use: {
      bestFor: [
        "fotos e degradês em que você quer a suavidade do JJN em menos tempo.",
      ],
      worksWith: ["1-bit e paletas pequenas, como ", ...RETRO_PALETTES, "."],
      watchOut: [
        "a demora em imagens muito grandes, em que os filtros de duas linhas são mais rápidos; o ",
        algo("two-row-sierra"),
        " troca um pouco da suavidade por velocidade.",
      ],
      animation: DIFFUSION_FLICKER,
    },
    compare: [
      "Natural, suave, nítido",
      "Quase idêntico, com mais cálculos",
      "Duas linhas, um pouco mais granulado",
      "Mais nítido, mais “minhocas”",
    ],
    faq: [
      {
        question:
          "Qual é a diferença entre Sierra, Sierra de duas linhas e Sierra Lite?",
        answer: [
          "É a mesma ideia em três tamanhos: o Sierra distribui o erro por 10 vizinhos em três linhas, o ",
          algo("two-row-sierra"),
          ", por 7 em duas linhas, e o ",
          algo("sierra-lite"),
          ", por apenas 3. Filtros menores são mais rápidos e mais granulados.",
        ],
      },
      colorFaq("o Sierra"),
    ],
  },

  "two-row-sierra": {
    description:
      "O Sierra de duas linhas distribui o erro por 7 vizinhos: é mais rápido que o Sierra e mais suave que o Floyd–Steinberg. Veja exemplos e teste de graça.",
    intro:
      "O Sierra de duas linhas é a versão reduzida do Sierra, publicada por Frankie Sierra um ano depois da original, em 1990. Ele corta a terceira linha e distribui o erro de cada pixel por 7 vizinhos em apenas duas. Fica mais rápido e mantém quase toda a suavidade do filtro completo.",
    method: [
      "Cada pixel é arredondado para a cor disponível mais próxima, e o erro é dividido em 16 partes: 4 e 3 vão para os dois pixels seguintes da linha, e 1, 2, 3, 2, 1, para os cinco pixels de baixo.",
      "Os vizinhos são os mesmos do Burkes, mas os pesos caem mais devagar: o pixel dois passos à frente recebe 3/16 em vez dos 2/16 do Burkes, e o que fica logo abaixo, 3/16 em vez de 4/16. O erro se espalha um pouco mais ao longo da linha, e a textura sai mais suave e uniforme.",
    ],
    use: {
      bestFor: [
        "imagens grandes em que você quer um meio-termo entre velocidade e suavidade.",
      ],
      worksWith: [
        "1-bit e paletas retrô, como os quatro verdes do ",
        palette("gameboy"),
        ".",
      ],
      watchOut: [
        "degradês um pouco mais granulados que os do ",
        algo("sierra"),
        " completo, de três linhas.",
      ],
      animation: DIFFUSION_FLICKER,
    },
    compare: [
      "Suave, uniforme, rápido",
      "Mais suave, com mais cálculos",
      "Mais granulado, o mais rápido",
      "Os mesmos vizinhos, mais nítido",
    ],
    faq: [
      {
        question: "Sierra de duas linhas ou Burkes?",
        answer: [
          "Os dois alcançam os mesmos 7 vizinhos. O ",
          algo("burkes"),
          " deixa mais erro perto do pixel atual, e o visual fica mais nítido; o Sierra de duas linhas divide o erro mais por igual, e fica mais suave.",
        ],
      },
      colorFaq("o Sierra de duas linhas"),
    ],
  },

  "sierra-lite": {
    description:
      "O Sierra Lite é um dos menores filtros de difusão de erro: 3 vizinhos, com pesos 2, 1 e 1 sobre 4. Rápido e parecido com o Floyd–Steinberg. Teste de graça.",
    intro:
      "O Sierra Lite, também conhecido como Filter Lite, é o menor filtro da família de Frankie Sierra e um dos algoritmos de difusão de erro mais baratos que existem. O erro de cada pixel vai para apenas três vizinhos, o que o deixa muito rápido, com um visual próximo ao do Floyd–Steinberg.",
    method: [
      "Cada pixel é arredondado para a cor disponível mais próxima, e o erro é dividido em quatro: metade vai para o pixel seguinte da linha, e a outra metade se reparte entre dois pixels da linha de baixo.",
      "Com tão poucos vizinhos, o erro não vai longe, e a textura fica um pouco mais grossa e direcional que a do Floyd–Steinberg, com mais “minhocas”, fileirinhas de pontos, nas áreas lisas. Em troca, ele é um dos mais rápidos do PixelSynth. Em tamanhos de saída pequenos, em que cada ponto já é grande, a diferença mal aparece.",
    ],
    use: {
      bestFor: ["prévias, imagens muito grandes e testes rápidos."],
      worksWith: [
        "pixel art de baixa resolução, em que cada ponto é grande, como no ",
        { text: "estilo Pixel art", href: PIXEL_ART_LINK },
        ".",
      ],
      watchOut: [
        "mais “minhocas” e riscos direcionais que em filtros maiores, como o ",
        algo("two-row-sierra"),
        ".",
      ],
      animation: DIFFUSION_FLICKER,
    },
    compare: [
      "Rápido, textura um pouco grossa",
      "Parecido, um pouco mais uniforme",
      "Mais suave, 7 vizinhos",
      "Mais contraste, extremos cortados",
    ],
    faq: [
      {
        question: "O Sierra Lite é tão bom quanto o Floyd–Steinberg?",
        answer: [
          "Quase. Os dois usam pouquíssimos vizinhos; o ",
          algo("floyd-steinberg"),
          " reparte o erro entre 4 vizinhos em vez de 3, e a textura sai um pouco mais uniforme. O Sierra Lite é um pouco mais rápido.",
        ],
      },
      colorFaq("o Sierra Lite"),
    ],
  },

  atkinson: {
    description:
      "O dithering Atkinson, a cara do primeiro Macintosh: 6 vizinhos e só 3/4 do erro, para um contraste nítido. Como funciona, exemplos e editor grátis.",
    intro:
      "O dithering Atkinson foi escrito por Bill Atkinson na Apple para o primeiro Macintosh, lançado em 1984 com uma tela que só mostrava preto e branco. Ele passa adiante apenas três quartos do erro de cada pixel: as luzes viram branco puro, as sombras viram preto puro, e os meios-tons ficam com uma textura nítida e pontilhada.",
    method: [
      "Cada pixel é arredondado para a cor disponível mais próxima, e 1/8 do erro vai para cada um de seis vizinhos: dois à direita, três na linha de baixo e um duas linhas abaixo. São 6/8 do erro; os 2/8 que sobram são simplesmente descartados.",
      "Com parte do erro descartada, as áreas quase pretas nunca juntam brilho suficiente para acender um ponto branco, e as quase brancas nunca juntam escuro suficiente para um preto. Os erros pequenos somem em vez de se espalhar. A imagem ganha contraste e áreas lisas limpas, e perde detalhe nas sombras mais fundas e nas luzes mais claras.",
    ],
    use: {
      bestFor: [
        "imagens de muito contraste, desenhos a traço, capturas de tela, rostos bem iluminados e o visual retrô do Mac.",
      ],
      worksWith: ["1-bit, gravação a laser e paletas pequenas."],
      watchOut: [
        "detalhes que se perdem nas sombras e nas luzes; fotos escuras podem virar um preto só, então aumente antes o Brilho ou o Gama.",
      ],
      animation: DIFFUSION_FLICKER,
    },
    compare: [
      "Nítido, contrastado, extremos cortados",
      "Todos os tons, mais suave",
      "Grade regular, cara de jogo antigo",
      "Suave e detalhado",
    ],
    faq: [
      {
        question: "Por que dizem que o Atkinson é a cara do Mac?",
        answer: [
          "Porque Bill Atkinson, que também escreveu o MacPaint e o HyperCard, criou o algoritmo na Apple para o primeiro Macintosh, cuja tela só mostrava preto e branco. O pontilhado nítido virou a marca daquela época.",
        ],
      },
      {
        question: "O Atkinson é bom para gravação a laser?",
        answer: [
          "Sim. Os pontos limpos e separados e os pretos e brancos chapados gravam bem. Fique em 1-bit, ajuste o Tamanho de saída para um pixel por ponto do laser, ligue o Tamanho de impressão com a largura da peça e salve o PNG em ×1, e não no tamanho maior que Exportar sugere.",
        ],
      },
    ],
  },

  "dot-diffusion": {
    description:
      "Difusão de pontos, o método de Knuth de 1987: uma matriz de 8×8 decide quais vizinhos recebem o erro. Textura uniforme, mudanças locais. Editor grátis.",
    intro:
      "A difusão de pontos é o método de dithering que Donald E. Knuth publicou em 1987. Como na difusão de erro, cada pixel passa o erro de arredondamento para os vizinhos, mas a ordem vem de uma matriz de classes de 8×8, repetida pela imagem, e não de uma varredura: cada pixel só passa erro aos vizinhos decididos depois dele. O erro fica perto de onde surgiu. A textura sai uniforme, sem “minhocas” (fileirinhas de pontos), e todos os blocos podem ser processados ao mesmo tempo.",
    method: [
      "A matriz de classes de Knuth numera de 0 a 63 os 64 pixels de cada bloco de 8×8. Os pixels são decididos classe por classe: primeiro o de classe 0 de todos os blocos, depois o de classe 1, e assim por diante. Cada um é arredondado para a cor disponível mais próxima, e o erro se divide entre os vizinhos de classe mais alta, os que ainda faltam: duas partes para cada vizinho ao lado, acima ou abaixo, e uma para cada vizinho na diagonal.",
      "Um pixel cujos vizinhos já foram todos decididos não tem para onde mandar o erro e o descarta. Knuth chamou esses pixels de barões e montou a matriz para haver poucos deles. Como o erro só corre para classes mais altas, ele nunca vai longe: a textura fica uniforme, e qualquer mudança só afeta o que está por perto.",
    ],
    use: {
      bestFor: [
        "texturas uniformes e sem “minhocas” em 1-bit, visuais de impressão e animações em que só uma parte da imagem muda.",
      ],
      worksWith: [
        "1-bit, ",
        palette("newsprint"),
        " e ",
        palette("grayscale-4"),
        ".",
      ],
      watchOut: [
        "um leve ritmo de 8 pixels nas áreas lisas e detalhes finos menos nítidos que no ",
        algo("floyd-steinberg"),
        "; um pouco de Nitidez, em Filtros, os traz de volta.",
      ],
      animation: [
        "Mais calma que a difusão de erro por linhas: o erro nunca vai longe, então uma mudança mexe só nos pontos em volta dela, e o que está parado longe do movimento continua no lugar.",
      ],
    },
    compare: [
      "Textura uniforme, erro local",
      "Mais detalhe, com “minhocas”",
      "Grade regular, totalmente estável",
      "Também não segue as linhas, com mais amontoados",
    ],
    faq: [
      {
        question: "O que é a matriz de classes?",
        answer: [
          "É uma tabela de 8×8 com os números de 0 a 63, repetida pela imagem. Ela define a ordem em que os pixels são decididos e, com isso, quais vizinhos recebem o erro de cada um: só os de número mais alto.",
        ],
      },
      {
        question: "Difusão de pontos ou Floyd–Steinberg?",
        answer: [
          "O ",
          algo("floyd-steinberg"),
          " preserva mais detalhes finos. A difusão de pontos dá uma textura mais uniforme, sem “minhocas”, e as mudanças não se espalham: ela é mais estável em animações em que só uma parte do quadro se mexe.",
        ],
      },
      colorFaq("a difusão de pontos"),
    ],
  },

  riemersma: {
    description:
      "O dithering Riemersma percorre a imagem por uma curva de Hilbert e passa cada erro aos 16 pixels seguintes. Grão orgânico, sem listras. Editor grátis.",
    intro:
      "O dithering Riemersma, publicado por Thiadmer Riemersma em 1998, não percorre a imagem linha por linha. Ele segue uma curva de Hilbert, um caminho que preenche a imagem em quadrados cada vez menores, e corrige cada pixel com os erros dos últimos 16 pixels desse caminho. Como o caminho vira para todos os lados, o erro vai junto, e não aparece nenhum dos riscos direcionais da difusão por linhas.",
    method: [
      "Os pixels são visitados ao longo de uma curva de Hilbert: um caminho contínuo, em que cada passo leva a um pixel vizinho e que termina cada quadradinho antes de ir para o próximo. O PixelSynth estende a curva sobre o menor quadrado com lado em potência de dois que cobre a imagem, e pula os pontos que ficam fora dela.",
      "O algoritmo guarda numa fila os erros dos últimos 16 pixels. Antes de um pixel ser arredondado, os erros da fila são somados, cada um com um peso conforme a idade: o mais novo conta 16 vezes o mais antigo, na escala 1, 1, 1, 2, 2, 3, 3, 4, 4, 5, 6, 8, 9, 11, 13, 16. Essa soma, dividida por 16, é acrescentada ao pixel. O erro guardado para o pixel é o valor original dele menos a cor que ele recebeu: cada erro entra na conta de 16 pixels e depois é esquecido.",
    ],
    use: {
      bestFor: [
        "texturas orgânicas, ilustrações e fotos em que a difusão por linhas deixa riscos.",
      ],
      worksWith: ["1-bit e paletas pequenas, como ", ...RETRO_PALETTES, "."],
      watchOut: [
        "um grão com pequenos amontoados, que nas áreas lisas pode revelar as voltas em ângulo reto da curva, e um pouco menos de nitidez que no ",
        algo("floyd-steinberg"),
        ".",
      ],
      animation: DIFFUSION_FLICKER,
    },
    compare: [
      "Grão orgânico, sem direção",
      "Mais nítido, “minhocas” (fileirinhas de pontos) nas áreas lisas",
      "Pontos uniformes de ruído azul",
      "Textura uniforme, erro local",
    ],
    faq: [
      {
        question: "O que é uma curva de Hilbert?",
        answer: [
          "É um caminho que visita cada pixel de um quadrado uma vez só, sem saltos: ele preenche um quarto do quadrado antes de ir para o próximo, e cada quarto do mesmo jeito, até chegar aos pixels. Dois pixels seguidos no caminho são sempre vizinhos na imagem, e é isso que permite ao Riemersma passar o erro de um para o outro.",
        ],
      },
      {
        question: "Riemersma ou Floyd–Steinberg?",
        answer: [
          "O ",
          algo("floyd-steinberg"),
          " preserva um pouco mais de detalhe e tem uma textura mais fina. O Riemersma não segue as linhas, e nas áreas lisas não aparecem os riscos que a difusão por linhas pode deixar; em troca, o grão forma mais amontoados.",
        ],
      },
      colorFaq("o Riemersma"),
    ],
  },

  ostromoukhov: {
    description:
      "Dithering Ostromoukhov: difusão de erro com pesos que mudam a cada nível de cinza, para pontos uniformes de ruído azul. Como funciona e editor grátis.",
    intro:
      "O dithering Ostromoukhov é a difusão de erro que Victor Ostromoukhov apresentou na SIGGRAPH 2001. Ele manda o erro de cada pixel para apenas três vizinhos, como um Floyd–Steinberg enxuto, mas a parte de cada um muda conforme o nível de cinza, segundo uma tabela calibrada para que todo tom saia em pontos bem distribuídos, como ruído azul. Preserva o detalhe da difusão de erro sem as “minhocas” (fileirinhas de pontos) nem os trechos de padrão regular.",
    method: [
      "Os pixels são processados linha por linha, em direções alternadas (serpentina). Cada um é arredondado para a cor disponível mais próxima, e o erro vai para três vizinhos: o pixel seguinte da linha, o que fica abaixo e um passo atrás, e o que fica logo abaixo. Todo o erro segue adiante.",
      "O que o distingue é a origem dos pesos: uma tabela de 128 linhas, uma para cada nível de cinza, do preto ao cinza médio (os níveis mais claros espelham os mais escuros), consultada com o brilho original do pixel. Ostromoukhov calibrou a tabela para os pontos se espalharem como ruído azul em todos os níveis, e isso elimina as fileirinhas de pontos e os trechos de padrão regular que os pesos fixos produzem em alguns cinzas.",
      "Com uma paleta, o PixelSynth consulta a tabela pelo brilho do pixel quando Aproximar por está em Cor. Em Brilho, consulta pela posição do pixel entre as duas cores da escala mais próximas dele.",
    ],
    use: {
      bestFor: [
        "fotos e degradês suaves em 1-bit, como céu e pele, onde as “minhocas” do Floyd–Steinberg aparecem.",
      ],
      worksWith: [
        "1-bit, ",
        palette("grayscale-4"),
        " e paletas pequenas, como ",
        ...RETRO_PALETTES,
        ".",
      ],
      watchOut: [
        "paletas de muitas cores: a tabela é calibrada para níveis de cinza, e nelas o ganho sobre o ",
        algo("floyd-steinberg"),
        " é menor.",
      ],
      animation: DIFFUSION_FLICKER,
    },
    compare: [
      "Pontos uniformes de ruído azul, sem “minhocas”",
      "O mesmo detalhe, “minhocas” nas áreas lisas",
      "Grão fino, estável em animação",
      "Não segue as linhas, com mais amontoados",
    ],
    faq: [
      {
        question: "Ostromoukhov ou Floyd–Steinberg?",
        answer: [
          "Os dois preservam mais ou menos o mesmo detalhe e passam todo o erro adiante. O Ostromoukhov distribui os pontos mais por igual em todos os níveis de cinza: as áreas lisas e os degradês ficam mais calmos, sem as “minhocas” nem os trechos de padrão regular do ",
          algo("floyd-steinberg"),
          ".",
        ],
      },
      {
        question: "Por que só três vizinhos?",
        answer: [
          "Com três vizinhos, o método continua tão rápido e nítido quanto o Floyd–Steinberg. Mudar os pesos conforme o nível de cinza faz o que um filtro maior, de pesos fixos, não consegue: elimina os padrões que os pesos fixos formam em certos níveis.",
        ],
      },
      colorFaq("o Ostromoukhov"),
    ],
  },

  "bayer-2-2": {
    description:
      "Dithering ordenado Bayer 2×2: a menor matriz de limiares, 5 níveis de cinza e padrões de pixel marcantes. Como funciona, exemplos e editor grátis online.",
    intro:
      "O Bayer 2×2 é a menor matriz de dithering ordenado, do método que Bryce Bayer, da Kodak, publicou em 1973. Ele compara cada pixel com um de apenas quatro limiares, então só mostra cinco níveis de cinza, cada um com um padrão regular e marcante. O resultado é bem pixelado e gráfico, mais perto de um tecido ou de um bloco de pixel art do que de uma foto.",
    method: [
      "Uma matriz de 2×2 limiares se repete lado a lado pela imagem. Cada pixel é comparado com o limiar do lugar dele na matriz: os mais claros ficam brancos, e os mais escuros, pretos. Nada passa de um pixel para outro, então cada um pode ser calculado sozinho, em qualquer ordem.",
      "Os quatro limiares estão dispostos de modo que cada novo nível acenda o pixel mais distante dos que já estão acesos: um cinza-escuro acende um pixel por célula, 50% dá um xadrez perfeito, e o nível seguinte deixa só um pixel apagado. Com tão poucos níveis, os degradês se quebram em faixas visíveis.",
    ],
    use: {
      bestFor: [
        "visuais gráficos e marcantes, ícones pequenos e pixel art minúscula.",
      ],
      worksWith: [
        "paletas em que um xadrez parece a mistura de duas cores, como ",
        palette("cga-cyan-magenta", "CGA"),
        " ou ",
        palette("zx-spectrum"),
        ".",
      ],
      watchOut: [
        "faixas nos degradês, porque só há cinco níveis entre cada par de cores; o ",
        algo("bayer-4-4"),
        " tem 17.",
      ],
      animation: [ORDERED_STABLE],
    },
    compare: [
      "Marcante, 5 níveis, com faixas",
      "17 níveis, retrô clássico",
      "65 níveis, suave",
      "Orgânico, detalhado",
    ],
    faq: [
      {
        question: "O dithering de Bayer é bom para GIFs animados?",
        answer: [
          "Sim. O limiar de cada pixel só depende do lugar dele, então as áreas paradas ficam idênticas de um quadro para o outro, e os padrões regulares também comprimem bem em GIF.",
        ],
      },
      {
        question: "Bayer 2×2, 4×4 ou 8×8?",
        answer: [
          "Quanto maior a matriz, mais níveis de cinza e mais fino o padrão: 5 no 2×2, 17 no ",
          algo("bayer-4-4", "4×4"),
          " e 65 no ",
          algo("bayer-8-8", "8×8"),
          ". Escolha o 2×2 quando quiser que o próprio padrão seja o visual.",
        ],
      },
    ],
  },

  "bayer-4-4": {
    description:
      "Dithering ordenado Bayer 4×4: 17 níveis de cinza numa trama regular, a textura dos jogos retrô e dos primeiros computadores. Como funciona e editor grátis.",
    intro:
      "O Bayer 4×4 é o dithering ordenado clássico: uma matriz de 4×4 limiares, do método que Bryce Bayer publicou em 1973, repetida lado a lado pela imagem. Ele desenha 17 níveis de cinza numa trama regular, a textura da computação gráfica dos primeiros tempos e dos jogos retrô, e é rápido, previsível e perfeitamente estável em animação.",
    method: [
      "A matriz de 4×4 tem os números de 0 a 15 e é montada encaixando o padrão 2×2 dentro dele mesmo. Cada pixel é comparado com o limiar do lugar dele na matriz: os mais claros ficam brancos, e os mais escuros, pretos. Nada passa de um pixel para outro.",
      "Como cada nível acende o pixel mais distante dos que já estão acesos, todo cinza fica tão bem distribuído quanto a grade permite, e daí vem a trama característica. Dezesseis limiares dão 17 níveis: suficientes para os degradês parecerem suaves de longe e poucos o bastante para o padrão fazer parte do visual.",
    ],
    use: {
      bestFor: [
        "o visual de jogos retrô e da demoscene, gráficos de interface e GIFs animados.",
      ],
      worksWith: ["paletas pequenas, como ", ...RETRO_PALETTES, "."],
      watchOut: [
        "a grade, que aparece em fotos e pode formar moiré quando o resultado é redimensionado por uma fração, e não por um múltiplo inteiro.",
      ],
      animation: [
        ORDERED_STABLE,
        " ",
        { text: "Mercúrio", href: "/gallery/mercury" },
        ", na galeria, é um GIF feito com ele.",
      ],
    },
    compare: [
      "Trama clássica, estável",
      "Textura mais grossa, 5 níveis",
      "Mais fino, 65 níveis",
      "Sem grade, grão fino, também estável",
    ],
    faq: [
      {
        question: "Por que o dithering de Bayer é usado em jogos e GIFs?",
        answer: [
          "Ele é barato, cada pixel pode ser calculado sozinho, e o padrão fica preso à grade de pixels, então o que está parado não cintila de um quadro para o outro. A textura regular também comprime bem.",
        ],
      },
      {
        question: "Por que aparece moiré quando redimensiono a minha imagem?",
        answer: [
          "O padrão se repete a cada 4 pixels, e uma escala fracionada faz com que ele se choque com a nova grade de pixels. O PixelSynth amplia a imagem na tela e na exportação por múltiplos inteiros, sem suavizar, e tudo continua nítido; em outros programas, redimensione também por múltiplos inteiros e sem suavizar (vizinho mais próximo).",
        ],
      },
    ],
  },

  "bayer-8-8": {
    description:
      "Dithering ordenado Bayer 8×8: 65 níveis de cinza, degradês suaves e um padrão fino e regular, estável em animação. Como funciona e editor grátis online.",
    intro:
      "O Bayer 8×8 é a maior matriz de Bayer do PixelSynth: 64 limiares que se repetem a cada 8 pixels, do método que Bryce Bayer publicou em 1973. Ele desenha 65 níveis de cinza: os degradês parecem suaves, sem perder a textura regular e organizada do dithering ordenado, e o resultado é perfeitamente estável de um quadro para o outro.",
    method: [
      "A matriz de 8×8 tem os números de 0 a 63 e é montada encaixando o padrão 2×2 dentro dele mesmo duas vezes. Cada pixel é comparado com o limiar do lugar dele na matriz: os mais claros ficam brancos, e os mais escuros, pretos. Nada passa de um pixel para outro.",
      "Cada nível acende o pixel mais distante dos que já estão acesos, e assim os pontos ficam tão bem distribuídos quanto a grade permite. Com 64 limiares, os passos entre os níveis são pequenos o bastante para degradês suaves, e a trama é fina o bastante para quase sumir na maioria das imagens.",
    ],
    use: {
      bestFor: [
        "degradês suaves com cara de dithering ordenado, animações e imagens grandes em que a velocidade importa.",
      ],
      worksWith: [
        "1-bit, ",
        palette("grayscale-4"),
        " e qualquer paleta retrô.",
      ],
      watchOut: [
        "a trama, que ainda aparece nos meios-tons lisos, e o ar mais mecânico que as fotos ganham em relação à difusão de erro.",
      ],
      animation: [ORDERED_STABLE],
    },
    compare: [
      "Trama fina, 65 níveis",
      "Mais grosso, 17 níveis",
      "Grão no lugar da grade",
      "Orgânico, cintila em animação",
    ],
    faq: [
      {
        question: "Por que não usar uma matriz de Bayer ainda maior?",
        answer: [
          "Acima de 64 limiares, o ganho em suavidade é pequeno, e o padrão passa a se repetir em blocos maiores. Para uma textura fina e sem grade nenhuma, teste o ",
          algo("blue-noise"),
          ", que usa uma máscara de 64×64 sem estrutura regular.",
        ],
      },
      colorFaq("o Bayer 8×8"),
    ],
  },

  "clustered-dot-halftone-ordered": {
    description:
      "O dithering de pontos aglomerados junta pixels em pontos que crescem, como numa retícula impressa. Como funciona, exemplos, comparação e editor grátis.",
    intro:
      "O dithering de pontos aglomerados é um dithering ordenado cuja matriz de limiares faz um ponto crescer a partir do centro de cada célula, em vez de espalhar os pixels. Repetida a cada 4 pixels, ela imita os pontos da retícula da impressão offset. Foi assim que muitas impressoras a laser desenharam o cinza nos anos 1980: pontos aglomerados sobrevivem à impressão, com toner ou com tinta, muito melhor que pixels isolados.",
    method: [
      "Uma matriz de 4×4, com os números de 0 a 15, se repete pela imagem, e cada pixel é comparado com o limiar do lugar dele. No Bayer, os números seguidos ficam longe uns dos outros na célula. Aqui eles ficam lado a lado: conforme o tom muda, um único ponto cresce ou encolhe em cada célula, um pixel por vez.",
      "São 17 níveis, como no Bayer 4×4, mas com uma resolução efetiva menor: cada célula de 4×4 tem um ponto, e o detalhe mais fino que a célula se perde. Em troca, você ganha o aspecto sólido de uma retícula impressa, com pontos que resistem no papel.",
    ],
    use: {
      bestFor: [
        "visuais de jornal, de gibi e de material impresso, e imagens para imprimir em papel.",
      ],
      worksWith: [
        "as paletas ",
        palette("newsprint"),
        " e ",
        palette("riso", "Riso"),
        ".",
      ],
      watchOut: [
        "menos detalhe que no dithering de pontos dispersos; para uma retícula inclinada, com tamanho e forma do ponto ajustáveis, use ",
        algo("halftone"),
        ".",
      ],
      animation: [ORDERED_STABLE],
    },
    compare: [
      "Pontos em grade fixa, cara de impresso",
      "Retícula inclinada, tamanho ajustável",
      "Pontos dispersos, mais detalhe",
      "Orgânico, o mais detalhado",
    ],
    faq: [
      {
        question: "Pontos aglomerados ou dispersos?",
        answer: [
          "O dithering de pontos dispersos, como o ",
          algo("bayer-4-4", "Bayer"),
          ", espalha pixels isolados e dá o máximo de detalhe em telas. Os pontos aglomerados juntam os pixels, o que tem cara de impresso e se reproduz muito melhor no papel, onde pixels sozinhos borram ou somem.",
        ],
      },
      colorFaq("o dithering de pontos aglomerados"),
    ],
  },

  "blue-noise": {
    description:
      "O dithering com ruído azul espalha os pontos por igual, sem grade visível: um grão fino e natural, estável em animação. Veja como funciona e teste de graça.",
    intro:
      "O dithering com ruído azul compara cada pixel com uma máscara de limiares distribuídos do modo mais uniforme possível, sem nenhuma estrutura repetida que o olho perceba. A ideia vem do trabalho de Robert Ulichney sobre dithering digital, e a máscara é montada com o método void-and-cluster, que ele publicou em 1993. O resultado é um grão fino e natural, com a velocidade e a estabilidade entre quadros do dithering ordenado.",
    method: [
      "O PixelSynth repete pela imagem uma máscara de 64×64, com 4.096 limiares. Cada pixel fica branco quando o brilho dele passa do limiar daquele lugar, exatamente como no Bayer, e nada passa de um pixel para outro. O que muda é a máscara: os limiares estão dispostos para que, em qualquer nível de cinza, os pixels acesos fiquem espalhados por igual, sem amontoados e sem grade.",
      "“Azul” descreve o espectro do ruído: a energia dele está nas frequências altas, o detalhe fino que o olho mistura com mais facilidade, e quase não há nada nas baixas, em que o ruído parece mancha. Com 64 pixels de lado, o bloco é grande o bastante para a repetição ser praticamente invisível.",
    ],
    use: {
      bestFor: ["fotos e degradês que devem parecer naturais, e animações."],
      worksWith: ["qualquer paleta, de 1-bit a ", ...RETRO_PALETTES, "."],
      watchOut: [
        "bordas com um pouco menos de detalhe que na difusão de erro, porque a máscara não se adapta à imagem.",
      ],
      animation: [
        ORDERED_STABLE,
        " O grão fica no lugar, como o de uma foto em filme.",
      ],
    },
    compare: [
      "Grão fino e uniforme, sem grade",
      "Trama visível",
      "Mais nítido, cintila em animação",
      "Ruído branco, com amontoados",
    ],
    faq: [
      {
        question: "Ruído azul ou Floyd–Steinberg?",
        answer: [
          "O ",
          algo("floyd-steinberg"),
          " preserva um pouco mais de detalhe em imagens paradas. O Ruído azul é mais estável: os pontos não cintilam em animações, e não há “minhocas”, as fileirinhas de pontos.",
        ],
      },
      {
        question: "Qual é a diferença entre Ruído azul e Void-and-Cluster?",
        answer: [
          "As duas máscaras são montadas com o método void-and-cluster. O Ruído azul usa uma máscara grande, de 64×64, em que nenhuma repetição aparece; o ",
          algo("void-and-cluster"),
          " usa a matriz clássica de 16×16, cujo leve ritmo dá uma textura mais orgânica, com um pouco de estrutura.",
        ],
      },
    ],
  },

  knoll: {
    description:
      "Dithering Knoll: dithering ordenado que mistura 16 cores da paleta para chegar à cor de cada pixel. Estável e fiel às cores. Como funciona e editor grátis.",
    intro:
      "O dithering Knoll, criado por Thomas Knoll na Adobe em 1999, é um dithering ordenado feito para paletas de cores. O caminho comum é clarear ou escurecer cada pixel conforme o limiar e pegar a cor mais próxima, o que desvia os matizes em paletas irregulares. O Knoll procura uma mistura de cores da paleta cuja média seja a cor do pixel e deixa uma matriz de Bayer 4×4 distribuir essa mistura. As cores continuam fiéis, e o padrão fica perfeitamente parado em animação.",
    method: [
      "Para cada cor da imagem, o algoritmo monta uma mistura de 16 cores da paleta, uma por vez: escolhe a cor da paleta mais próxima do alvo somado ao erro acumulado e depois acrescenta ao erro a diferença entre o alvo e essa escolha. Na média, as 16 escolhas chegam tão perto do alvo quanto a paleta permite. Ordenadas da mais escura à mais clara, elas preenchem as 16 células da matriz de Bayer 4×4, e cada pixel mostra a escolha que o número da sua célula indica.",
      "O PixelSynth calcula cada mistura uma vez por cor e mede as diferenças de cor em OKLab. Em preto e branco, ou com uma paleta e Brilho em Aproximar por, as misturas são os níveis de cinza que o Bayer já desenha, e o Knoll é exatamente o Bayer 4×4. A imagem no alto da página usa a paleta PICO-8 com Cor em Aproximar por: é aí que a diferença aparece.",
    ],
    use: {
      bestFor: [
        "paletas de cores em animação, sprites e arte de interface que precisam manter as cores.",
      ],
      worksWith: [
        "paletas com Cor em Aproximar por, como ",
        ...COLOR_PALETTES,
        ".",
      ],
      watchOut: [
        "misturas que juntam várias cores numa célula e ficam salpicadas em paletas de muitas cores; o ",
        algo("yliluoma"),
        " limita cada mistura a duas.",
      ],
      animation: [ORDERED_STABLE],
    },
    compare: [
      "Cores fiéis, grade de 4×4",
      "A mesma grade, com as cores desviadas",
      "Duas cores por mistura, mais calmo",
      "Detalhado, cintila em animação",
    ],
    faq: [
      {
        question: "Por que não usar o Bayer com uma paleta de cores?",
        answer: [
          "O ",
          algo("bayer-4-4", "Bayer"),
          " clareia ou escurece cada pixel conforme o limiar, por igual nos três canais, e depois pega a cor mais próxima. Numa paleta irregular, isso empurra algumas cores para o matiz errado. O Knoll mistura as próprias cores da paleta, e cada padrão dá, na média, a cor de partida.",
        ],
      },
      {
        question: "O Knoll é diferente do Bayer 4×4 em preto e branco?",
        answer: [
          "Não. Com duas cores, a única mistura possível é um nível de cinza, que o ",
          algo("bayer-4-4"),
          " desenha com a mesma matriz. O Knoll faz diferença com uma paleta e Cor em Aproximar por.",
        ],
      },
    ],
  },

  yliluoma: {
    description:
      "O dithering Yliluoma acha as duas cores da paleta cuja mistura mais se aproxima de cada pixel e as distribui com uma matriz de Bayer 8×8. Teste de graça.",
    intro:
      "O dithering ordenado de Joel Yliluoma para qualquer paleta, publicado em 2011, responde à mesma pergunta que o de Knoll: como desenhar, com um padrão fixo, uma cor que a paleta não tem. Para cada cor, ele escolhe o par de cores da paleta e a proporção cuja mistura parece mais próxima, com uma penalidade para pares de cores muito diferentes entre si, e distribui a mistura com uma matriz de Bayer 8×8. Os padrões são calmos, de duas cores, e estáveis em animação.",
    method: [
      "Para cada cor da imagem, o algoritmo testa pares de cores da paleta em todas as proporções, de 0/64 a 64/64. Cada mistura recebe uma nota pela diferença em relação ao alvo, mais uma penalidade que cresce com a diferença entre as duas cores, e ainda mais em misturas desiguais, em que uns poucos pixels de uma cor distante pareceriam ruído. Vencem o par e a proporção de menor nota.",
      "Cada pixel mostra então a segunda cor quando o número dele na matriz de Bayer 8×8 é menor que a proporção, e a primeira nos outros casos: uma proporção de 16 acende 16 de cada 64 pixels. O PixelSynth calcula cada mistura uma vez por cor, combinando as seis cores da paleta mais próximas dela com qualquer outra, e mede as diferenças em OKLab, um espaço de cor em que as distâncias acompanham o quanto as cores parecem diferentes.",
      "Em preto e branco, ou com uma paleta e Brilho em Aproximar por, o melhor par são sempre os dois níveis em volta do cinza, e o Yliluoma é exatamente o Bayer 8×8. A imagem no alto da página usa a paleta PICO-8 com Cor em Aproximar por.",
    ],
    use: {
      bestFor: [
        "pixel art e ilustrações em paletas fixas, GIFs coloridos e imagens em que aparecem o desvio de cor do Bayer ou os salpicos do Knoll.",
      ],
      worksWith: [
        "paletas com Cor em Aproximar por, como ",
        ...COLOR_PALETTES,
        ".",
      ],
      watchOut: [
        "cores que ficam longe de qualquer par da paleta: com só duas por mistura, elas saem mais chapadas que no ",
        algo("knoll"),
        " ou na difusão de erro.",
      ],
      animation: [ORDERED_STABLE],
    },
    compare: [
      "Misturas de duas cores, padrões calmos",
      "Até 16 cores por mistura",
      "A mesma grade, com as cores desviadas",
      "Detalhado, cintila em animação",
    ],
    faq: [
      {
        question: "Yliluoma ou Knoll?",
        answer: [
          "Os dois mantêm as cores fiéis com um padrão fixo. O ",
          algo("knoll"),
          " mistura até 16 cores por célula e chega mais perto de cada cor; o Yliluoma mistura só duas, com uma penalidade para pares de cores distantes, e os padrões saem mais limpos e menos salpicados. Ele também usa a matriz maior, de 8×8, com 65 passos por mistura.",
        ],
      },
      {
        question: "Para que serve a penalidade?",
        answer: [
          "Para impedir que cores muito diferentes se misturem: um pixel branco solto numa área vermelho-escura pode dar a média certa, mas parece ruído. A penalidade cresce com a diferença entre as duas cores, mais ainda em misturas desiguais, então o algoritmo prefere cores parecidas, a não ser que só as diferentes cheguem ao alvo.",
        ],
      },
      {
        question: "O Yliluoma é diferente do Bayer 8×8 em preto e branco?",
        answer: [
          "Não. Com duas cores, o melhor par é sempre preto e branco, misturados conforme o nível de cinza, e é isso que o ",
          algo("bayer-8-8"),
          " desenha. A diferença aparece com uma paleta e Cor em Aproximar por.",
        ],
      },
    ],
  },

  "random-dither": {
    description:
      "O dithering aleatório compara cada pixel com um limiar sorteado, para uma textura áspera e granulada. Como funciona, por que é ruidoso e editor grátis.",
    intro:
      "O dithering aleatório é o jeito mais simples de quebrar as faixas de um degradê: cada pixel é comparado com um limiar aleatório, e não com um fixo. É a ideia mais antiga do dithering e dá uma textura áspera, granulada e fotográfica, sem padrão nenhum.",
    method: [
      "Para cada pixel é sorteado um número entre 0 e 255, e o pixel fica branco se o brilho dele for maior. Na média, um cinza com 30% de brilho acende 30% dos pixels, então os tons saem certos, mas os pontos caem onde o acaso quiser: uns se amontoam, e algumas áreas ficam vazias.",
      "Isso é ruído branco, com energia em todas as frequências, inclusive nas baixas, que o olho vê como manchas. Por isso o dithering aleatório parece mais ruidoso que o ruído azul com a mesma quantidade de pontos.",
    ],
    use: {
      bestFor: ["texturas ásperas, de grão de filme, fotocópia e glitch."],
      worksWith: [
        "1-bit, ",
        palette("sepia"),
        " e ",
        palette("cyanotype"),
        ".",
      ],
      watchOut: [
        "pouco detalhe e áreas manchadas; para um grão fino, escolha ",
        algo("blue-noise"),
        ".",
      ],
      animation: [
        "Estável. Os limiares aleatórios vêm de uma semente, então cada pixel mantém o mesmo em todos os quadros.",
      ],
    },
    compare: [
      "Grão áspero, com amontoados",
      "Grão fino e uniforme",
      "Orgânico, equilibrado",
      "Detalhado, nítido",
    ],
    faq: [
      {
        question: "Por que o dithering aleatório parece tão ruidoso?",
        answer: [
          "Porque os limiares aleatórios deixam os pontos se amontoarem e abrirem buracos, que o olho vê como manchas. O ",
          algo("blue-noise"),
          " espalha a mesma quantidade de pontos por igual e, por isso, parece muito mais fino.",
        ],
      },
      {
        question: "Quando o dithering aleatório é útil?",
        answer: [
          "Quando você quer aspereza, e não precisão: um zine fotocopiado, um cartaz lo-fi ou uma textura ruidosa para pôr sobre outra arte, com o fundo transparente.",
        ],
      },
    ],
  },

  "void-and-cluster": {
    description:
      "Dithering Void-and-Cluster, o método de Robert Ulichney, de 1993: uma máscara equilibrada de 16×16 para uma textura suave e orgânica. Teste de graça.",
    intro:
      "O void-and-cluster é o método que Robert Ulichney publicou em 1993 para montar matrizes de dithering ordenado com as qualidades do ruído azul. Ele procura, repetidas vezes, o aglomerado de pontos mais apertado (cluster) e o maior vazio entre eles (void), e com isso numera cada posição da matriz. O PixelSynth usa uma matriz clássica de 16×16, que dá uma textura suave e orgânica, com um leve ritmo que se repete.",
    method: [
      "A montagem começa com alguns pontos aleatórios, que vão sendo acomodados: o ponto do aglomerado mais apertado passa para o maior vazio, até nada mais mudar. Depois, cada posição é numerada: tirar pontos dos aglomerados mais apertados dá os números mais baixos, e preencher os maiores vazios dá os mais altos. Aglomerados e vazios são medidos com um desfoque gaussiano numa grade em que um lado continua no outro, e assim a matriz se repete sem emenda.",
      "Usar a matriz é como usar a de Bayer. As 16×16 posições, com 256 limiares, se repetem pela imagem, e cada pixel fica branco quando o brilho dele passa do limiar daquele lugar. É um nível para cada cinza que uma imagem pode ter, com os pontos espalhados por igual e sem a trama do Bayer.",
    ],
    use: {
      bestFor: [
        "uma textura suave e orgânica, mas ainda ordenada, e animações.",
      ],
      worksWith: ["qualquer paleta, e 1-bit com duas ou três cores de ponto."],
      watchOut: [
        "a repetição a cada 16 pixels, que pode aparecer de leve em áreas lisas grandes; o ",
        algo("blue-noise"),
        " usa uma máscara de 64×64 para escondê-la.",
      ],
      animation: [ORDERED_STABLE],
    },
    compare: [
      "Orgânico, leve ritmo de 16 px",
      "O mesmo método, sem repetição visível",
      "Trama regular",
      "Grão desequilibrado, com amontoados",
    ],
    faq: [
      {
        question: "O que quer dizer void-and-cluster?",
        answer: [
          "Vazio e aglomerado. O aglomerado (cluster) é onde os pontos estão mais apertados, e o vazio (void) é o maior buraco entre eles. O método numera as posições tirando pontos dos aglomerados e preenchendo os vazios, repetidas vezes, para que todo nível de cinza fique o mais bem distribuído possível.",
        ],
      },
      {
        question: "Void-and-Cluster ou Ruído azul?",
        answer: [
          "Os dois vêm do mesmo método. O ",
          algo("blue-noise"),
          " usa uma máscara maior, para um grão sem repetição visível; a matriz menor do Void-and-Cluster tem um leve ritmo, que cai bem em algumas imagens.",
        ],
      },
    ],
  },

  halftone: {
    description:
      "Dithering em retícula (halftone): pontos redondos, elípticos, quadrados, em losango ou cruz numa grade inclinada, como no jornal e nos gibis. Teste de graça.",
    intro:
      "A retícula (halftone) transforma uma imagem numa grade de pontos que crescem nas sombras e encolhem nas luzes, do jeito que jornais e revistas imprimem fotografias desde o fim do século 19; Frederic Ives patenteou um dos primeiros processos de retícula nos anos 1880. No PixelSynth você escolhe o tamanho da retícula, o ângulo e a forma do ponto: redondo, elipse, quadrado, losango ou cruz.",
    method: [
      "A imagem é coberta por uma grade de células, girada no ângulo da retícula (45° por padrão, o ângulo clássico da tinta preta, em que as fileiras de pontos menos aparecem). Cada célula tem um ponto. Os pixels são ordenados pela distância até o centro da célula, medida conforme a forma do ponto, e cada um recebe tinta quando a imagem ali é mais escura que o limiar dele: o ponto cresce a partir do centro conforme o tom escurece.",
      "A ordem leva em conta onde cada pixel cai de fato na grade girada, e isso mantém exato cada nível de cinza. No modo CMYK, cada tinta tem a sua retícula, nos ângulos clássicos: ciano a 15°, magenta a 75°, amarelo a 0° e preto a 45°. Impressas uma sobre a outra, elas formam pequenas rosetas em vez de moiré.",
      "A forma decide como os pontos se encontram. Os redondos encostam nos quatro vizinhos de uma vez, com 50% de tinta, o que pode aparecer como um salto num degradê suave. O ponto em elipse das gráficas encosta primeiro numa direção da retícula e só depois na outra, e os meios-tons passam sem salto. Os losangos se encontram pelas pontas com 50% de tinta, como num xadrez, e os quadrados nunca se encostam: o papel entre eles se estreita até virar uma grade de linhas. A cruz é um sinal de mais cujos braços só alcançam os dos vizinhos depois dos 50%, e deixa quadrados de papel que vão se fechando.",
    ],
    use: {
      bestFor: [
        "visuais de jornal, pop art, gibi e cartaz, serigrafia e risografia.",
      ],
      worksWith: [
        "as paletas ",
        palette("newsprint"),
        " e ",
        palette("riso", "Riso"),
        ", o modo CMYK e um fundo transparente, para pôr os pontos sobre outra arte.",
      ],
      watchOut: [
        "imagens pequenas, que têm poucas células: uma de 400 px com uma retícula de 8 px tem só uns 50 pontos de largura. Para mais detalhe, use uma imagem maior ou diminua o Tamanho da retícula.",
      ],
      animation: [
        "Estável. A retícula fica fixa, e só mudam os pontos onde a imagem se mexe.",
      ],
    },
    compare: [
      "Pontos inclinados, retícula ajustável",
      "Grade fixa de 4×4, sem ângulo",
      "Linhas no lugar dos pontos",
      "Pixels espalhados, o mais detalhado",
    ],
    faq: [
      {
        question: "Como faço um efeito de retícula numa foto?",
        answer: [
          "Abra a foto no editor e escolha Retícula em Algoritmo. O Tamanho da retícula é a distância entre os pontos: quanto maior, maiores eles ficam. Depois, defina o Ângulo da retícula e a Forma do ponto. Um pouco de Contraste dá mais força aos pontos. Salve em PNG, ou em SVG para ampliar sem limite.",
        ],
      },
      {
        question: "Que ângulo de retícula devo usar?",
        answer: [
          "45° é a escolha clássica: o olho percebe menos as fileiras na diagonal, e a retícula quase some. Com 0° ou 90°, a grade passa a fazer parte do visual, de propósito.",
        ],
      },
      {
        question: "Que forma de ponto devo usar?",
        answer: [
          "Redondo é o ponto clássico do jornal. Elipse é o que as gráficas usam em retratos e degradês suaves: os pontos se juntam em duas etapas, e os meios-tons não dão saltos. Quadrado e Losango dão uma textura mais dura e gráfica, e Cruz transforma a retícula num padrão de sinais de +.",
        ],
      },
      {
        question: "Dá para fazer retícula em CMYK?",
        answer: [
          "Sim. Escolha CMYK em Cor: ciano, magenta, amarelo e preto ganham cada um a sua retícula, no ângulo clássico, e são impressos um sobre o outro em fundo branco, como na quadricromia. Exporte como Chapas para ter a retícula de cada tinta num arquivo separado, em preto, para fotolitos ou másteres de riso.",
        ],
      },
      {
        question: "Dá para exportar os pontos em vetor?",
        answer: [
          "Sim. Escolha SVG em Exportar. Com uma só cor de ponto, em CMYK ou em RGB, os pontos são desenhados pelo próprio contorno, os redondos como círculos de verdade, com uma camada por tinta, e ficam nítidos em qualquer tamanho. Com várias cores de ponto ou uma paleta, cada pixel é desenhado como um quadrado.",
        ],
      },
    ],
  },

  "line-screen": {
    description:
      "A retícula de linhas desenha com linhas paralelas que engrossam conforme o tom, como numa gravura ou cédula. Ajuste entrelinha, ângulo e onda. Teste de graça.",
    intro:
      "A retícula de linhas desenha a imagem com linhas paralelas que engrossam nas sombras e afinam nas luzes, como uma gravura em cobre, o retrato de uma cédula ou uma ilustração científica antiga. Defina a entrelinha e o ângulo, deixe as áreas claras levantarem as linhas como o traço de um osciloscópio ou faça ondas com elas.",
    method: [
      "A imagem é atravessada por linhas paralelas, com uma distância fixa entre elas, giradas no ângulo da retícula. Os pixels são ordenados pela distância até o meio da linha, e cada um recebe tinta quando a imagem ali é mais escura que o limiar dele: cada linha se alarga a partir do meio, uma fileira de pixels por vez, conforme o tom escurece.",
      "Duas opções curvam as linhas. Nas áreas claras, o Deslocamento empurra as linhas na perpendicular, em até quatro entrelinhas, e a imagem vira um relevo de cristas. A Onda faz as linhas ondularem ao longo do comprimento, com amplitude e comprimento de onda ajustáveis.",
    ],
    use: {
      bestFor: [
        "visuais de gravura e de cédula, cartazes e retratos em linhas de relevo.",
      ],
      worksWith: [
        "1-bit, ",
        palette("sepia"),
        " e ",
        palette("cyanotype"),
        ".",
      ],
      watchOut: [
        "um Tamanho da retícula pequeno, que achata os tons: os pixels entre duas linhas limitam quantas espessuras uma linha pode ter. Em imagens pequenas, use um maior.",
      ],
      animation: [
        "Estável sem deslocamento: as linhas ficam no lugar e só mudam de espessura onde a imagem muda.",
      ],
    },
    compare: [
      "Linhas de gravura, ajustáveis",
      "Linhas cruzadas nas sombras",
      "Pontos no lugar das linhas",
      "Pixels espalhados, o mais detalhado",
    ],
    faq: [
      {
        question: "Como faço um efeito de gravura numa foto?",
        answer: [
          "Abra a foto no editor e escolha Retícula de linhas em Algoritmo. O Tamanho da retícula é a distância entre as linhas, e o Ângulo da retícula, a direção delas. Um pouco de Contraste e de Nitidez faz as linhas parecerem cortadas a buril.",
        ],
      },
      {
        question: "Para que serve o Deslocamento?",
        answer: [
          "Para empurrar cada linha na perpendicular onde a imagem é clara: juntas, elas desenham a imagem como uma sequência de cristas ou o traço de um osciloscópio. Linhas claras sobre um fundo preto dão o visual clássico.",
        ],
      },
      {
        question: "Dá para exportar a retícula de linhas em vetor?",
        answer: [
          "Sim. Escolha SVG em Exportar: com uma só cor de linha, em CMYK ou em RGB, cada linha sai como um contorno liso, com uma camada por tinta, nítido em qualquer tamanho. São formas preenchidas, e uma máquina de recorte segue as bordas delas. Já uma plotter com caneta precisa de um traço só, no meio de cada linha: para ela, ainda é preciso converter as formas em linhas centrais.",
        ],
      },
    ],
  },

  "cross-hatch": {
    description:
      "A hachura cruzada sombreia com linhas paralelas e, nas sombras, com outras que as cruzam, como num desenho a caneta ou numa água-forte. Teste de graça.",
    intro:
      "A hachura cruzada sombreia a imagem como uma caneta ou um buril: linhas paralelas que engrossam conforme o tom escurece e, nas sombras, um segundo conjunto que as cruza. Defina a entrelinha e o ângulo; o segundo conjunto fica sempre em ângulo reto com o primeiro.",
    method: [
      "A imagem é coberta por uma grade de células, girada no ângulo da retícula. Uma linha passa pelo meio de cada célula, e os pixels são ordenados pela distância até ela. Uma segunda linha cruza a célula em ângulo reto, e os pixels dela vêm depois na ordem: ela só começa quando as primeiras linhas cobrem 30% da folha. As primeiras então esperam até as segundas ficarem com a mesma espessura, perto dos 50% de tinta, e dali em diante todas engrossam juntas. Um pixel recebe tinta quando a imagem ali é mais escura que o limiar dele.",
      "A ordem leva em conta onde cada pixel cai de fato na grade girada, e isso mantém exato cada nível de cinza, seja qual for a entrelinha: um conjunto de linhas nas luzes, um segundo que entra nos meios-tons e, nas sombras, uma malha cujos quadrados de papel vão se fechando. No modo CMYK, cada tinta é hachurada no seu próprio ângulo.",
    ],
    use: {
      bestFor: [
        "visuais de nanquim e de água-forte, sombreado de quadrinhos e cartazes.",
      ],
      worksWith: [
        "1-bit, ",
        palette("sepia"),
        " e ",
        palette("newsprint"),
        ", e o modo CMYK, em que cada uma das quatro tintas tem o seu ângulo.",
      ],
      watchOut: [
        "um Tamanho da retícula pequeno, que deixa poucos pixels por linha e faz o segundo conjunto entrar de repente; de 8 px para cima, a passagem é mais suave.",
      ],
      animation: [
        "Estável. As linhas ficam fixas, e só a espessura delas muda onde a imagem se mexe.",
      ],
    },
    compare: [
      "Linhas cruzadas nas sombras",
      "Um só conjunto de linhas, que podem se curvar",
      "Pontos no lugar das linhas",
      "Pixels espalhados, o mais detalhado",
    ],
    faq: [
      {
        question: "Como faço um efeito de hachura cruzada numa foto?",
        answer: [
          "Abra a foto no editor e escolha Hachura cruzada em Algoritmo. Depois, defina o Tamanho da retícula, que é a distância entre as linhas, e o Ângulo da retícula. Um pouco de Contraste ajuda: o segundo conjunto de linhas passa a aparecer só nas sombras de verdade.",
        ],
      },
      {
        question:
          "Qual é a diferença entre Hachura cruzada e Retícula de linhas?",
        answer: [
          "A ",
          algo("line-screen"),
          " desenha um só conjunto de linhas, que podem se curvar com a imagem ou ondular. A Hachura cruzada mantém as linhas retas e, a partir de 30% de tinta, acrescenta um segundo conjunto em ângulo reto: os meios-tons e as sombras viram uma malha, em vez de linhas cada vez mais grossas.",
        ],
      },
      {
        question: "Dá para exportar a hachura em vetor?",
        answer: [
          "Sim. Escolha SVG em Exportar: com uma só cor de linha, em CMYK ou em RGB, as linhas saem como contornos lisos, com uma camada por tinta, nítidos em qualquer tamanho.",
        ],
      },
    ],
  },

  ascii: {
    description:
      "Arte ASCII de qualquer imagem: cada célula vira o caractere que corresponde ao tom dela. Use a escala pronta, blocos, dígitos ou o seu texto. Grátis.",
    intro:
      "A arte ASCII desenha uma imagem com caracteres em vez de pontos. A imagem é dividida em células, e cada uma recebe o caractere cujo peso corresponde ao tom dela, do espaço vazio até o # ou o @. Era assim que os computadores dos anos 1960 imprimiam imagens, em impressoras que só conheciam texto; o ASCII em si, o conjunto de caracteres, é de 1963.",
    method: [
      "A imagem é dividida numa grade de células, de 6 × 8 pixels cada uma no menor tamanho. A média dos pixels de uma célula dá um cinza, e esse cinza escolhe um caractere de uma escala ordenada pela quantidade de tinta que cada um tem na fonte: os caracteres dividem os tons por igual, do mais leve ao mais pesado. O caractere é desenhado com a fonte de pixels do próprio PixelSynth, de 5 × 7, em múltiplos inteiros do tamanho dela, para ficar nítido.",
      "O conjunto Padrão tem os dez caracteres clássicos, na ordem de tinta desta fonte: um espaço e depois . - : + = * % @ #. O Detalhado usa os 95 caracteres imprimíveis; o Blocos, os sombreados ░▒▓█; e o Dígitos, os algarismos. Os caracteres que você digita em Personalizado são ordenados do mesmo jeito. Um texto funciona de outra forma: as letras mantêm a ordem e se repetem pela imagem, linha após linha, e o tom decide o peso de cada uma, de invisível a duas vezes mais grossa.",
      "Com uma só cor de ponto, os caracteres ficam dessa cor sobre o fundo; com duas ou três, cada caractere recebe a cor da faixa de tom da célula. Numa paleta, toda célula tem duas cores: atrás, a mais escura da paleta (ou a mais clara, com caracteres escuros) e, na frente, a cor que, misturada a ela, mais se aproxima da célula. Em CMYK, cada tinta é uma camada própria de caracteres, deslocada meia célula das outras.",
    ],
    use: {
      bestFor: [
        "visuais de terminal e de computador antigo, cartazes e zines, e imagens que você pode colar como texto.",
      ],
      worksWith: [
        "1-bit em verde ou âmbar sobre preto, ",
        palette("gameboy"),
        " e ",
        palette("c64"),
        ", e um Tamanho do caractere maior: com menos caracteres, e maiores, a imagem fica mais legível.",
      ],
      watchOut: [
        "detalhes menores que uma célula, que se perdem: no menor Tamanho do caractere, uma imagem de 1.200 px de largura tem só 200 caracteres por linha. Num retrato, o rosto precisa ocupar o quadro.",
      ],
      animation: [
        "Estável. O caractere de uma célula só depende dos pixels dela, então as áreas paradas mantêm os caracteres de um quadro para o outro.",
      ],
    },
    compare: [
      "Caracteres pelo tom",
      "Caracteres, com os contornos traçados",
      "Pontos no lugar dos caracteres",
      "Padrões de pixels numa grade fixa",
    ],
    faq: [
      {
        question: "Como converto uma imagem em arte ASCII?",
        answer: [
          "Abra a imagem no editor e escolha ASCII em Algoritmo. Escolha um conjunto em Caracteres e um Tamanho do caractere, depois ajuste o Brilho e o Contraste: o ASCII fica com poucos tons, e uma imagem contrastada fica mais legível.",
        ],
      },
      {
        question: "Posso salvar o resultado como texto?",
        answer: [
          "Sim. Escolha Texto em Exportar para copiar o texto ou salvar um arquivo .txt, com um caractere por célula, e colar onde houver uma fonte monoespaçada. Os formatos de imagem (PNG, SVG, GIF) mantêm as cores e a fonte de pixels.",
        ],
      },
      {
        question: "Posso usar os meus caracteres ou um texto?",
        answer: [
          "Sim. Escolha Personalizado e digite os caracteres: o editor os ordena do mais leve ao mais pesado. Ou escolha Seu texto: as palavras se repetem pela imagem na ordem de leitura e ficam mais grossas onde o tom é mais forte. A fonte tem as letras acentuadas do português; qualquer outra sai sem o acento.",
        ],
      },
      {
        question: "Que fonte ele usa?",
        answer: [
          "Uma fonte de pixels de 5 × 7 desenhada para o PixelSynth, numa célula de 6 × 8. Ela faz parte do editor: o resultado é o mesmo em qualquer navegador e sai em pixels nítidos em qualquer escala.",
        ],
      },
    ],
  },

  "edge-ascii": {
    description:
      "O ASCII com contornos traça as formas com | / - \\ e sombreia o resto com caracteres pelo tom, como arte ASCII feita à mão. Grátis, no navegador.",
    intro:
      "O ASCII com contornos acrescenta desenho à arte ASCII. Onde um contorno passa por uma célula, ela recebe o caractere de linha que o acompanha, um |, /, - ou \\, como faz quem digita arte ASCII à mão para traçar uma silhueta. As outras células são sombreadas pelo tom, como no ASCII comum.",
    method: [
      "Primeiro vêm os contornos. O cinza é suavizado um pouco, para o limite entre duas áreas ficar e o grão dentro delas sumir. Depois, em cada pixel, um filtro de Sobel mede a rapidez com que o cinza muda e em que direção. Cada célula reúne os gradientes dos seus pixels num tensor de estrutura, que dá a direção dominante da célula e o quanto os pixels concordam com ela. Uma célula com um gradiente forte numa só direção é um contorno e recebe o caractere que corre ao longo dele: | para um contorno vertical, - para um horizontal, / ou \\ para as diagonais.",
      "Em Contornos, você define a força mínima que um gradiente precisa ter, para passarem só os contornos mais duros ou também os mais fracos. As células que ficam abaixo dela, e as que têm pixels em desacordo (um canto, uma textura), são sombreadas pelo tom com os caracteres escolhidos, como no ASCII, menos os quatro de linha: um traço que representasse um tom pareceria um contorno.",
    ],
    use: {
      bestFor: [
        "visuais de desenho a traço e de quadrinhos, logotipos, arquitetura e retratos de contornos bem definidos.",
      ],
      worksWith: [
        "um pouco de Desfoque, em Filtros, para acalmar a textura; os conjuntos, tamanhos e cores do ",
        algo("ascii"),
        ", que valem aqui também; 1-bit ou ",
        palette("gameboy"),
        ".",
      ],
      watchOut: [
        "texturas agitadas (grama, cabelo, grão de filme), que são confundidas com contornos e se enchem de linhas: diminua Contornos ou coloque um pouco de Desfoque.",
      ],
      animation: [
        "Estável quase sempre. Um contorno que fica bem no limite pode aparecer e sumir de um quadro para o outro.",
      ],
    },
    compare: [
      "Caracteres, com os contornos traçados",
      "Caracteres só pelo tom",
      "Traços de caneta, cruzados nas sombras",
      "Linhas que engrossam com o tom",
    ],
    faq: [
      {
        question: "O que é o ASCII com contornos?",
        answer: [
          "É arte ASCII em que o contorno das formas é desenhado com caracteres de linha, em vez de ficar por conta do sombreado. Tem mais cara de desenho, e os contornos continuam nítidos mesmo com poucos caracteres.",
        ],
      },
      {
        question: "Como fico só com os contornos?",
        answer: [
          "Escolha Personalizado em Caracteres e apague o que estiver no campo. Sem caracteres para sombrear, só os de linha são desenhados, sobre um fundo vazio.",
        ],
      },
      {
        question: "Posso salvar como texto?",
        answer: [
          "Sim. Escolha Texto em Exportar para copiar o texto ou salvar um arquivo .txt com um caractere por célula, inclusive os de linha.",
        ],
      },
    ],
  },
};

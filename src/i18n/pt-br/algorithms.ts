import type { AlgorithmPagesTexts } from "@/i18n/en/algorithms";
import { PANEL } from "@/i18n/pt-br/panel";
import { ALGORITHMS, type AlgorithmId } from "@/lib/algorithms";
import type { FaqPart } from "@/lib/faq";

const algorithm = (slug: AlgorithmId): FaqPart => ({
  text: PANEL.algorithms[slug],
  href: `/algorithms/${slug}`,
});

/** O título da página de cada um, como se procura por ele. */
const HEADINGS: Record<AlgorithmId, string> = {
  "floyd-steinberg": "Dithering Floyd–Steinberg",
  "jarvis-judice-and-ninke-jjn": "Dithering Jarvis–Judice–Ninke",
  stucki: "Dithering Stucki",
  burkes: "Dithering Burkes",
  sierra: "Dithering Sierra",
  "two-row-sierra": "Dithering Sierra de duas linhas",
  "sierra-lite": "Dithering Sierra Lite",
  atkinson: "Dithering Atkinson",
  "dot-diffusion": "Dithering por difusão de pontos",
  riemersma: "Dithering Riemersma",
  ostromoukhov: "Dithering Ostromoukhov",
  "bayer-2-2": "Dithering Bayer 2×2",
  "bayer-4-4": "Dithering Bayer 4×4",
  "bayer-8-8": "Dithering Bayer 8×8",
  "clustered-dot-halftone-ordered": "Dithering de pontos aglomerados",
  "blue-noise": "Dithering com ruído azul",
  knoll: "Dithering Knoll",
  yliluoma: "Dithering Yliluoma",
  "random-dither": "Dithering aleatório",
  "void-and-cluster": "Dithering Void-and-Cluster",
  halftone: "Dithering em retícula",
  "line-screen": "Dithering em retícula de linhas",
  "cross-hatch": "Dithering em hachura cruzada",
  ascii: "Dithering em ASCII",
  "edge-ascii": "Dithering em ASCII com contornos",
};

export const ALGORITHM_PAGES: AlgorithmPagesTexts = {
  index: {
    title: "Algoritmos de dithering comparados",
    description: `Compare ${ALGORITHMS.length} algoritmos de dithering no mesmo rosto: Floyd–Steinberg, Atkinson, Bayer, ruído azul, retícula, ASCII e outros. Veja como cada um funciona.`,
    name: "Algoritmos",
    collection: "Algoritmos de dithering",
    heading: "Algoritmos de dithering, no mesmo rosto",
    text: `Um busto de mármore passa pelos ${ALGORITHMS.length} algoritmos. O que muda é o lugar dos pontos: ele pode depender do erro que cada pixel passa adiante, de uma grade, de um ruído ou de uma retícula de impressão. Em ASCII, os pontos viram caracteres.`,
    open: "Testar com a sua imagem",

    filter: "Mostrar algoritmos",
    all: "Todos",
    showing: (count, family) => `Mostrando ${count} algoritmos: ${family}`,

    picks: "Por qual começar",
    uses: [
      {
        use: "Uma foto em uma só cor",
        text: [
          algorithm("floyd-steinberg"),
          " mantém os degradês e os detalhes finos. ",
          algorithm("atkinson"),
          " abre mão de um pouco dos dois em troca de contraste, e é a cara do primeiro Macintosh.",
        ],
      },
      {
        use: "Um GIF",
        text: [
          algorithm("bayer-4-4"),
          " ou ",
          algorithm("blue-noise"),
          ". Os pontos deles não saem do lugar de um quadro para o outro, enquanto a difusão de erro cintila.",
        ],
      },
      {
        use: "Um cartaz, uma camiseta ou uma risografia",
        text: [
          algorithm("halftone"),
          ", ",
          algorithm("line-screen"),
          " ou ",
          algorithm("cross-hatch"),
          ". Você define o tamanho e o ângulo da retícula e exporta em vetor, com uma camada por tinta.",
        ],
      },
      {
        use: "Pixel art",
        text: [
          algorithm("bayer-2-2"),
          " ou ",
          algorithm("bayer-4-4"),
          ", com uma paleta de poucas cores e um Tamanho de saída pequeno, para cada ponto aparecer.",
        ],
      },
      {
        use: "Muitas cores a partir de poucas",
        text: [
          algorithm("yliluoma"),
          " e ",
          algorithm("knoll"),
          " procuram misturas das cores da paleta que cheguem perto da cor de cada pixel e as distribuem numa grade.",
        ],
      },
      {
        use: "Uma gravação a laser",
        text: [
          algorithm("stucki"),
          " ou ",
          algorithm("atkinson"),
          ": pontos nítidos e bem separados, que o laser queima um a um.",
        ],
      },
      {
        use: "Texto",
        text: [
          algorithm("ascii"),
          " desenha com caracteres, e ",
          algorithm("edge-ascii"),
          " também traça o contorno das formas. Os dois podem ser copiados como texto ou salvos num arquivo .txt.",
        ],
      },
    ],

    demo: {
      title: "Difusão de erro, um pixel por vez",
      text: "Cada pixel vira preto ou branco, e o que isso mudou no brilho passa para os vizinhos que ainda faltam. Escolha outro jeito de dividir esse erro, e a textura muda.",
    },

    faq: [
      {
        question:
          "Qual é a diferença entre difusão de erro e dithering ordenado?",
        answer: [
          "A difusão de erro arredonda cada pixel para a cor mais próxima e passa a diferença para os pixels seguintes, e assim os pontos se juntam onde a imagem precisa deles. O dithering ordenado compara cada pixel com uma grade fixa de limiares, o que dá um padrão regular. A primeira parece orgânica e preserva mais detalhes; o segundo é gráfico e fica parado num GIF.",
        ],
      },
      {
        question: "Qual é o melhor algoritmo de dithering?",
        answer: [
          "Depende do que você vai fazer com a imagem. Para fotografias, ",
          algorithm("floyd-steinberg"),
          " costuma ser a primeira escolha, e ",
          algorithm("ostromoukhov"),
          " dá um grão mais uniforme, sem as fileirinhas de pontos que lembram minhocas. O mais seguro é testar: o editor mostra cada um na sua imagem conforme você percorre a lista.",
        ],
      },
      {
        question: "Retícula é um tipo de dithering?",
        answer: [
          "Sim. As duas técnicas desenham um tom com pontos de poucas cores. O dithering costuma mudar a quantidade de pontos, todos do tamanho de um pixel, enquanto a retícula os mantém numa grade e muda o tamanho de cada um. O PixelSynth faz as duas. Veja o ",
          { text: "efeito retícula", href: "/effects/halftone" },
          ".",
        ],
      },
    ],

    card: {
      title: "Algoritmos de dithering",
      text: `${ALGORITHMS.length} deles no mesmo rosto, da difusão de erro ao ASCII.`,
      alt: "Um busto de mármore em seis algoritmos de dithering",
    },
  },

  families: {
    "error-diffusion":
      "Cada pixel é arredondado para preto ou branco, e o erro de arredondamento passa para os vizinhos que ainda não foram processados. Um resultado orgânico e detalhado.",
    ordered:
      "Cada pixel é comparado com uma matriz de limiares que se repete pela imagem. Rápido, com uma textura regular e assumida.",
    noise:
      "Os limiares vêm de um ruído, e não de um padrão fixo: no lugar da estrutura, grão.",
    screen:
      "Uma grade de pontos ou linhas, girada como numa retícula de impressão, cresce com o tom. Dá para ajustar o tamanho e o ângulo da retícula e a forma do ponto.",
    ascii:
      "A imagem é dividida em células, e cada uma vira um caractere de uma fonte de pixels do próprio editor, escolhido pelo tom. Use um conjunto pronto, digite os seus caracteres ou faça um texto correr pela imagem.",
  },

  descriptions: {
    "floyd-steinberg":
      "Passa o erro de arredondamento para 4 pixels vizinhos. Um resultado suave e detalhado, com um ótimo equilíbrio entre qualidade e velocidade.",
    "jarvis-judice-and-ninke-jjn":
      "Distribui o erro por 12 vizinhos, para texturas mais suaves e naturais, em troca de velocidade.",
    stucki:
      "O alcance do Jarvis–Judice–Ninke, com pesos que são potências de dois. O resultado é mais nítido e preserva muito bem os detalhes.",
    burkes:
      "Uma variante mais rápida do Stucki, com qualidade parecida: o erro passa só para duas linhas.",
    sierra:
      "Equilibra qualidade e velocidade com uma difusão em três linhas. As texturas saem naturais e nítidas.",
    "two-row-sierra":
      "Uma versão reduzida do Sierra, em duas linhas. Mais rápida, com uma pequena perda de qualidade.",
    "sierra-lite":
      "A variante leve e rápida do Sierra, boa para prévias e para uso em tempo real.",
    atkinson:
      "Passa adiante só 3/4 do erro: as luzes viram branco puro, e as sombras, preto puro. É o visual nítido e pontilhado dos primeiros Macintosh.",
    "dot-diffusion":
      "Decide os pixels na ordem de uma matriz de classes de 8×8 e passa cada erro aos vizinhos que ainda faltam. Uma textura uniforme, em que uma mudança só mexe com o que está perto.",
    riemersma:
      "Percorre a imagem por uma curva de Hilbert e corrige cada pixel pelo erro dos últimos 16. Sem listras ao longo das linhas: um grão orgânico, com pequenos amontoados.",
    ostromoukhov:
      "Difusão de erro com pesos que mudam conforme o nível de cinza, calibrados para todo tom sair como ruído azul. O detalhe do Floyd–Steinberg sem as fileirinhas de pontos.",
    "bayer-2-2":
      "A menor matriz de Bayer. O padrão fica à vista, com cara de pixel.",
    "bayer-4-4":
      "A matriz de Bayer mais comum. Um equilíbrio entre suavidade e padrão visível.",
    "bayer-8-8":
      "Uma matriz de Bayer maior, que disfarça o padrão e deixa os degradês mais suaves.",
    "clustered-dot-halftone-ordered":
      "Agrupa os pixels para imitar a impressão offset. Bom para o visual de pontos de tinta.",
    "blue-noise":
      "Compara cada pixel com uma matriz de limiares de ruído azul que se repete pela imagem. Os pontos se espalham por igual, sem grade visível, num grão fino e natural.",
    knoll:
      "Para paletas: mistura 16 cores da paleta que, na média, dão o tom de cada pixel, e uma matriz de Bayer escolhe uma delas. Dithering ordenado que respeita as cores; em 1-bit, é o Bayer 4×4.",
    yliluoma:
      "Para paletas: acha as duas cores e a mistura que mais se aproximam de cada pixel, e uma matriz de Bayer 8×8 as distribui. Padrões limpos, com pouco ruído; em 1-bit, é o Bayer 8×8.",
    "random-dither":
      "Compara cada pixel com um limiar aleatório, para uma textura áspera e granulada.",
    "void-and-cluster":
      "Gera uma distribuição equilibrada de pontos e vazios. A textura sai suave e orgânica.",
    halftone:
      "Pontos redondos, em elipse, quadrados, em losango ou em cruz, numa grade inclinada, que crescem nas sombras como no papel de jornal. Você define o tamanho e o ângulo.",
    "line-screen":
      "Linhas paralelas que engrossam conforme o tom, como numa gravura ou numa cédula. Defina a entrelinha e o ângulo, deixe a luz levantar as linhas como num osciloscópio ou faça ondas com elas.",
    "cross-hatch":
      "Linhas paralelas que engrossam conforme o tom, cruzadas por outras nas sombras, como num desenho a caneta ou numa água-forte. Você define a entrelinha e o ângulo.",
    ascii:
      "Transforma a imagem em caracteres: cada célula recebe o que tem a quantidade de tinta do tom dela, de uma escala como .:-=+*#%@, de blocos, de dígitos, dos seus caracteres ou do seu texto.",
    "edge-ascii":
      "ASCII com o contorno desenhado: as células por onde passa um contorno recebem o caractere de linha que o acompanha (| / - \\), e as outras são sombreadas pelo tom.",
  },

  fullName: ({ slug }) => PANEL.algorithms[slug],
  heading: ({ slug }) => HEADINGS[slug],
  title: ({ slug }) => `${HEADINGS[slug]}: como funciona`,
  card: ({ slug }, texture) => ({
    title: HEADINGS[slug],
    text: `${texture}. Como funciona, e um editor para testar.`,
  }),
  cardAlt: "Um busto de mármore com o dithering deste algoritmo",

  chooseImage: "Escolher imagem",
  openThis: "Abrir o exemplo",
  note: "A sua imagem abre no editor com este algoritmo e não sai do seu dispositivo.",
  original: "O busto de mármore antes do dithering, sob duas luzes coloridas",

  method: "Como funciona",
  facts: {
    author: "Autoria",
    authors: "Autoria",
    year: "Publicação",
    family: "Família",
    complexity: "Complexidade",
    levels: { low: "Baixa", medium: "Média", high: "Alta" },
    animation: "Em animação",
    looks: {
      still: "Estável",
      mostly: "Estável quase sempre",
      locally: "Cintila só onde muda",
      flickers: "Cintila",
    },
  },

  use: {
    title: "Quando usar",
    bestFor: "Bom para",
    worksWith: "Combina com",
    watchOut: "Cuidado com",
    animation: "Num GIF",
  },

  neighbors: "Ao lado de outros três",
  works: (name) => `Feito com ${name}`,
  next: "Próximo algoritmo",
};

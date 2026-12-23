import { PANEL } from "@/i18n/pt-br/panel";
import type { AlgorithmId } from "@/lib/algorithms";
import { PIXEL_ART_LINK } from "@/lib/editor/pixel-art";
import type { FaqPart } from "@/lib/faq";
import type { PaletteSlug, PaletteWords } from "@/lib/palette-guides";
import { getPalettePreset } from "@/lib/palettes";

const algo = (slug: AlgorithmId): FaqPart => ({
  text: PANEL.algorithms[slug],
  href: `/algorithms/${slug}`,
});

const PIXEL_ART_LOOK: FaqPart = {
  text: "estilo Pixel art",
  href: PIXEL_ART_LINK,
};

const CUSTOM_PALETTE: FaqPart = {
  text: "paleta Personalizada",
  href: "/palettes#palette-custom",
};

/** Os códigos hex de uma paleta, numa frase: "#0F380F, #306230 e #9BBC0F". */
function hexList(id: string) {
  const colors = getPalettePreset(id)!.colors.map((c) => c.toUpperCase());
  return `${colors.slice(0, -1).join(", ")} e ${colors.at(-1)}`;
}

const RGBI_NAMES = [
  "Preto",
  "Azul",
  "Verde",
  "Ciano",
  "Vermelho",
  "Magenta",
  "Marrom",
  "Cinza-claro",
  "Cinza-escuro",
  "Azul-claro",
  "Verde-claro",
  "Ciano-claro",
  "Vermelho-claro",
  "Magenta-claro",
  "Amarelo",
  "Branco",
] as const;

/** A página separa o nome da nota entre parênteses. */
const SHADES = [
  "Mais escuro (tom 3)",
  "Escuro (tom 2)",
  "Claro (tom 1)",
  "Mais claro (tom 0)",
] as const;

/**
 * As páginas das paletas. As cores, os exemplos e as paletas vizinhas vêm do
 * guia em inglês (lib/palette-guides.ts), na mesma ordem.
 */
export const PALETTE_WORDS: Record<PaletteSlug, PaletteWords> = {
  "game-boy": {
    name: "Game Boy",
    description:
      "Os 4 verdes do Game Boy original com códigos hex e RGB, os cinzas do Game Boy Pocket e um editor grátis para dar essa cara a qualquer imagem.",
    intro: `O primeiro Game Boy desenhava tudo em quatro tons de verde. A tela dele não tem valores de cor oficiais: ${hexList("gameboy")} são uma aproximação muito usada, um clássico da pixel art. Aplique esses verdes a qualquer imagem ou fique com os cinzas do Game Boy Pocket.`,
    hardware: "Nintendo DMG-01, LCD de 160 × 144",
    palettes: [
      { heading: "Game Boy (1989)", names: SHADES },
      { heading: "Game Boy Pocket (1996)", names: SHADES },
    ],
    accuracy:
      "O Game Boy não tem paleta RGB: a tela mostra só quatro tons, do mais claro ao mais escuro, e o verde é a cor do próprio LCD. Estes valores, os da versão mais comum (“Original Gameboy”, no Lospec), se aproximam da tela original; há outros, como os da Wikipédia em inglês, com menos contraste, de #294139 a #7B8210. Os tons do Pocket seguem a lista de paletas de consoles da Wikipédia em inglês.",
    sections: [
      {
        heading: "De onde vêm os verdes do Game Boy",
        paragraphs: [
          [
            "A Nintendo lançou o Game Boy no Japão em 21 de abril de 1989 e na América do Norte em julho do mesmo ano. A equipe Nintendo Research & Development 1, com Gunpei Yokoi e Satoru Okada à frente, juntou um LCD STN reflexivo barato a quatro pilhas AA, e o tom esverdeado da tela ficou tão reconhecível quanto os jogos. Somado ao Game Boy Color, ele vendeu 118,69 milhões de unidades, segundo a Nintendo.",
          ],
          [
            "A tela não mostra cor nenhuma. Cada um dos 160 × 144 pixels tem só quatro tons possíveis, do mais claro ao mais escuro, e o verde vem do LCD. O Game Boy Pocket, de 1996, passou a usar uma tela FSTN, com um preto e branco de verdade, e por isso os tons dele são muito mais cinzentos, só com um toque de verde-oliva.",
          ],
        ],
      },
      {
        heading: "Como o Game Boy desenha quatro tons",
        paragraphs: [
          [
            "Os gráficos são montados com blocos (tiles) de 8 × 8, com 2 bits por pixel: cada pixel guarda um número de 0 a 3. Um registrador de paleta diz que tom cada número mostra. O fundo tem um (BGP), e os sprites têm dois (OBP0 e OBP1), em que o número 0 é transparente. Os jogos reescrevem esses registradores para clarear ou escurecer a tela aos poucos, ou para fazer um inimigo piscar quando é atingido.",
          ],
          [
            "Como a tela só mostra brilho, uma imagem deve ser convertida para as cores do Game Boy pelo brilho, e não pelo matiz: um céu azul não tem um verde “mais próximo”. No PixelSynth, esta paleta segue o brilho da imagem: os quatro verdes são postos em ordem, do escuro ao claro, e a luminância da imagem é distribuída por eles com dithering.",
          ],
        ],
      },
    ],
    steps: [
      [
        "Abra a imagem no editor e escolha o ",
        { text: "estilo Game Boy", href: "/editor?preset=game-boy" },
        ": os quatro verdes, ",
        algo("bayer-4-4"),
        " e mais ou menos o mesmo número de pixels da tela do console.",
      ],
      [
        "Para ajustar tudo manualmente, escolha Paleta em Cor, depois Game Boy, e digite 160 em Tamanho de saída, a largura da tela.",
      ],
      [
        "Numa foto com muitos detalhes, teste ",
        algo("floyd-steinberg"),
        " no lugar do padrão de Bayer.",
      ],
      [
        "Aumente um pouco o Contraste, para a imagem usar os quatro tons, e exporte o PNG em ×4 ou ×8: cada pixel vira um bloco nítido.",
      ],
    ],
    faq: [
      {
        question: "O Game Boy tinha uma paleta de cores oficial?",
        answer: [
          "Não. O LCD só mostra quatro tons, do mais claro ao mais escuro, e o esverdeado vem da própria tela. Toda versão em RGB, inclusive esta, é uma aproximação.",
        ],
      },
      {
        question: "Esta é a paleta do Game Boy Color?",
        answer: [
          "Não. O Game Boy Color (1998) escolhia as cores entre 32.768 e podia mostrar até 56 ao mesmo tempo. Estes quatro verdes são do Game Boy original.",
        ],
      },
    ],
  },

  "pico-8": {
    name: "PICO-8",
    description:
      "As 16 cores do PICO-8 com nomes, códigos hex e RGB, como o console de fantasia as usa e um editor grátis que as aplica a qualquer imagem.",
    intro:
      "O PICO-8 é um console de fantasia: uma máquina virtual de 8 bits, com uma tela de 128 × 128 e 16 cores fixas. A Lexaloffle Games o lançou em 2015, e hoje a paleta dele é usada muito além do console, em ilustrações e em outros motores de jogo.",
    hardware: "Lexaloffle PICO-8, 128 × 128",
    palettes: [
      {
        names: [
          "Preto",
          "Azul-escuro",
          "Roxo-escuro",
          "Verde-escuro",
          "Marrom",
          "Cinza-escuro",
          "Cinza-claro",
          "Branco",
          "Vermelho",
          "Laranja",
          "Amarelo",
          "Verde",
          "Azul",
          "Índigo",
          "Rosa",
          "Pêssego",
        ],
      },
    ],
    accuracy:
      "O PICO-8 é um programa, então estas são as cores exatas dele, na ordem em que ele as numera, de 0 a 15. Os nomes são os do manual do PICO-8, traduzidos.",
    sections: [
      {
        heading: "Uma paleta feita para jogos pequenos",
        paragraphs: [
          [
            "Joseph White, conhecido como zep, criou o PICO-8 em torno de limites propositais: tela de 128 × 128, 16 cores, som em quatro canais e cartuchos de 32 KB, salvos como imagens PNG com o código, os gráficos e a música dentro. Os limites são a graça: rendem jogos pequenos, que as pessoas terminam e publicam no fórum do PICO-8. Celeste começou ali, como Celeste Classic, feito em quatro dias para uma game jam.",
          ],
          [
            "zep criou a paleta para o próprio PICO-8. Ela tem sequências de tons frios e quentes, cores fortes para personagens e itens e tons de pele em rosa e pêssego: uma única paleta dá conta de uma floresta, de uma masmorra ou de um rosto. É por essa variedade que artistas também a usam em ilustrações e em outros motores de jogo.",
          ],
        ],
      },
      {
        heading: "Como o PICO-8 usa as cores",
        paragraphs: [
          [
            "As cores são numeradas de 0 a 15, na ordem em que aparecem acima. Os programas trocam umas por outras com pal(), para escurecer a tela aos poucos ou fazer um sprite piscar ou mudar de cor, e escolhem quais são transparentes com palt(). A tela mostra no máximo 16 cores ao mesmo tempo.",
          ],
          [
            "O PICO-8 também tem 16 cores escondidas, numeradas de 128 a 143, que um cartucho pode pôr na tela remapeando a paleta de exibição. Elas não estão no manual, mas zep permite que sejam usadas. A paleta do PixelSynth tem só as 16 padrão; se precisar das escondidas, monte uma ",
            CUSTOM_PALETTE,
            " com elas.",
          ],
        ],
      },
    ],
    steps: [
      [
        "Abra a imagem no editor e escolha o ",
        PIXEL_ART_LOOK,
        ". Ele reduz a imagem a mais ou menos o número de pixels de uma tela de 128 × 96 e a desenha nas cores do PICO-8, com ",
        algo("bayer-2-2"),
        ".",
      ],
      [
        "Para manter mais detalhes, escolha Paleta em Cor, depois PICO-8, e defina o Tamanho de saída que quiser. Cada área recebe a mais próxima das 16 cores.",
      ],
      [
        "Para o tamanho da tela do PICO-8, corte a imagem num quadrado com Cortar e girar e digite 128 em Tamanho de saída.",
      ],
      [
        "Exporte em ×4 ou ×8 para compartilhar. Em ×1, com 128 × 128, o PNG está pronto para o comando import do PICO-8, que o carrega na folha de sprites.",
      ],
    ],
    faq: [
      {
        question: "O PixelSynth tem a paleta secreta do PICO-8?",
        answer: [
          "Não, só as 16 cores padrão. Para usar as escondidas, monte uma ",
          CUSTOM_PALETTE,
          " com os códigos hex delas.",
        ],
      },
      {
        question: "Por que a minha imagem em PICO-8 parece ruidosa?",
        answer: [
          "Porque, com um Tamanho de saída grande, o dithering das 16 cores vira um ruído fino. Diminua o tamanho ou use o ",
          PIXEL_ART_LOOK,
          ", para cada pixel virar um bloco visível, e prefira um padrão ordenado, como o ",
          algo("bayer-2-2"),
          ".",
        ],
      },
    ],
  },

  nes: {
    name: "NES",
    description:
      "As 54 cores da paleta do NES com códigos hex, por que nenhuma versão é oficial, como o console mostrava 25 por vez e um editor grátis de dithering.",
    intro:
      "O Nintendo Entertainment System (NES), o Nintendinho, mostra 54 cores diferentes, mas nunca as definiu em RGB. O chip de vídeo dele gerava direto um sinal de TV, então toda paleta de NES é uma aproximação, inclusive esta. Uma tela tem no máximo 25 delas.",
    hardware: "PPU Ricoh 2C02",
    palettes: [{}],
    accuracy:
      "O NES não tem paleta RGB oficial. Estes valores seguem a aproximação NTSC da lista de paletas de consoles da Wikipédia em inglês; os emuladores trazem outras, medidas em aparelhos ou ajustadas a olho.",
    sections: [
      {
        heading: "Por que toda paleta de NES é uma aproximação",
        paragraphs: [
          [
            "A Nintendo lançou o Famicom no Japão em 1983 e o NES na América do Norte em 1985. O chip de vídeo dos dois, o Ricoh 2C02, não guarda cores em vermelho, verde e azul: cada uma das 64 posições da paleta é um matiz e um nível de brilho, que o chip transforma direto num sinal de vídeo composto. Várias posições se repetem, como as dos pretos, e sobram cerca de 54 cores distintas.",
          ],
          [
            "Como cada TV decodificava esse sinal do seu jeito, o mesmo jogo mudava de aparência de um aparelho para o outro, e não existe uma versão RGB “correta”. É por isso que os emuladores discordam e que as paletas de NES da internet têm azuis e verdes diferentes.",
          ],
        ],
      },
      {
        heading: "Quantas cores o NES mostrava ao mesmo tempo?",
        paragraphs: [
          [
            "A memória de paleta guarda 8 paletas de 4 posições: 4 para o fundo e 4 para os sprites. As do fundo têm em comum a cor de base, e a primeira posição de cada paleta de sprite é transparente. Uma tela tem, então, no máximo 25 cores: 13 no fundo e 12 nos sprites.",
          ],
          [
            "Cada área de 16 × 16 do fundo usa uma paleta, e cada sprite de 8 × 8 ou 8 × 16 também. Os artistas contornavam isso sobrepondo sprites e planejando as cenas em blocos de 16 pixels. O PixelSynth não aplica esses limites: usa as 54 cores em qualquer lugar da imagem, o que dá um visual de NES, e não uma tela que o console conseguiria desenhar.",
          ],
        ],
      },
    ],
    steps: [
      [
        "Abra a imagem no editor e escolha Paleta em Cor, depois NES. Cada área recebe a mais próxima das 54 cores.",
      ],
      ["Digite 256 em Tamanho de saída, a largura de uma tela do NES."],
      [
        "Use um dithering ordenado, como o ",
        algo("bayer-4-4"),
        ", para o padrão certinho da arte de 8 bits, o ",
        algo("yliluoma"),
        " para chegar mais perto das cores da imagem misturando as da paleta, ou o ",
        algo("floyd-steinberg"),
        " para manter os detalhes de uma foto.",
      ],
      ["Exporte em ×4, e cada pixel continua um bloco nítido."],
    ],
    faq: [
      {
        question: "Quantas cores tem a paleta do NES?",
        answer: [
          "São 64 posições, das quais cerca de 54 são distintas; as outras repetem preto, cinza ou branco. Uma tela mostra no máximo 25 delas.",
        ],
      },
      {
        question: "Posso fazer imagens que rodem num NES de verdade?",
        answer: [
          "Não diretamente. O PixelSynth usa as 54 cores em qualquer lugar da imagem, e o NES só aceita 4 em cada área de 16 × 16 do fundo e 25 por tela. O resultado é arte no estilo do NES, e não um fundo pronto para um jogo.",
        ],
      },
    ],
  },

  "commodore-64": {
    name: "Commodore 64",
    description:
      "As 16 cores do Commodore 64 com nomes e códigos hex na calibração Pepto, como os modos do VIC-II as limitavam e um editor grátis de dithering.",
    intro:
      "As 16 cores fixas do Commodore 64 vêm do chip de vídeo dele, o VIC-II. São apagadas, terrosas, em tons pastel, numa época em que as outras máquinas eram berrantes. Estes códigos hex são os da calibração Pepto, usada por muitos emuladores.",
    hardware: "MOS Technology VIC-II",
    palettes: [
      {
        names: [
          "Preto",
          "Branco",
          "Vermelho",
          "Ciano",
          "Roxo",
          "Verde",
          "Azul",
          "Amarelo",
          "Laranja",
          "Marrom",
          "Vermelho-claro",
          "Cinza-escuro",
          "Cinza",
          "Verde-claro",
          "Azul-claro",
          "Cinza-claro",
        ],
      },
    ],
    accuracy:
      "O VIC-II gerava as cores como um sinal de vídeo, então não há valores RGB oficiais. Estes são os da paleta Pepto, medida por Philip “Pepto” Timmermann e adotada por muitos emuladores; o Colodore, um modelo posterior do mesmo autor, a refina. As cores estão na ordem do próprio C64, de 0 a 15.",
    sections: [
      {
        heading: "De onde vêm as cores do C64",
        paragraphs: [
          [
            "A Commodore lançou o C64 em 1982, e ele virou um dos computadores mais vendidos de todos os tempos. O chip VIC-II, da MOS Technology, monta cada uma das 16 cores com um matiz e um nível de brilho e as manda para a TV como sinal de vídeo. O C64, como o NES, não tem uma paleta RGB própria.",
          ],
          [
            "É por isso que as paletas de C64 da internet são diferentes entre si. Philip “Pepto” Timmermann mediu a saída do chip e publicou os valores usados aqui, que muitos emuladores adotaram como padrão. A paleta tem poucas cores saturadas e muitas apagadas, de brilho parecido, e daí vem o ar suave e terroso da arte de C64.",
          ],
        ],
      },
      {
        heading: "Modos gráficos e limites de cor",
        paragraphs: [
          [
            "No modo bitmap de alta resolução (hi-res), a tela tem 320 × 200 pixels, e cada célula de 8 × 8 pode usar 2 das 16 cores. O modo multicolor corta a resolução horizontal pela metade, para 160 × 200, com pixels de largura dupla, e cada célula de 4 × 8 pode usar 4 cores, uma delas o fundo, comum à tela inteira. Oito sprites de hardware põem objetos em movimento por cima.",
          ],
          [
            "Dentro desses limites, os artistas do C64 recorriam ao dithering e a pares de cores de brilho parecido, para as misturas parecerem suaves. No PixelSynth, esta paleta segue as cores da imagem, sem os limites das células: o resultado tem a paleta do C64 sem os conflitos de cor dele.",
          ],
        ],
      },
    ],
    steps: [
      ["Abra a imagem no editor e escolha Paleta em Cor, depois Commodore 64."],
      [
        "Digite 320 em Tamanho de saída, a largura da tela de alta resolução do C64, ou 160 para pixels maiores.",
      ],
      [
        "Teste ",
        algo("bayer-4-4"),
        " ou ",
        algo("bayer-8-8"),
        " para os padrões ordenados da arte da demoscene, ou ",
        algo("floyd-steinberg"),
        " para fotos.",
      ],
      ["Exporte em ×2 ou ×4: os pixels são ampliados sem suavização."],
    ],
    faq: [
      {
        question: "Por que existem paletas de C64 diferentes?",
        answer: [
          "Porque o VIC-II mandava um sinal de vídeo, e não RGB: toda paleta é uma medição ou uma interpretação. A Pepto é a mais usada; o Colodore, do mesmo autor, é um modelo posterior, mais detalhado.",
        ],
      },
      {
        question: "Quantas cores o C64 mostrava ao mesmo tempo?",
        answer: [
          "As 16 podiam aparecer na mesma tela, mas não em qualquer lugar: 2 por célula de 8 × 8 no modo de alta resolução, ou 4 por célula de 4 × 8 no multicolor, uma delas comum à tela toda.",
        ],
      },
    ],
  },

  "zx-spectrum": {
    name: "ZX Spectrum",
    description:
      "As 15 cores do ZX Spectrum, normais e brilhantes, com códigos hex, como surge o conflito de atributos e um editor grátis para usá-las em imagens.",
    intro:
      "O Sinclair ZX Spectrum tem oito cores, cada uma numa versão normal e numa brilhante. O preto brilhante continua preto, e sobram 15. Um bloco de 8 × 8 da tela só podia ter duas delas, e o conflito de atributos (attribute clash) que isso causava é a marca da máquina.",
    hardware: "Sinclair ZX Spectrum, chip ULA (Uncommitted Logic Array)",
    palettes: [
      {
        names: [
          "Preto",
          "Azul",
          "Vermelho",
          "Magenta",
          "Verde",
          "Ciano",
          "Amarelo",
          "Branco",
          "Azul brilhante",
          "Vermelho brilhante",
          "Magenta brilhante",
          "Verde brilhante",
          "Ciano brilhante",
          "Amarelo brilhante",
          "Branco brilhante",
        ],
      },
    ],
    accuracy:
      "O Spectrum manda as cores como níveis de tensão, que os emuladores mostram com intensidades um pouco diferentes. Aqui, as cores normais ficam em cerca de 85% (#D7), e as brilhantes, na intensidade máxima (#FF).",
    sections: [
      {
        heading: "Oito cores, dois brilhos",
        paragraphs: [
          [
            "A Sinclair Research lançou o ZX Spectrum em 1982, e ele virou um dos computadores domésticos mais vendidos da Grã-Bretanha. Para a máquina sair barata, a tela é um bitmap de 256 × 192 com um bit por pixel, e a cor fica guardada à parte: um byte de atributos para cada célula de 8 × 8. São 32 × 24 células.",
          ],
          [
            "Cada cor é uma mistura de vermelho, verde e azul, cada um aceso ou apagado, o que dá preto, azul, vermelho, magenta, verde, ciano, amarelo e branco. O bit de brilho leva os canais acesos à intensidade máxima. No preto nenhum está aceso, e por isso são 15 cores distintas em vez de 16.",
          ],
        ],
      },
      {
        heading: "O conflito de atributos",
        paragraphs: [
          [
            "Cada byte de atributos define uma cor de tinta e uma de papel entre as 8, um bit de brilho para as duas e um bit que as faz trocar de lugar num ritmo constante (flash). Assim, um bloco de 8 × 8 só tem duas cores, e as duas são normais ou as duas são brilhantes.",
          ],
          [
            "Quando um personagem de uma cor passava por um fundo de outra, o bloco inteiro mudava de cor: é o conflito de atributos, que deu aos jogos do Spectrum a cara deles. Muitos o evitavam com uma área de jogo de uma cor só. O PixelSynth não aplica a regra das duas cores por bloco. Para um visual de Spectrum sem conflitos, fique em 1-bit e escolha duas cores dele, uma para os pontos e outra para o fundo.",
          ],
        ],
      },
    ],
    steps: [
      ["Abra a imagem no editor e escolha Paleta em Cor, depois ZX Spectrum."],
      ["Digite 256 em Tamanho de saída, a largura da tela do Spectrum."],
      [
        "Use ",
        algo("bayer-2-2"),
        " ou ",
        algo("bayer-4-4"),
        " para os preenchimentos em xadrez da arte do Spectrum, ou ",
        algo("floyd-steinberg"),
        " para fotos.",
      ],
      ["Exporte em ×2 ou ×4: os pixels continuam quadrados e nítidos."],
    ],
    faq: [
      {
        question:
          "Por que os códigos hex do ZX Spectrum mudam de uma fonte para outra?",
        answer: [
          "Porque cada emulador escolhe um nível para as cores normais, de cerca de #B2 a #D7 (o Fuse usa #C0); todos se aproximam das mesmas tensões. Esta paleta usa #D7, com as cores brilhantes em #FF.",
        ],
      },
      {
        question: "Por que o ZX Spectrum tem 15 cores, e não 16?",
        answer: [
          "Porque o bit de brilho só clareia os canais que estão acesos. No preto não há nenhum, e o preto brilhante é o mesmo preto.",
        ],
      },
    ],
  },

  cga: {
    name: "CGA",
    description:
      "As duas paletas clássicas da CGA da IBM, ciano/magenta e verde/vermelho, com códigos hex, como era o modo de 4 cores e um editor grátis de dithering.",
    intro:
      "A Color Graphics Adapter (CGA), da IBM, deu cores aos primeiros PCs em 1981. O modo gráfico principal dela mostra quatro por vez, e dois conjuntos definiram a cara dos primeiros jogos de DOS: ciano, magenta e branco, ou verde, vermelho e amarelo, ambos sobre preto.",
    hardware: "IBM Color Graphics Adapter",
    palettes: [
      {
        heading: "Paleta 1, alta intensidade",
        names: ["Preto (fundo)", "Ciano-claro", "Magenta-claro", "Branco"],
      },
      {
        heading: "Paleta 0, alta intensidade",
        names: ["Preto (fundo)", "Verde-claro", "Vermelho-claro", "Amarelo"],
      },
    ],
    accuracy:
      "Os valores são os níveis RGBI padrão (#00, #55, #AA, #FF), com o fundo em preto, como fazia a maioria dos programas, na ordem da paleta, de 0 a 3.",
    sections: [
      {
        heading: "Quatro cores em 320 × 200",
        paragraphs: [
          [
            "A CGA foi a primeira placa de vídeo em cores da IBM, lançada em 1981 com o IBM PC. O modo texto dela mostra 16 cores, formadas por sinais de vermelho, verde e azul e um bit de intensidade (RGBI). Nos gráficos, a memória era o limite: em 320 × 200, cada pixel tinha 2 bits, o que dá 4 cores; em 640 × 200, eram só 2 cores.",
          ],
          [
            "Em 320 × 200, um programa escolhia uma entre duas paletas fixas, cada uma em baixa ou alta intensidade: a paleta 0, com verde, vermelho e amarelo (marrom em baixa intensidade), e a paleta 1, com ciano, magenta e branco (cinza-claro em baixa). A quarta cor, a do fundo, podia ser qualquer uma das 16. O PixelSynth traz as duas em alta intensidade sobre preto, as combinações mais conhecidas.",
          ],
        ],
      },
      {
        heading: "Marrom, modo 5 e truques de vídeo composto",
        paragraphs: [
          [
            "No monitor 5153 da IBM, a cor 6 deveria ser um amarelo-escuro, mas um circuito reduz o verde dela e a transforma em marrom: é por isso que a paleta RGBI tem #AA5500. Uma terceira paleta, não documentada, de ciano, vermelho e branco, aparece no modo 5 em monitores RGBI, e alguns programas a usaram.",
          ],
          [
            "Em monitores de vídeo composto e em TVs, os programadores exploravam os artefatos de cor do NTSC: padrões de pixels bem escolhidos produziam cores que a placa não mostraria de outro jeito. As paletas CGA do PixelSynth são as cores RGBI, e não essas. Para as 16 completas, veja a ",
            { text: "paleta EGA", href: "/palettes/ega" },
            ", que por padrão tem o mesmo conjunto RGBI.",
          ],
        ],
      },
    ],
    steps: [
      [
        "Abra a imagem no editor e escolha Paleta em Cor, depois CGA ciano/magenta ou CGA verde/vermelho.",
      ],
      [
        "Digite 320 em Tamanho de saída, a largura do modo de quatro cores da CGA.",
      ],
      [
        "Use ",
        algo("bayer-2-2"),
        " ou ",
        algo("bayer-4-4"),
        ": com quatro cores, são os padrões ordenados que criam os tons intermediários.",
      ],
      [
        "Exporte em ×2 ou ×4. Num monitor 4:3, os pixels da CGA eram um pouco mais altos que largos; o PixelSynth os mantém quadrados.",
      ],
    ],
    faq: [
      {
        question: "Por que os jogos antigos de DOS são em ciano e magenta?",
        answer: [
          "Porque o modo de 320 × 200 da CGA só permitia 4 cores, de duas paletas fixas. A paleta 1 em alta intensidade, com preto, ciano, magenta e branco, é a mais conhecida delas.",
        ],
      },
      {
        question: "Qual é a diferença entre CGA e EGA?",
        answer: [
          "A CGA (1981) mostrava 4 cores no modo gráfico principal. A ",
          { text: "EGA", href: "/palettes/ega" },
          " (1984) mostrava 16 ao mesmo tempo, escolhidas entre 64, em até 640 × 350 pixels.",
        ],
      },
    ],
  },

  ega: {
    name: "EGA",
    description:
      "As 16 cores padrão da EGA com nomes e códigos hex, como a placa da IBM as escolhia entre 64 e um editor grátis para usá-las em qualquer imagem.",
    intro:
      "A Enhanced Graphics Adapter (EGA), da IBM, levou os gráficos de 16 cores ao PC em 1984. As 16 cores padrão dela, as mesmas da tela de texto do DOS, são as de muitos jogos de PC dos anos 1980.",
    hardware: "IBM Enhanced Graphics Adapter",
    palettes: [{ names: RGBI_NAMES }],
    accuracy:
      "Os valores são exatos: a EGA tem 4 níveis por canal, #00, #55, #AA e #FF, e estas são as 16 posições padrão dela, em ordem, de 0 a 15.",
    sections: [
      {
        heading: "16 cores entre 64",
        paragraphs: [
          [
            "A IBM lançou a EGA em outubro de 1984, entre a CGA e a VGA, de 1987. Ela mostra 16 cores ao mesmo tempo, em até 640 × 350 pixels com a expansão de memória, escolhidas entre 64: vermelho, verde e azul têm 2 bits cada um, ou seja, 4 níveis.",
          ],
          [
            "Por padrão, as 16 posições têm as cores RGBI da CGA, inclusive o marrom (#AA5500) dos monitores dela, e os programas feitos para a CGA ficam com a mesma aparência. Nos modos de 350 linhas, um programa podia pôr nas posições qualquer uma das 64 cores. Já nos de 200 linhas, os que a maioria dos jogos usava, a EGA trata o monitor como um CGA, e só as 16 cores padrão estão disponíveis.",
          ],
        ],
      },
      {
        heading: "A cara dos jogos em EGA",
        paragraphs: [
          [
            "Os primeiros jogos com suporte à EGA foram títulos como The Ancient Art of War (1984) e King’s Quest III (1986), e no começo dos anos 1990 a maioria dos programas de PC rodava em EGA, muitas vezes em 320 × 200, por compatibilidade. Commander Keen é um dos jogos de EGA mais conhecidos.",
          ],
          [
            "Com um conjunto fixo de cores vivas e saturadas, os artistas usavam padrões de dithering para simular os tons intermediários: a pele dos personagens, o céu e as sombras costumam ser xadrezes de duas cores. O dithering ordenado chega bem perto desse visual.",
          ],
        ],
      },
    ],
    steps: [
      ["Abra a imagem no editor e escolha Paleta em Cor, depois EGA."],
      [
        "Digite 320 em Tamanho de saída, a largura em que rodavam muitos jogos de EGA.",
      ],
      [
        "Use ",
        algo("bayer-4-4"),
        " ou ",
        algo("bayer-2-2"),
        " para os xadrezes da época da EGA, ou ",
        algo("floyd-steinberg"),
        " para fotos.",
      ],
      ["Exporte em ×2 ou ×4 para manter cada pixel nítido."],
    ],
    faq: [
      {
        question: "Quantas cores a EGA tem?",
        answer: [
          "16 ao mesmo tempo, entre 64 possíveis. As 16 padrão são as cores de texto da CGA e, nos modos de 200 linhas, as únicas disponíveis.",
        ],
      },
      {
        question: "Qual é a diferença entre EGA e VGA?",
        answer: [
          "A VGA (1987) trouxe um modo de 320 × 200 com 256 cores na tela, escolhidas entre 262.144. As 16 cores da EGA também são as cores de texto padrão da VGA.",
        ],
      },
    ],
  },

  "apple-ii": {
    name: "Apple II",
    description:
      "As 6 cores do modo hi-res do Apple II com códigos hex, como o sinal NTSC as criava e um editor grátis para usá-las em qualquer imagem no navegador.",
    intro:
      "O modo de alta resolução (hi-res) do Apple II tem seis cores: preto, branco, verde, roxo, laranja e azul. Elas vêm de uma peculiaridade do sinal de TV em cores, que Steve Wozniak transformou em recurso.",
    hardware: "Apple II hi-res, 280 × 192",
    palettes: [
      {
        names: ["Preto", "Verde", "Roxo", "Laranja", "Azul", "Branco"],
      },
    ],
    accuracy:
      "As cores são artefatos do sinal NTSC, e não valores guardados. Estes códigos hex são os da Wikipédia em inglês, que converteu para sRGB os valores de sinal das cores hi-res.",
    sections: [
      {
        heading: "Cor a partir de um sinal de TV",
        paragraphs: [
          [
            "A Apple lançou o Apple II em 1977, com gráficos em cores projetados por Steve Wozniak com pouquíssimos chips. O modo hi-res não guarda cores: guarda pontos acesos e apagados, em 280 × 192. Numa TV em cores, o momento em que cada ponto chega, em relação ao sinal de cor, faz a TV enxergar nele uma cor. Dois pontos acesos lado a lado aparecem como branco.",
          ],
          [
            "Cada byte da memória de tela guarda 7 pixels e um bit que desloca todos eles em meio pixel. Com esse bit desligado, os pontos aparecem em verde ou roxo, conforme a coluna; com ele ligado, em laranja ou azul. São 8 combinações e 6 cores, já que o preto e o branco aparecem duas vezes.",
          ],
        ],
      },
      {
        heading: "Limites de cor e franjas",
        paragraphs: [
          [
            "Como a cor de um ponto depende da coluna, a resolução de cor é de apenas 140 pixels na largura. E o bit de deslocamento vale para um byte inteiro, de 7 pixels, em que verde e roxo não podem conviver com laranja e azul: uma linha azul desenhada sobre uma verde deixa partes da verde em laranja. As bordas ganham franjas coloridas, que fazem parte do visual do Apple II.",
          ],
          [
            "O PixelSynth distribui as seis cores livremente e não simula a regra do byte nem as franjas: o resultado tem a paleta do Apple II, com bordas mais limpas que as da máquina de verdade.",
          ],
        ],
      },
    ],
    steps: [
      [
        "Abra a imagem no editor e escolha Paleta em Cor, depois Apple II hi-res.",
      ],
      [
        "Digite 280 em Tamanho de saída, ou 140 para a resolução de cor real do Apple II.",
      ],
      [
        "Com seis cores, o ",
        algo("floyd-steinberg"),
        " preserva mais detalhes; o ",
        algo("bayer-2-2"),
        " dá os preenchimentos listrados da arte do Apple II.",
      ],
      ["Exporte em ×2 ou ×4 para manter cada pixel nítido."],
    ],
    faq: [
      {
        question: "Por que o Apple II só tem seis cores em hi-res?",
        answer: [
          "Porque as cores vêm do lugar em que os pontos caem em relação ao sinal de cor da TV. Um bit por byte escolhe entre dois pares, verde e roxo ou laranja e azul, e com o preto e o branco são seis.",
        ],
      },
      {
        question: "O Apple II não tinha 16 cores?",
        answer: [
          "Tinha, no modo de baixa resolução: 40 × 48 blocos em 16 cores. Modelos posteriores ganharam um modo hi-res duplo (double hi-res), também com 16 cores. Esta paleta é a do modo hi-res.",
        ],
      },
    ],
  },

  msx: {
    name: "MSX",
    description:
      "As 15 cores do MSX, do chip de vídeo TMS9918, com nomes e códigos hex, a regra de 2 cores por fileira e um editor grátis para usá-las em imagens.",
    intro:
      "Os computadores MSX desenhavam tudo com um chip de vídeo, o TMS9918, da Texas Instruments, e as 15 cores fixas dele. Uma fileira de oito pixels só podia ter duas, e por isso a arte de MSX se apoia no dithering e em pares bem escolhidos.",
    hardware: "Texas Instruments TMS9918, 256 × 192",
    palettes: [
      {
        names: [
          "Preto",
          "Verde médio",
          "Verde-claro",
          "Azul-escuro",
          "Azul-claro",
          "Vermelho-escuro",
          "Ciano",
          "Vermelho médio",
          "Vermelho-claro",
          "Amarelo-escuro",
          "Amarelo-claro",
          "Verde-escuro",
          "Magenta",
          "Cinza",
          "Branco",
        ],
      },
    ],
    accuracy:
      "O TMS9918 manda sinais de cor analógicos, e não valores RGB. Estes são os níveis da ficha técnica dele convertidos para sRGB, como aparecem na Wikipédia em inglês; emuladores e placas de captura mostram pequenas diferenças, sobretudo nos verdes. A cor 0 é transparente, então são 15 cores, na ordem do chip, de 1 a 15.",
    sections: [
      {
        heading: "Um padrão, muitos fabricantes",
        paragraphs: [
          [
            "A Microsoft e a ASCII Corporation, de Kazuhiko Nishi, anunciaram o MSX em 1983 como um padrão comum para computadores domésticos: qualquer MSX, fosse da Sony, da Philips ou, no Brasil, da Gradiente (o Expert) e da Sharp (o Hotbit), rodava os mesmos programas. Ele fez mais sucesso no Japão, na Coreia do Sul, no Brasil e na Argentina e, na Europa, nos Países Baixos e na Espanha.",
          ],
          [
            "A primeira geração usava o TMS9918, o mesmo chip de vídeo do TI-99/4A, do ColecoVision e do SG-1000 da Sega, e todos eles têm esta paleta. O MSX2 (1985) passou para o Yamaha V9938, que escolhe as cores entre 512.",
          ],
        ],
      },
      {
        heading: "Duas cores por fileira de oito pixels",
        paragraphs: [
          [
            "No modo bitmap de 256 × 192, o TMS9918 guarda uma cor de frente e uma de fundo para cada fileira de 8 pixels. A divisão é mais fina que a do ZX Spectrum, de células de 8 × 8, e o conflito de cores é menor, mas detalhes vizinhos na mesma fileira ainda não podem ter três cores. Até 32 sprites põem mais cor por cima, no máximo 4 por linha da tela.",
          ],
          [
            "Os artistas do MSX contornavam o limite com padrões de dithering e pares de cores bem escolhidos, e os verdes, azuis e vermelhos suaves da paleta dão aos jogos a cara deles. No PixelSynth, esta paleta segue as cores da imagem, sem a regra da fileira: o resultado tem mais liberdade de cor do que o aparelho permitia.",
          ],
        ],
      },
    ],
    steps: [
      ["Abra a imagem no editor e escolha Paleta em Cor, depois MSX."],
      ["Digite 256 em Tamanho de saída, a largura da tela do TMS9918."],
      [
        "Use ",
        algo("bayer-4-4"),
        " para padrões regulares, como os da época, ou ",
        algo("floyd-steinberg"),
        " para fotos.",
      ],
      ["Exporte o PNG em ×2 ou ×4 para manter os pixels nítidos."],
    ],
    faq: [
      {
        question: "Quantas cores o MSX tem?",
        answer: [
          "A primeira geração mostra 15 cores fixas, mais a transparente. Do MSX2 em diante, a maioria dos modos escolhe até 16 cores por vez entre 512, e alguns mostram 256 ou mais: esta paleta é a do MSX1.",
        ],
      },
      {
        question: "Esta paleta serve para o ColecoVision ou o TI-99/4A?",
        answer: [
          "Sim. Eles usam a mesma família de chips de vídeo, a do TMS9918, e as cores são as mesmas, com pequenas diferenças conforme a TV ou o emulador.",
        ],
      },
    ],
  },

  riso: {
    name: "Riso",
    description:
      "Os códigos hex do rosa fluorescente e do azul da Riso, com preto e papel, como funciona a risografia e um editor grátis para dar esse visual a uma imagem.",
    intro:
      "A risografia é conhecida pela tinta viva e um pouco granulada sobre papel não revestido. Esta paleta junta duas cores de tinta da própria Riso, Fluorescent Pink (#FF48B0) e Blue (#0078BF), ao preto, sobre um branco quente de papel. O editor também salva um arquivo por tinta, para uma impressão de verdade.",
    hardware: "Duplicador digital da Riso",
    palettes: [
      {
        names: ["Papel", "Rosa fluorescente", "Azul", "Preto"],
      },
    ],
    accuracy:
      "O rosa e o azul são os valores de tela mais usados para as tintas Fluorescent Pink e Blue da Riso, como aparecem no stencil.wiki, uma referência mantida por quem imprime em risografia. A tinta de verdade muda de um papel para outro, e o rosa fluorescente é mais vivo do que qualquer tela mostra. O preto é puro, e o papel é um quase branco escolhido para esta paleta.",
    sections: [
      {
        heading: "Como a risografia imprime",
        paragraphs: [
          [
            "A Risograph é um duplicador digital fabricado pela Riso Kagaku Corporation, de Tóquio. A máquina escaneia ou recebe uma imagem e a grava, em furos minúsculos feitos por uma cabeça térmica, numa folha fina, o máster. Depois enrola o máster num cilindro de tinta e faz a tinta passar pelos furos para o papel, página após página, de um jeito rápido e barato.",
          ],
          [
            "Cada cilindro leva uma tinta, então uma impressão em duas cores passa duas vezes pela máquina, ou uma vez só por um modelo de dois cilindros. As tintas são semitransparentes, e o rosa impresso sobre o azul dá roxo. As camadas nunca se alinham com perfeição, e esse pequeno erro de registro faz parte do visual que zines, cartazes e livros de arte adotaram.",
          ],
        ],
      },
      {
        heading: "Desta paleta para o papel",
        paragraphs: [
          [
            "Num ponto do máster há um furo ou não há, então a risografia não imprime cinza: todo tom é um padrão de pontos, de uma retícula ou de um grão. Uma imagem com dithering já é um padrão desses, e por isso ela sai no papel muito parecida com o que se vê na tela.",
          ],
          [
            "Aqui o dithering distribui a imagem pelas quatro cores de uma vez, por brilho, e cada pixel é de uma tinta só ou do papel. Exporte como Chapas, e cada tinta sai num arquivo próprio, em preto, pronto para gravar o máster. Os arquivos saem em registro, porque a máquina já desloca as tintas por conta própria; o controle Fora de registro mostra como isso vai ficar.",
          ],
        ],
      },
    ],
    steps: [
      [
        "Abra a imagem no editor e escolha Paleta em Cor, depois Riso rosa e azul. Ela segue o brilho da imagem: rosa nas áreas claras, azul nas escuras.",
      ],
      [
        "Escolha ",
        algo("halftone"),
        " para uma grade de pontos de impressão ou ",
        algo("blue-noise"),
        " para um grão uniforme, e mexa no Contraste e no Gama até cada tinta cair onde você quer.",
      ],
      [
        "Coloque Fora de registro em um ou dois pixels, para o deslocamento de uma impressão de verdade.",
      ],
      [
        "Exporte um PNG para a tela, ou Chapas para a máquina: um arquivo por tinta, em preto.",
      ],
    ],
    faq: [
      {
        question: "Dá para imprimir o resultado em risografia?",
        answer: [
          "Sim. Exporte como Chapas: o ZIP traz um PNG ou um SVG de cada tinta, todos do mesmo tamanho e em registro, em preto onde vai a tinta. Mande um por vez para a máquina. A página do ",
          { text: "efeito risografia", href: "/effects/risograph" },
          " fala mais das tintas e dos arquivos.",
        ],
      },
      {
        question: "Por que o rosa fluorescente parece mais apagado na tela?",
        answer: [
          "Porque a tinta fluorescente transforma luz ultravioleta em rosa visível e brilha mais do que qualquer cor de tela. #FF48B0 é praticamente o mais perto que uma tela chega.",
        ],
      },
    ],
  },

  cyanotype: {
    name: "Cianótipo",
    description:
      "Os códigos hex do cianótipo, do azul da Prússia profundo ao papel, a história da cianotipia (1842) e um editor grátis para dar esse visual a uma imagem.",
    intro:
      "Um cianótipo é uma fotografia impressa em azul da Prússia pela luz do sol. É dele que vem a palavra inglesa blueprint, a cópia azul dos desenhos de engenharia. Esta paleta tem quatro dos seus tons, do azul mais profundo ao branco do papel.",
    hardware: "Sais de ferro e luz do sol",
    palettes: [
      {
        names: [
          "Azul da Prússia profundo",
          "Azul da Prússia",
          "Azul desbotado",
          "Papel",
        ],
      },
    ],
    accuracy:
      "Não existe uma cor padrão de cianótipo: o azul depende do papel, da exposição e da lavagem. Estes quatro tons, escolhidos para esta paleta, vão das áreas totalmente expostas ao papel em branco, como numa cópia típica.",
    sections: [
      {
        heading: "As cópias azuis de Herschel",
        paragraphs: [
          [
            "O astrônomo Sir John Herschel descobriu o processo, a cianotipia, em 1842. O papel recebe uma camada de citrato férrico amoniacal e ferricianeto de potássio, seca no escuro e é exposto ao sol sob um negativo ou um objeto. Onde a luz bate, os sais de ferro viram azul da Prússia, que é insolúvel; a lavagem com água leva o resto e deixa o papel branco.",
          ],
          [
            "Em 1843, a botânica Anna Atkins usou o processo em Photographs of British Algae: Cyanotype Impressions, com as algas postas direto sobre o papel; é considerado o primeiro livro ilustrado com fotografias. Mais tarde no mesmo século, engenheiros e arquitetos passaram a copiar desenhos do mesmo jeito, com linhas brancas sobre azul, e nasceu o blueprint.",
          ],
        ],
      },
      {
        heading: "O visual do cianótipo com dithering",
        paragraphs: [
          [
            "Um cianótipo de verdade tem tons contínuos, mas, como é feito de um azul só, combina bem com uma paleta curta, do escuro ao claro: quatro tons de um mesmo matiz parecem uma única tinta sobre o papel, e o dithering preenche a passagem entre eles.",
          ],
          [
            "No PixelSynth, esta paleta segue o brilho da imagem: as partes mais escuras ficam com o azul mais profundo, e as luzes ficam na cor do papel, sejam quais forem as cores originais. O ",
            algo("atkinson"),
            " deixa as luzes limpas e arejadas, como as de uma cópia feita ao sol.",
          ],
        ],
      },
    ],
    steps: [
      [
        "Abra a imagem no editor e escolha Paleta em Cor, depois Cianótipo. Ela segue o brilho da imagem.",
      ],
      [
        "Escolha ",
        algo("atkinson"),
        " para luzes claras e abertas ou ",
        algo("floyd-steinberg"),
        " para manter mais detalhes.",
      ],
      [
        "Diminua o Gama, em Filtros, para levar mais da imagem ao azul profundo, e exporte o PNG em ×2 ou mais.",
      ],
    ],
    faq: [
      {
        question: "Posso usar o resultado para fazer um cianótipo de verdade?",
        answer: [
          "Como referência, sim. Para fazer um, você precisa de um negativo: inverta uma versão da imagem em tons de cinza ou em 1-bit, imprima em transparência e exponha o papel sensibilizado através dela.",
        ],
      },
      {
        question: "Por que se diz blueprint em inglês?",
        answer: [
          "Porque, do fim do século 19 em diante, engenheiros copiavam desenhos técnicos por cianotipia, com linhas brancas sobre fundo azul, e blueprint é “impressão azul”. O nome ficou mesmo depois que outros métodos de cópia tomaram o lugar dele.",
        ],
      },
    ],
  },

  newsprint: {
    name: "Jornal",
    description:
      "Os códigos hex da tinta e do papel amarelado de jornal, como as fotos são impressas em retícula e um editor grátis para dar esse visual a uma imagem.",
    intro:
      "Os jornais imprimem fotos em pontos de tinta sobre um papel barato, levemente amarelo. Esta paleta tem um preto suave de tinta e o creme do papel-jornal envelhecido, e com ela uma foto parece impressa.",
    hardware: "Retícula em papel-jornal",
    palettes: [{ names: ["Tinta", "Papel-jornal"] }],
    accuracy:
      "Os dois valores foram escolhidos para esta paleta: um preto quente, porque a tinta em papel absorvente nunca chega ao preto puro, e um creme como o do papel-jornal com alguns anos. O papel-jornal novo é mais cinza e mais branco.",
    sections: [
      {
        heading: "Fotos feitas de pontos",
        paragraphs: [
          [
            "Uma impressora de jornal põe tinta ou não põe, e por isso não imprime cinza. A retícula resolve o problema quebrando a foto em pontos que crescem nas sombras e encolhem nas luzes. Em 4 de março de 1880, o The Daily Graphic, de Nova York, publicou “A Scene in Shantytown”, uma das primeiras fotografias em retícula num jornal, e em poucas décadas a retícula tomou o lugar das gravuras.",
          ],
          [
            "O papel-jornal absorve a tinta e faz os pontos se espalharem, então os jornais usam retículas grossas, em geral perto de 85 linhas por polegada, enquanto as revistas, em papel couché, usam 150 ou mais. Esses pontos visíveis são a cara do jornal.",
          ],
        ],
      },
      {
        heading: "Por que o papel fica amarelo",
        paragraphs: [
          [
            "O papel-jornal é feito de pasta mecânica de madeira, que conserva a maior parte da lignina. A luz e o ar oxidam a lignina, e em poucos anos o papel fica amarelo e depois marrom: é por isso que recortes antigos têm um tom quente. Esta paleta usa esse tom envelhecido em vez do branco puro.",
          ],
          [
            "No PixelSynth, esta paleta segue o brilho da imagem: tudo o que for mais escuro que o limiar vira tinta. Combine com ",
            algo("halftone"),
            " para os pontos redondos de jornal ou com ",
            algo("line-screen"),
            " para um visual de gravura.",
          ],
        ],
      },
    ],
    steps: [
      [
        "Abra a imagem no editor e escolha o ",
        { text: "estilo Jornal", href: "/editor?preset=newsprint" },
        ": pontos redondos de retícula, em tinta preta sobre papel. Para o papel envelhecido desta página, escolha Paleta em Cor, depois Jornal.",
      ],
      [
        "Aumente o Tamanho da retícula até os pontos aparecerem de longe, e mude o Ângulo da retícula se as fileiras de pontos brigarem com a imagem.",
      ],
      [
        "Dê um pouco de Contraste, já que as fotos de jornal perdem os meios-tons.",
      ],
      [
        "Exporte um PNG, ou um SVG em 1-bit para imprimir os pontos em qualquer tamanho.",
      ],
    ],
    faq: [
      {
        question: "Que lineatura tinham as retículas de jornal?",
        answer: [
          "Em geral, de 65 a 100 linhas por polegada, com 85 como valor típico. Retículas mais grossas funcionam melhor em papel absorvente, em que todo ponto se espalha.",
        ],
      },
      {
        question: "Posso usar preto e branco puros?",
        answer: [
          "Sim: o modo 1-bit do editor usa preto e branco, ou duas cores à sua escolha. Esta paleta é a mesma ideia em tons de tinta e papel.",
        ],
      },
    ],
  },

  sepia: {
    name: "Sépia",
    description:
      "Os códigos hex de quatro tons de sépia, do marrom profundo ao papel, de onde vem a viragem e um editor grátis para dar um ar antigo a qualquer foto.",
    intro:
      "Sépia é o marrom quente das fotos antigas. Esta paleta tem quatro tons dele, do marrom profundo ao papel envelhecido.",
    hardware: "Viragem a sulfeto",
    palettes: [
      {
        names: [
          "Marrom profundo",
          "Terra de sombra",
          "Castanho-claro",
          "Papel",
        ],
      },
    ],
    accuracy:
      "Não existe um sépia padrão: o tom de cada cópia muda com o papel, a química e a idade. Estes quatro, escolhidos para esta paleta, cobrem o que se vê numa cópia típica, das sombras mais escuras à base do papel.",
    sections: [
      {
        heading: "Um pigmento, depois um processo de laboratório",
        paragraphs: [
          [
            "Sépia foi primeiro uma tinta e um pigmento, o marrom feito com a bolsa de tinta da siba, um molusco do gênero Sepia. Na fotografia, o nome passou para a viragem: a cópia em preto e branco passa por um banho de sulfeto, e a prata metálica dela vira sulfeto de prata, que é marrom.",
          ],
          [
            "A viragem foi comum do fim do século 19 ao começo do 20, e não só pela cor: o sulfeto de prata resiste ao ar e à poluição muito melhor que a prata pura, e as cópias em sépia duram mais. É por essa durabilidade que tantas fotos da época que sobreviveram são marrons.",
          ],
        ],
      },
      {
        heading: "Sépia em quatro tons",
        paragraphs: [
          [
            "Uma cópia em sépia mostra as sombras em marrom-escuro e as luzes no tom quente do papel, com uma passagem suave entre elas. Quatro tons de um mesmo matiz mantêm essa passagem legível, e o dithering preenche os intervalos.",
          ],
          [
            "No PixelSynth, esta paleta segue o brilho da imagem: as cores não importam, só o quanto cada área é clara ou escura. Use ",
            algo("floyd-steinberg"),
            " para retratos ou ",
            algo("blue-noise"),
            " para um grão fino, como o de filme.",
          ],
        ],
      },
    ],
    steps: [
      [
        "Abra a imagem no editor e escolha Paleta em Cor, depois Sépia. Ela segue o brilho da imagem.",
      ],
      [
        "Escolha ",
        algo("floyd-steinberg"),
        " para mais detalhes ou ",
        algo("blue-noise"),
        " para um grão como o de filme.",
      ],
      [
        "Diminua um pouco o Contraste, para um ar desbotado, e exporte o PNG em ×2 ou mais.",
      ],
    ],
    faq: [
      {
        question: "É a mesma coisa que um filtro sépia?",
        answer: [
          "Não. Um filtro sépia tinge cada pixel de marrom e mantém os degradês lisos. Esta paleta reduz a imagem a quatro tons de marrom e faz a passagem entre eles com dithering, e o resultado parece impresso.",
        ],
      },
      {
        question: "Por que as fotos antigas são marrons?",
        answer: [
          "Muitas passaram de propósito pela viragem em sépia, que as deixava mais duráveis, e as que não passaram também ficam amarelas e marrons conforme a prata e o papel envelhecem.",
        ],
      },
    ],
  },
};

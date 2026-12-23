import { ALGORITHMS, type AlgorithmId } from "@/lib/algorithms";
import {
  MAX_ANIMATION_FRAMES,
  MAX_ANIMATION_PIXELS,
} from "@/lib/editor/animation-limits";
import {
  ASCII_CELL,
  ASCII_LIMITS,
  MISREGISTER_LIMITS,
  SCREEN_LIMITS,
} from "@/lib/editor/settings";
import type { EffectWords } from "@/lib/effect-guides";
import type { EffectId } from "@/lib/effects";
import type { FaqPart } from "@/lib/faq";
import {
  MAX_PALETTE_COLORS,
  MIN_PALETTE_COLORS,
  PALETTE_PRESETS,
} from "@/lib/palettes";

const { min: SCREEN_MIN, max: SCREEN_MAX } = SCREEN_LIMITS.size;
const SLIP = MISREGISTER_LIMITS.max;
const CHARACTER = {
  min: ASCII_CELL.height * ASCII_LIMITS.size.min,
  max: ASCII_CELL.height * ASCII_LIMITS.size.max,
};

const algorithm = (slug: AlgorithmId, text: string): FaqPart => ({
  text,
  href: `/algorithms/${slug}`,
});

/**
 * As páginas dos efeitos. As receitas e os arquivos seguem a ordem do guia
 * em inglês (lib/effect-guides.ts), de onde vêm as figuras e os formatos.
 */
export const EFFECT_WORDS: Record<EffectId, EffectWords> = {
  halftone: {
    title: "Efeito retícula (halftone) online: PNG e SVG",
    description:
      "Transforme uma foto em retícula no navegador. Ajuste tamanho, ângulo e forma do ponto, escolha a tinta e o papel e salve em PNG, SVG vetorial ou chapas.",
    line: `Pontos redondos, quadrados, em elipse, losango ou cruz, com ${SCREEN_MIN} a ${SCREEN_MAX} pixels de um ao outro.`,
    heading: "Transforme uma foto em pontos de retícula",
    lead: "A retícula imprime todos os cinzas com uma tinta só: pontos grandes onde a foto é escura, pequenos onde ela é clara. Defina a distância entre os pontos, o ângulo e a forma, depois escolha a tinta e o papel.",
    recipes: [
      {
        name: "Jornal",
        text: "Este já vem no editor, como um botão em Estilos. Pontos redondos e pequenos a 45°, quase pretos sobre um papel levemente amarelado, com um pouco de contraste para abrir os brancos.",
      },
      {
        name: "Pontos grandes, duas cores",
        text: "Com onze pixels de um ponto ao outro, sobra do retrato pouco mais que a luz e a sombra. Funciona melhor em tamanho grande, numa capa ou num cartaz.",
      },
      {
        name: "Cruzes",
        text: "A Forma do ponto tem cinco opções, e a cruz é a que parece tecido. A 0° a grade fica alinhada com as bordas da imagem.",
      },
    ],
    stepsTitle: "Como fazer uma retícula",
    steps: [
      {
        title: "Abra uma foto",
        text: "Escolha um arquivo, cole ou solte na página. Luz forte e fundo liso dão os pontos mais limpos.",
      },
      {
        title: "Escolha Retícula em Algoritmo",
        text: "Fica na lista de Dithering. Conforme você percorre a lista, cada algoritmo aparece na sua foto.",
      },
      {
        title: "Ajuste a retícula",
        text: `O Tamanho da retícula é a distância entre os pontos, de ${SCREEN_MIN} a ${SCREEN_MAX} px. O Ângulo da retícula gira a grade, e é a 45° que o olho menos a percebe. A Forma do ponto vai do redondo à cruz.`,
      },
      {
        title: "Limpe os tons",
        text: "Em Filtros, aumentar o Contraste encolhe os pontos nas luzes e fecha as sombras. Numa retícula, pouco já muda muito.",
      },
      {
        title: "Escolha a tinta e o papel",
        text: "Em Cor, escolha a tinta em Pontos e o papel em Fundo. Marque Transparente para salvar só os pontos.",
      },
    ],
    files: [
      {
        use: "Posts, slides, sites",
        text: "Ampliado ×2, ×4 ou ×8 sem suavizar, com a borda de cada ponto intacta.",
      },
      {
        use: "Cartazes, adesivos, recorte",
        text: "Os pontos viram contornos lisos, nítidos em qualquer tamanho. Vale para uma só cor de ponto, CMYK ou RGB.",
      },
      {
        use: "Serigrafia",
        text: "Defina antes o Tamanho de impressão, e o painel mostra a retícula em LPI. A chapa sai em preto, para o fotolito.",
      },
    ],
    worksTitle: "Mais retículas",
    faq: [
      {
        question: "O que é retícula?",
        answer: [
          "É o que em inglês se chama halftone: um jeito de imprimir cinzas com uma tinta só. A imagem vira uma grade de pontos, pequenos nas áreas claras e grandes nas escuras, e de longe o olho os mistura com o papel. Os jornais imprimem fotografias assim desde os anos 1880. ",
          algorithm("halftone", "Como funciona o algoritmo Retícula"),
          ".",
        ],
      },
      {
        question: "Como deixo os pontos maiores?",
        answer: [
          `Aumente o Tamanho da retícula, que vai até ${SCREEN_MAX} px. Diminuir o Tamanho de saída também funciona: a foto passa a ter menos pixels, e cada ponto ocupa mais da imagem.`,
        ],
      },
      {
        question: "Dá para ter a retícula em vetor?",
        answer: [
          "Sim. Exporte em SVG e os pontos saem como formas lisas, com uma camada por tinta. Vale para estilos com uma só cor de ponto, CMYK e RGB. Com uma paleta, ou com duas ou três cores de ponto, o SVG desenha cada pixel como um quadrado.",
        ],
      },
      {
        question: "Que ângulo de retícula devo usar?",
        answer: [
          "45° para uma tinta só. A 0° ou 90° as fileiras aparecem mais, o que pode ser justamente o que você quer. Em CMYK o editor dá um ângulo a cada tinta.",
        ],
      },
      {
        question: "Dá para definir a retícula em linhas por polegada?",
        answer: [
          "Sim. Em Tamanho, ligue o Tamanho de impressão e digite a largura em que vai imprimir. O painel passa a mostrar quantos LPI a retícula tem nessa largura: mude o Tamanho da retícula até chegar ao número que a gráfica pediu.",
        ],
      },
    ],
  },

  risograph: {
    title: "Efeito risografia (riso) online para fotos",
    description:
      "Dê a uma foto a cara de uma risografia. Use rosa fluorescente, azul e preto ou as suas tintas, desloque as chapas e exporte um arquivo por tinta.",
    line: "Poucas tintas chapadas, e um controle que as deixa fora de registro.",
    heading: "Deixe uma foto com cara de risografia",
    lead: "A risografia imprime uma cor viva por vez, e o papel nunca entra exatamente na mesma posição. Reduza a foto a duas, três ou quatro tintas e tire cada uma alguns pixels do lugar.",
    recipes: [
      {
        name: "Fora de registro",
        text: "A paleta Riso, o grão do Floyd–Steinberg e Fora de registro em 3 px. Onde duas tintas se cruzam, elas escurecem; onde se separam, aparece o papel.",
      },
      {
        name: "Quatro cores suas",
        text: "Azul-marinho, coral, âmbar e creme numa paleta Personalizada, com a opção Brilho em Aproximar por. Só a luz da foto conta, então qualquer foto aceita as cores do seu cartaz.",
      },
      {
        name: "Duas tintas e o papel",
        text: "Verde e rosa sobre creme, com Atkinson. Em Chapas, cada tinta sai num arquivo só dela, um para cada passada na máquina.",
      },
    ],
    stepsTitle: "Como fazer o efeito risografia",
    steps: [
      {
        title: "Escolha as tintas",
        text: "Em Cor, escolha Paleta e depois Riso rosa e azul: rosa fluorescente, azul e preto sobre papel quase branco. Para as tintas que a sua gráfica tem, escolha Personalizada e digite os códigos hex.",
      },
      {
        title: "Decida como elas entram",
        text: "Aproximar por Brilho distribui as tintas das sombras às luzes, sejam quais forem as cores da foto. Aproximar por Cor dá a cada área a tinta mais próxima.",
      },
      {
        title: "Escolha o grão",
        text: "Floyd–Steinberg e Ruído azul parecem um grão fino; Retícula, uma grade de pontos.",
      },
      {
        title: "Desloque as chapas",
        text: `O controle Fora de registro tira as tintas até ${SLIP} px do lugar, cada uma para um lado. O botão Sortear muda os lados.`,
      },
    ],
    files: [
      {
        use: "Risografia",
        text: "Um arquivo por tinta, em preto. A cor mais clara é o próprio papel. Os arquivos saem em registro, porque a máquina já desloca as tintas por conta própria.",
      },
      {
        use: "Posts e mockups",
        text: "A imagem como você a vê, com as tintas onde você as deixou.",
      },
      {
        use: "Impressões grandes",
        text: "Uma camada por cor, cada pixel um quadrado nítido, tudo em registro.",
      },
    ],
    worksTitle: "Mais obras em poucas tintas",
    faq: [
      {
        question: "Dá para imprimir o resultado em risografia de verdade?",
        answer: [
          "Sim. Em Exportar, escolha Chapas e você recebe um ZIP com um PNG ou um SVG de cada tinta, todos do mesmo tamanho. Em preto, cada um serve para a máquina gravar o máster daquela tinta. Defina um Tamanho de impressão antes de exportar e os arquivos abrem nessa largura.",
        ],
      },
      {
        question: "Essas são as cores reais das tintas Riso?",
        answer: [
          "O rosa (#FF48B0) e o azul (#0078BF) da ",
          { text: "paleta Riso", href: "/palettes/riso" },
          " são os valores de tela que as gráficas usam para as tintas Fluorescent Pink e Blue da Riso. No papel o rosa é mais vivo do que qualquer tela mostra, então espere uma impressão mais forte.",
        ],
      },
      {
        question: "Quantas tintas posso usar?",
        answer: [
          `Uma paleta Personalizada aceita de ${MIN_PALETTE_COLORS} a ${MAX_PALETTE_COLORS} cores. Na risografia, cada tinta é mais uma passada na máquina, então o comum são duas ou três, mais o papel.`,
        ],
      },
      {
        question: "As tintas se misturam onde se cruzam?",
        answer: [
          "Com Fora de registro, sim: onde duas tintas se encontram, elas escurecem como tinta transparente. Em registro, cada pixel é de uma tinta só, e é o olho que mistura os pontos, de longe.",
        ],
      },
    ],
  },

  "cmyk-halftone": {
    title: "Retícula CMYK (halftone) e separação de cores",
    description:
      "Separe uma foto em retículas de ciano, magenta, amarelo e preto, cada uma no seu ângulo. Ajuste os pontos, desloque as chapas e exporte um arquivo por tinta.",
    line: "Quatro tintas, cada uma no seu ângulo, e um arquivo de cada para a gráfica.",
    heading: "Transforme uma foto em pontos CMYK",
    lead: "Ciano, magenta, amarelo e preto, cada um em pontos num ângulo próprio, um sobre o outro em papel branco. É assim que se imprimem revistas e outdoors. Aqui os pontos podem ser do tamanho que você quiser, e cada tinta pode sair num arquivo separado.",
    recipes: [
      {
        name: "Rosetas de perto",
        text: "Pontos a cada 14 px, tão grandes que dá para contar. As quatro grades se cruzam em ângulos diferentes, e as florzinhas que elas desenham se chamam rosetas.",
      },
      {
        name: "Chapas deslocadas",
        text: "O controle Fora de registro tira cada tinta 4 px do lugar, como num gibi impresso às pressas. As bordas se abrem em ciano, magenta e amarelo.",
      },
      {
        name: "Linhas em vez de pontos",
        text: "As mesmas quatro tintas em Retícula de linhas. As linhas de cada uma seguem um ângulo próprio e se entrelaçam como um tecido.",
      },
    ],
    stepsTitle: "Como fazer uma retícula CMYK",
    steps: [
      {
        title: "Em Cor, escolha CMYK",
        text: "A foto é separada em quatro tintas, e cada uma recebe o seu próprio dithering.",
      },
      {
        title: "Escolha Retícula em Algoritmo",
        text: "O ciano fica a 15°, o magenta a 75°, o amarelo a 0° e o preto a 45°, para as grades nunca caírem uma em cima da outra.",
      },
      {
        title: "Defina o tamanho dos pontos",
        text: `O Tamanho da retícula vai de ${SCREEN_MIN} a ${SCREEN_MAX} px. Perto de 6 px parece uma página impressa; acima de 12 px, um gibi ampliado.`,
      },
      {
        title: "Equilibre o preto",
        text: "O controle Tinta preta define quanto do cinza que as outras três formam juntas sai em preto. Com 0% não há preto nenhum, e as sombras são uma mistura de cores.",
      },
    ],
    files: [
      {
        use: "Serigrafia",
        text: "Quatro arquivos do mesmo tamanho e em registro, em preto para o fotolito ou cada um na cor da própria tinta, mais a impressão que eles formam juntos.",
      },
      {
        use: "Cartazes e camisetas",
        text: "Uma camada por tinta, com os pontos da retícula em contornos lisos.",
      },
      {
        use: "Posts, slides, sites",
        text: "Ampliado ×2, ×4 ou ×8 sem suavizar.",
      },
    ],
    worksTitle: "Mais obras em CMYK",
    faq: [
      {
        question: "Que ângulo cada tinta usa?",
        answer: [
          "Ciano 15°, magenta 75°, amarelo 0° e preto 45°, o conjunto tradicional. As três tintas mais fortes ficam a 30° uma da outra, o que mantém pequeno o desenho que elas formam juntas.",
        ],
      },
      {
        question: "Dá para exportar a separação de cores?",
        answer: [
          "Sim. Em Exportar, escolha Chapas e você recebe um ZIP com um PNG ou um SVG para cada tinta: ciano, magenta, amarelo e preto. Os arquivos em preto servem para o fotolito, e os coloridos mostram o que cada tinta acrescenta.",
        ],
      },
      {
        question: "O editor usa perfil de cor?",
        answer: [
          "Não. A separação é feita por uma fórmula, com a quantidade de preto que você definir, e os arquivos são RGB. O resultado tem a cara da quadricromia, a impressão em quatro cores, e as chapas servem para imprimir. Se o trabalho precisa bater com uma prova, separe a foto no seu programa de editoração.",
        ],
      },
      {
        question: "CMYK precisa de pontos de retícula?",
        answer: [
          "Não, todos os algoritmos funcionam com as quatro tintas. ",
          algorithm("floyd-steinberg", "Floyd–Steinberg"),
          " faz delas um grão fino e colorido, e ",
          algorithm("ascii", "ASCII"),
          " escreve a imagem quatro vezes, uma em cada tinta.",
        ],
      },
    ],
  },

  "1-bit": {
    title: "Imagem em 1-bit: conversor com dithering",
    description: `Transforme qualquer imagem em 1-bit: duas cores, cada pixel ligado ou desligado. São ${ALGORITHMS.length} algoritmos de dithering e PNGs com um bit por pixel.`,
    line: `Cada pixel ligado ou desligado, com ${ALGORITHMS.length} jeitos de decidir.`,
    heading: "Transforme uma foto em 1-bit",
    lead: `Um bit por pixel deixa duas opções: ligado ou desligado. O dithering distribui os ligados para o olho continuar vendo os cinzas. O editor tem ${ALGORITHMS.length} jeitos de fazer isso, e é você quem escolhe as duas cores.`,
    recipes: [
      {
        name: "Mac clássico",
        text: "Atkinson, escrito por Bill Atkinson na Apple para o Macintosh. Ele descarta de propósito um quarto do erro, então as luzes ficam brancas e as sombras, pretas de verdade.",
      },
      {
        name: "Estêncil",
        text: "Sem dithering nenhum: em Algoritmo, a opção Nenhum deixa só o Limiar decidir quais cinzas viram preto. Sobram áreas chapadas em duas cores, boas para um adesivo ou uma linogravura.",
      },
      {
        name: "Um céu em Bayer",
        text: "Bayer 8×8 em 200 × 250 pixels, âmbar sobre índigo. O padrão se repete a cada oito pixels, e um céu liso vira faixas de textura regular.",
      },
    ],
    stepsTitle: "Como fazer uma imagem em 1-bit",
    steps: [
      {
        title: "Abra uma imagem",
        text: "Ela já abre em 1-bit: Floyd–Steinberg, pontos brancos sobre preto.",
      },
      {
        title: "Percorra os algoritmos",
        text: "Cada um aparece na sua imagem quando você passa por ele na lista. No grupo Difusão de erro, o grão é fino; em Ordenados, o padrão é regular; em Com ruído, o grão é mais áspero.",
      },
      {
        title: "Defina o tamanho em pixels",
        text: "Diminua o Tamanho de saída para ter menos pixels, e maiores. Ele também aceita uma largura exata.",
      },
      {
        title: "Equilibre claro e escuro",
        text: "O Contraste e o Limiar decidem quanto fica escuro. A Luz linear, em Mais opções, mantém os meios-tons tão claros quanto eram.",
      },
      {
        title: "Escolha as cores",
        text: "Em Cor, Pontos e Fundo aceitam qualquer cor, e o fundo pode ser transparente.",
      },
    ],
    files: [
      {
        use: "E-ink, recibos, painéis de LED",
        text: "Digite a largura da tela ou da cabeça de impressão em Tamanho de saída e exporte em ×1: um pixel, um ponto.",
      },
      {
        use: "Gravação a laser",
        text: "Defina um Tamanho de impressão e exporte em ×1: o programa do laser abre o arquivo nessa largura, um pixel por ponto.",
      },
      {
        use: "Adesivos e camisetas",
        text: "Com Transparente marcado, só a tinta é salva, pronta para imprimir sobre qualquer cor.",
      },
    ],
    worksTitle: "Mais obras em 1-bit",
    faq: [
      {
        question: "O que quer dizer 1-bit?",
        answer: [
          "Que cada pixel ocupa um único bit e só pode ter uma de duas cores. As telas dos primeiros computadores, os aparelhos de fax e as impressoras de recibo funcionam assim, e é com dithering que mostram uma fotografia.",
        ],
      },
      {
        question: "Qual é o melhor algoritmo para 1-bit?",
        answer: [
          algorithm("floyd-steinberg", "Floyd–Steinberg"),
          " serve para a maioria das fotos. ",
          algorithm("atkinson", "Atkinson"),
          " dá mais contraste, ",
          algorithm("bayer-4-4", "Bayer"),
          " deixa um padrão à vista e ",
          algorithm("blue-noise", "Ruído azul"),
          " faz um grão uniforme. A lista mostra todos na sua imagem: compare antes de escolher.",
        ],
      },
      {
        question: "O PNG tem mesmo um bit por pixel?",
        answer: [
          "Sim, quando o resultado tem duas cores. Os PNGs são salvos com uma paleta e com o menor número de bits que ela pede, então os arquivos também ficam pequenos.",
        ],
      },
      {
        question: "Posso usar mais de uma tinta?",
        answer: [
          "Sim, até três, em Cores dos pontos. Cada uma fica com as luzes, os meios-tons ou as sombras, sobre o mesmo fundo.",
        ],
      },
    ],
  },

  "pixel-art": {
    title: "Foto em pixel art: conversor online grátis",
    description:
      "Transforme uma foto em pixel art no navegador. Defina o tamanho em pixels, use as cores do PICO-8, do Game Boy, do NES ou as suas e exporte pixels nítidos.",
    line: "Menos pixels, e maiores, nas cores de um console.",
    heading: "Transforme uma foto em pixel art",
    lead: "Fazer pixel art de uma foto pede duas decisões: quantos pixels e quais cores. Tome as duas aqui, com as paletas de consoles e computadores antigos à mão, e salve cada pixel como um quadrado limpo.",
    recipes: [
      {
        name: "Game Boy",
        text: "Um botão em Estilos: mais ou menos a mesma quantidade de pixels da tela do console, nos quatro verdes dele, com o sombreado xadrez do Bayer 4×4.",
      },
      {
        name: "PICO-8, 100 pixels de largura",
        text: "Cada área recebe a mais próxima das dezesseis cores do console, e o Bayer 4×4 preenche os tons entre elas. Neste tamanho ainda dá para reconhecer uma flor.",
      },
      {
        name: "Oito cores da própria foto",
        text: "A opção Da imagem monta a paleta com as cores da foto, aqui oito. Com Nenhum em Algoritmo, cada pixel fica com a cor mais próxima: as áreas saem chapadas, e as bordas, duras.",
      },
    ],
    stepsTitle: "Como transformar uma foto em pixel art",
    steps: [
      {
        title: "Corte perto do assunto",
        text: "Numa imagem pequena não sobra lugar para o fundo. Para cortar, abra o menu da imagem, no topo do editor, e escolha Cortar e girar.",
      },
      {
        title: "Clique em Pixel art, em Estilos",
        text: "Ele aplica a paleta PICO-8 e o Bayer 2×2, com cerca de 128 × 96 pixels.",
      },
      {
        title: "Mude o tamanho",
        text: "Digite uma largura em Tamanho de saída. Comece perto de 160 pixels e vá diminuindo até o assunto começar a se desfazer.",
      },
      {
        title: "Mude as cores",
        text: `Em Cor há ${PALETTE_PRESETS.length} paletas prontas, além das opções Da imagem e Personalizada. Nesta, dá até para importar uma paleta baixada do Lospec.`,
      },
      {
        title: "Escolha o sombreado",
        text: "Bayer 2×2 e 4×4 dão o sombreado xadrez dos jogos antigos. A opção Nenhum deixa todas as áreas chapadas.",
      },
    ],
    files: [
      {
        use: "Avatares e posts",
        text: "Em ×8 cada pixel vira um quadrado de 8 × 8, e uma imagem pequena enche o post sem perder a nitidez.",
      },
      {
        use: "Jogos e sprites",
        text: "Em ×1 a imagem é salva no tamanho real, com uma paleta das cores que ela usa.",
      },
      {
        use: "Animações",
        text: "Abra um GIF e todos os quadros saem nas mesmas cores.",
      },
    ],
    worksTitle: "Mais pixel art",
    faq: [
      {
        question: "Que tamanho uma pixel art deve ter?",
        answer: [
          "A tela do Game Boy tem 160 × 144 pixels, o NES desenha 256 × 240 e o PICO-8, 128 × 128. Já dá para reconhecer um retrato ou um objeto com uns 100 pixels de largura; uma paisagem precisa de mais.",
        ],
      },
      {
        question: "Posso usar a minha própria paleta?",
        answer: [
          `Sim. Uma paleta Personalizada aceita de ${MIN_PALETTE_COLORS} a ${MAX_PALETTE_COLORS} cores: digite ou cole códigos hex, ou importe um arquivo HEX, GPL, PAL ou do Paint.NET, os formatos que o Lospec oferece.`,
        ],
      },
      {
        question: "Vai parecer desenhada à mão?",
        answer: [
          "Vai parecer uma foto no tamanho e nas cores de pixel art. Se você quer as linhas de um desenho, exporte em ×1 e termine num editor de pixel art: a grade e a paleta já estão certas.",
        ],
      },
      {
        question: "Por que a minha pixel art fica borrada em outros programas?",
        answer: [
          "Muitos visualizadores suavizam imagens pequenas ao ampliar. Exporte em ×4 ou ×8 e cada pixel é salvo como um bloco, sem nada para suavizar.",
        ],
      },
    ],
  },

  "ascii-art": {
    title: "Imagem em arte ASCII: letras, palavras e blocos",
    description:
      "Transforme uma imagem em arte ASCII com letras, dígitos, blocos ou um texto seu que se repete por ela. Copie como texto ou salve em PNG, SVG ou GIF.",
    line: "Caracteres escolhidos pelo peso, ou um texto seu que se repete.",
    heading: "Transforme uma foto em arte ASCII",
    lead: "A imagem é dividida numa grade, e cada célula recebe um caractere tão pesado quanto o tom dela. Use um conjunto pronto, escolha os caracteres ou escreva uma frase e deixe que ela desenhe a imagem.",
    recipes: [
      {
        name: "As suas palavras",
        text: `Aqui, a opção Seu texto repete ENCORE por cima de um show, com letras mais fortes onde as luzes são mais claras. Ela aceita até ${ASCII_LIMITS.text} caracteres: cabe um refrão.`,
      },
      {
        name: "Blocos",
        text: "Quatro tons, ░▒▓█, no lugar das letras, como os gráficos de um jogo em modo texto. Aqui, laranja sobre quase preto.",
      },
      {
        name: "Contornos",
        text: "O ASCII com contornos desenha as bordas com barras e traços e preenche o resto pelo tom. Quanto maior o valor de Contornos, mais linhas aparecem, até nas bordas menos marcadas.",
      },
    ],
    stepsTitle: "Como transformar uma imagem em arte ASCII",
    steps: [
      {
        title: "Escolha ASCII em Algoritmo",
        text: "Ou ASCII com contornos, que também traça o contorno das formas.",
      },
      {
        title: "Escolha os Caracteres",
        text: "Padrão, Detalhado com 95 caracteres, Blocos, Dígitos, Personalizado ou Seu texto.",
      },
      {
        title: "Defina o Tamanho do caractere",
        text: `De ${CHARACTER.min} a ${CHARACTER.max} px de altura. O painel mostra quantos caracteres cabem na largura e na altura.`,
      },
      {
        title: "Aumente o Contraste",
        text: "Caracteres mostram menos tons que pontos. Um assunto só, num fundo liso, é o que funciona melhor.",
      },
      {
        title: "Escolha as cores",
        text: "Uma tinta sobre um fundo, ou uma paleta, CMYK ou RGB para ter caracteres coloridos.",
      },
    ],
    files: [
      {
        use: "Código, chats, README",
        text: "Copie, ou salve um .txt com uma linha de texto para cada linha da grade. Precisa de uma fonte monoespaçada.",
      },
      {
        use: "Posts e impressos",
        text: "Os caracteres como você os vê, nas cores deles, ampliados sem suavizar.",
      },
      {
        use: "Animações",
        text: "Todos os quadros de um GIF, reescritos em caracteres.",
      },
    ],
    worksTitle: "Mais arte ASCII",
    faq: [
      {
        question: "Dá para copiar a arte ASCII como texto?",
        answer: [
          "Sim. Em Exportar, escolha Texto e copie, ou salve um .txt. Cole onde a fonte for monoespaçada; senão, as colunas não se alinham.",
        ],
      },
      {
        question: "Por que o texto colado fica mais alto que a imagem?",
        answer: [
          `O editor desenha os caracteres em células de ${ASCII_CELL.width} × ${ASCII_CELL.height} pixels, e quase todo texto tem mais espaço entre as linhas. Use uma entrelinha perto de 0,8 onde você colar, e as proporções voltam.`,
        ],
      },
      {
        question: "Posso escolher os caracteres?",
        answer: [
          `Sim, até ${ASCII_LIMITS.custom} deles, com o conjunto Personalizado. O editor os ordena sozinho, do mais leve ao mais pesado.`,
        ],
      },
      {
        question: "Funciona com GIFs animados?",
        answer: [
          "Sim. Cada quadro é desenhado em caracteres e a exportação é um GIF. Em texto, sai o quadro que está na tela.",
        ],
      },
    ],
  },

  engraving: {
    title: "Efeito gravura online: foto em linhas",
    description:
      "Desenhe uma foto com linhas que engrossam nas sombras, se curvam com a luz, ondulam ou se cruzam. Escolha a tinta e o papel e salve em PNG ou SVG.",
    line: "Linhas que engrossam nas sombras, se curvam com a luz ou se cruzam.",
    heading: "Desenhe uma foto em linhas de gravura",
    lead: "Gravadores sombreiam com linhas. No escuro elas engrossam e, onde escurece ainda mais, outra série as atravessa. Retícula de linhas e Hachura cruzada fazem o mesmo com uma foto, e alguns controles curvam as linhas.",
    recipes: [
      {
        name: "Relevo",
        text: "O Deslocamento levanta as linhas onde a imagem é clara, aqui até três vezes a distância entre elas, e uma cabeça de mármore se ergue como uma paisagem.",
      },
      {
        name: "Hachura cruzada",
        text: "Uma série de linhas desenha os tons claros, e outra a atravessa nas sombras. Marrom sobre creme a 45°, como a prancha de uma enciclopédia antiga.",
      },
      {
        name: "Ondas",
        text: "O controle Onda faz todas as linhas ondularem. O sombreado continua vindo da espessura de cada uma, então o planeta ainda parece redondo.",
      },
    ],
    stepsTitle: "Como fazer uma gravura",
    steps: [
      {
        title: "Escolha Retícula de linhas em Algoritmo",
        text: "Ou Hachura cruzada. As duas ficam em Retículas, na lista.",
      },
      {
        title: "Defina as linhas",
        text: "O Tamanho da retícula é a distância entre elas, e o Ângulo da retícula, a direção. A 0° elas ficam na horizontal.",
      },
      {
        title: "Curve as linhas",
        text: "Com Retícula de linhas, o Deslocamento levanta as linhas onde a foto é clara, e a Onda faz todas ondularem.",
      },
      {
        title: "Abra as sombras",
        text: "As linhas se fecham rápido nas áreas escuras. Aumente o Gama ou o Brilho, em Filtros, até o papel aparecer entre elas.",
      },
      {
        title: "Escolha a tinta e o papel",
        text: "Em Cor, escolha a cor das linhas em Pontos e a do papel em Fundo.",
      },
    ],
    files: [
      {
        use: "Cartazes, recorte, gravação",
        text: "Cada linha é uma forma fechada de bordas lisas, nítida em qualquer tamanho. Vale para uma só cor de ponto, CMYK ou RGB.",
      },
      {
        use: "Posts, slides, sites",
        text: "Ampliado ×2, ×4 ou ×8 sem suavizar.",
      },
      {
        use: "Serigrafia",
        text: "Um arquivo por tinta, em preto para o fotolito, no tamanho de impressão que você definiu.",
      },
    ],
    worksTitle: "Mais desenhos em linhas",
    faq: [
      {
        question: "Posso mandar o SVG para uma plotter de caneta?",
        answer: [
          "Ele abre, mas as linhas são formas preenchidas de largura variável, e a caneta traçaria o contorno delas. Para impressão, recorte e gravação a laser, é assim que o arquivo deve ser.",
        ],
      },
      {
        question: "Que fotos funcionam melhor?",
        answer: [
          "Um assunto só, luz de lado e fundo liso. Rostos, estátuas e animais costumam ficar bem. Multidões e folhagens viram ruído, a não ser que a imagem seja grande e as linhas fiquem bem próximas.",
        ],
      },
      {
        question: "As linhas podem ser coloridas?",
        answer: [
          "Sim. Em 1-bit, qualquer tinta sobre qualquer papel. Em CMYK e RGB, cada tinta ou luz desenha uma série de linhas num ângulo próprio, e uma paleta também funciona.",
        ],
      },
      {
        question:
          "Qual é a diferença entre Retícula de linhas e Hachura cruzada?",
        answer: [
          algorithm("line-screen", "Retícula de linhas"),
          " desenha uma série de linhas que engrossam no escuro, e pode curvá-las. ",
          algorithm("cross-hatch", "Hachura cruzada"),
          " começa igual e acrescenta outra série, atravessada, conforme o tom escurece, como quem sombreia à caneta.",
        ],
      },
    ],
  },

  "dithered-gif": {
    title: "Dithering em GIF animado, online e grátis",
    description: `Aplique dithering a um GIF de até ${MAX_ANIMATION_FRAMES} quadros no navegador. Retícula, ASCII, pixel art ou 1-bit, com as mesmas cores do começo ao fim.`,
    line: `Até ${MAX_ANIMATION_FRAMES} quadros com o mesmo dithering, salvos em GIF.`,
    heading: "Aplique dithering a um GIF animado",
    lead: "Abra um GIF e todos os quadros passam pelos mesmos ajustes, com uma paleta só para todos. Qualquer estilo funciona: pontos de retícula, ASCII, linhas de gravura, os verdes de um Game Boy.",
    recipes: [],
    stepsTitle: "Como aplicar dithering a um GIF",
    steps: [
      {
        title: "Abra o GIF",
        text: `Até ${MAX_ANIMATION_FRAMES} quadros. Se ele for pesado, é reduzido até caber no limite.`,
      },
      {
        title: "Escolha o estilo",
        text: "Todos os algoritmos e paletas funcionam em GIF. Bayer, Ruído azul e as retículas ficam parados de um quadro para o outro.",
      },
      {
        title: "Passe quadro a quadro",
        text: "A tecla K reproduz e pausa. A vírgula volta um quadro, e o ponto avança um.",
      },
      {
        title: "Exporte em GIF",
        text: "Ele mantém a velocidade do original e pode sair ampliado sem suavizar.",
      },
    ],
    files: [
      {
        use: "A animação",
        text: "Todos os quadros, com as mesmas cores e na velocidade original.",
      },
      {
        use: "Um quadro dela",
        text: "Pare no quadro que você quer e exporte como uma imagem parada.",
      },
      {
        use: "Um quadro para a gráfica",
        text: "O quadro que está na tela, com um arquivo por tinta.",
      },
    ],
    worksTitle: "Mais GIFs",
    faq: [
      {
        question: "Tem limite de tamanho?",
        answer: [
          `Sim: até ${MAX_ANIMATION_FRAMES} quadros e ${MAX_ANIMATION_PIXELS / 1_000_000} milhões de pixels, somando todos eles. Um GIF acima do limite de pixels abre num tamanho menor; um com mais quadros precisa ser encurtado antes.`,
        ],
      },
      {
        question: "Posso abrir um vídeo?",
        answer: [
          "Não, só GIFs. Converta em GIF o trecho que você quer e depois abra aqui.",
        ],
      },
      {
        question: "Por que o meu GIF pisca depois do dithering?",
        answer: [
          "A difusão de erro passa o erro de arredondamento de cada pixel para os vizinhos, então uma mudança pequena num canto mexe nos pontos do quadro inteiro. Escolha um algoritmo ordenado, como ",
          algorithm("bayer-4-4", "Bayer 4×4"),
          " ou ",
          algorithm("blue-noise", "Ruído azul"),
          ", e só muda o que se move.",
        ],
      },
      {
        question: "Todos os quadros usam as mesmas cores?",
        answer: [
          "Sim, até com a opção Da imagem, que analisa a animação inteira antes de escolher. As cores não pulam de um quadro para o outro.",
        ],
      },
    ],
  },
};

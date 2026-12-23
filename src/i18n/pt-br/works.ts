import type { WorkWords } from "@/lib/work-guides";
import { siteConfig } from "@/lib/site-config";

const MADE_HERE = `Feita para o ${siteConfig.name}`;
const RAWPIXEL = "Fotografia da coleção do rawpixel";
const photo = (name: string) => `Fotografia de ${name}`;

/**
 * O que cada obra da galeria mostra, quem fez a imagem e o que a receita faz
 * com ela. As fontes e as licenças vêm do guia em inglês
 * (lib/work-guides.ts), e os títulos, de work-titles.ts.
 */
export const WORK_WORDS: Record<string, WorkWords> = {
  kickflip: {
    by: photo("Skitter Photo"),
    shows: "Skatista no ar, acima do skate que gira",
    blurb:
      "Uma tinta vermelha sobre creme, o jeito mais barato de imprimir um cartaz de show. Com mais Contraste, o jeans e a parede fecham em vermelho chapado, e só o concreto fica com os pontos.",
  },
  liquid: {
    by: MADE_HERE,
    shows: "Um anel de cromo líquido flutuando no preto",
    blurb:
      "O cromo é só reflexo duro, e a retícula gosta disso: pontos grandes nas partes suaves, bordas limpas onde a luz muda. A cor dos pontos imprime o metal, e a do fundo, o escuro.",
  },
  boombox: {
    by: MADE_HERE,
    shows: "Um boombox encostado numa parede",
    blurb:
      "Azul sobre rosa, a 22,5°. Com o Ponto branco em 190, a parede de trás se reduz a pontinhos, e o aparelho continua pesado.",
  },
  "free-flight": {
    by: "NASA, 1984",
    shows: "Um astronauta solto no espaço, acima da Terra",
    blurb:
      "Duas cores, como numa capa de disco: a tinta azul-marinho imprime o escuro do espaço, e o traje fica no papel laranja, sem tinta. É Bruce McCandless II na primeira caminhada espacial sem cabo, em 1984.",
  },
  "rearing-horse": {
    by: MADE_HERE,
    shows: "A silhueta de um cavalo empinado diante de um sol enorme",
    blurb:
      "No cinza médio, os pontos em losango se encaixam num xadrez: o céu vira uma estampa, enquanto o cavalo e o sol continuam chapados.",
  },
  "street-rat": {
    by: MADE_HERE,
    shows: "Um rato atravessando uma página vazia",
    blurb:
      "O estilo Jornal do editor, com o Ponto branco reduzido até o papel ficar vazio de verdade. Sobram um bicho cinza e muito espaço para uma manchete.",
  },
  jellyfish: {
    by: photo("World Wildlife"),
    shows: "Uma água-viva arrastando os tentáculos na água azul",
    blurb:
      "RGB é o contrário de tinta: pontos de luz vermelha, verde e azul que se somam sobre o preto, como numa tela vista de perto. A água é quase toda de pontos azuis, e nos tentáculos os três se somam em branco.",
  },
  "night-swim": {
    by: MADE_HERE,
    shows: "Uma baleia nadando no céu da noite, diante da lua cheia",
    blurb:
      "O original é em preto e branco. Com Brilho em Aproximar por, os tons dele passam para o azul, o rosa e o preto da Riso, e o Floyd–Steinberg mistura as tintas como faria um duplicador digital.",
  },
  "front-row": {
    by: photo("Jesse Darland"),
    shows:
      "Vocalista se debruça sobre a primeira fila de um show, entre as mãos erguidas do público",
    blurb:
      "Quatro tintas escolhidas à mão, da escura à clara. Uma paleta personalizada que segue o brilho da imagem funciona como um mapa de degradê: fossem quais fossem as cores da foto, o show agora é violeta e rosa.",
  },
  gazanias: {
    by: MADE_HERE,
    shows: "Gazânias cor de laranja espalhadas sobre folhas escuras",
    blurb:
      "Quatro tintas que seguem as cores da imagem: as pétalas ficam com o laranja, e as folhas, com o verde. O Atkinson descarta parte do erro, e isso mantém o escuro limpo.",
  },
  stairway: {
    by: MADE_HERE,
    shows: "Escadas e arcos sob o sol baixo",
    blurb:
      "Paredes lisas e sombras compridas, em quatro cores. O Bayer 8×8 tem níveis de sobra para sombrear uma parede com suavidade e ainda mostra a trama de perto.",
  },
  "long-distance": {
    by: MADE_HERE,
    shows: "Um telefone público sozinho no deserto, ao pôr do sol",
    blurb:
      "As faixas do céu são o Bayer 4×4 passando de uma tinta à seguinte. Em 320 × 400, dá para contar os pontos entre duas cores.",
  },
  "stately-saturn": {
    by: "NASA/JPL/Space Science Institute, 2009",
    shows:
      "Metade de Saturno iluminada pelo Sol, com os anéis de perfil, como uma linha escura",
    blurb:
      "A fotografia da sonda Cassini em cinco tintas, do azul-noite ao creme. O Ruído azul espalha os pontos sem padrão, e a luz vai sumindo pelo planeta em forma de grão, como num cartaz em serigrafia.",
  },
  watermelon: {
    by: photo("煜翔 肖"),
    shows: "Uma mão erguendo uma fatia de melancia contra o céu azul",
    blurb:
      "Com mais Saturação, o céu sai em pontos de ciano sobre o papel vazio. Depois, com Fora de registro em 3 px, as chapas saem do lugar, e filetes de cor aparecem em volta da casca, como num gibi barato.",
  },
  "hot-air-balloon": {
    by: photo("Laura Clugston"),
    shows: "Gomos amarelos, azul-marinho, vermelhos e verdes de um balão",
    blurb:
      "Cada gomo pede as próprias tintas. O amarelo sai quase sozinho, o vermelho é magenta sobre amarelo, o azul-marinho leva as quatro, e o céu é quase só ciano. Exporte como Chapas, e cada arquivo mostra um xadrez diferente.",
  },
  toucan: {
    by: photo("Nick Karvounis"),
    shows: "Um tucano num galho, com o bico laranja de perfil",
    blurb:
      "A foto foi feita num dia cinza. Com o Ponto branco em 205, esse cinza se reduz a pontinhos de ciano, e mais Saturação deixa o bico num amarelo limpo, com pontos de magenta na borda de baixo, que a deixam laranja.",
  },
  v8: {
    by: photo("Clem Onojeghuo"),
    shows:
      "A grade e o farol de um carro antigo laranja com o emblema V8, de perto",
    blurb:
      "O laranja leva duas tintas, pontos de magenta sobre amarelo. O ciano e o preto só entram nos vãos da grade e no vidro do farol.",
  },
  tiger: {
    by: photo("Jessica Weiller"),
    shows: "Um tigre olhando direto para a câmera, de boca entreaberta",
    blurb:
      "O Atkinson só passa adiante três quartos do erro: as listras fecham em preto, os brancos ficam limpos, e os cinzas mantêm o grão. É o dithering que marcou o primeiro Macintosh.",
  },
  parked: {
    by: MADE_HERE,
    shows: "Um carro sob uma capa, à luz de um poste",
    blurb:
      "Névoa é difícil em 1-bit, porque qualquer faixa ou fileirinha de pontos aparece. O Ostromoukhov muda os pesos conforme o nível de cinza, e a luz diminui por igual.",
  },
  ridges: {
    by: MADE_HERE,
    shows: "Cristas de montanhas sumindo na névoa sob um sol pálido",
    blurb:
      "O ruído azul espalha os pontos sem grade e sem direção, e cada camada de névoa parece um cinza liso. Quase preto sobre papel amarelado, como seria numa impressão.",
  },
  endgame: {
    by: MADE_HERE,
    shows: "Peças de xadrez de perto, desfocadas em direção ao fundo",
    blurb:
      "Um só vermelho sobre quase preto. O desfoque da lente vira um degradê de pontos, e o Sierra de duas linhas mantém nítidas as bordas das peças da frente.",
  },
  blueprint: {
    by: photo("Osman Rana"),
    shows: "Uma torre de concreto vista de baixo, em branco sobre azul",
    blurb:
      "Continua sendo um bit por pixel. Pontos e Fundo aceitam quaisquer duas cores, aqui branco e azul, e o Contraste sobe até o céu fechar em tinta chapada e só o concreto ficar com o grão.",
  },
  "small-wave": {
    by: photo("Wyncliffe"),
    shows: "Surfista se equilibrando numa onda pequena, já quebrando",
    blurb:
      "Preto no branco, com um pouco mais de Contraste. A água é tão agitada que o dithering some nela, e a silhueta na prancha continua limpa.",
  },
  "nikola-tesla": {
    by: "Napoleon Sarony, ca. 1890",
    shows: "Um retrato de Nikola Tesla",
    blurb:
      "Cada pixel vira preto ou branco, e o erro que sobra passa para os pixels que ainda vêm: o Floyd–Steinberg preserva os cinzas do retrato em forma de grão.",
  },
  ameyoko: {
    by: RAWPIXEL,
    shows: "O arco de neon do mercado Ameyoko, em Tóquio, à noite",
    blurb:
      "Dezesseis cores, escolhidas para jogos, numa rua que tem todas as cores que existem. O Yliluoma acha o par de cores da paleta cuja mistura chega mais perto de cada pixel, e os letreiros continuam cada um da sua cor.",
  },
  "mount-fuji": {
    by: photo("JJ Ying"),
    shows: "O monte Fuji coberto de neve, entre cerejeiras em flor",
    blurb:
      "Cores do NES em 320 × 240. Com a Saturação em 0,60, as flores vão para os rosas da paleta, e não para os cinzas, e o Bayer 4×4 leva o céu de um azul ao outro.",
  },
  "house-cat": {
    by: MADE_HERE,
    shows: "Uma estátua de gato do tamanho de um prédio, no deserto",
    blurb:
      "240 × 135, o formato de um vídeo e a resolução de um jogo. Cores do PICO-8 com Bayer 4×4.",
  },
  "back-street": {
    by: RAWPIXEL,
    shows: "Uma ruazinha vazia em Tóquio, à noite",
    blurb:
      "Preto, branco, ciano e magenta: as quatro cores de muitos jogos de PC do começo dos anos 1980. Elas combinam mais com uma rua à noite do que combinavam com a maioria dos jogos.",
  },
  dunes: {
    by: MADE_HERE,
    shows: "Duas árvores no deserto, com o sol baixo entre elas",
    blurb:
      "Seis cores escolhidas para um pôr do sol, em 320 × 180, com Cor em Aproximar por. O céu são quatro delas e uma matriz de Bayer.",
  },
  whiskers: {
    by: photo("Caleb Woods"),
    shows: "A cara de um gato de olhos arregalados, bem de perto",
    blurb:
      "O estilo Game Boy do editor com mais Contraste e Brilho: quatro verdes e 160 × 144 pixels, o tamanho da tela do console. Tão de perto, dois olhos e alguns bigodes bastam.",
  },
  galleon: {
    by: MADE_HERE,
    shows: "Um navio a vela passando diante do sol poente",
    blurb:
      "A paleta do Commodore 64 é cheia de marrons, cinzas e verdes apagados, e esta é a imagem para eles. Em 320 × 240, perto do tamanho da tela de verdade.",
  },
  meow: {
    by: MADE_HERE,
    shows: "Uma estátua de gato desenhada com as palavras meow e purr",
    blurb:
      "O seu texto corre pela imagem e fica mais forte onde há mais luz. Aqui o texto é o que o gato diria, em inglês.",
  },
  "water-lily": {
    by: photo("Ryan Baker"),
    shows: "Uma ninfeia rosa de miolo amarelo, desenhada com caracteres",
    blurb:
      "O ASCII também funciona com uma paleta. Cada célula recebe o caractere do seu tom e a cor mais próxima da paleta: as pétalas saem rosa, e o miolo, amarelo.",
  },
  carousel: {
    by: MADE_HERE,
    shows: "Uma estátua de cavalo girando, desenhada com caracteres",
    blurb:
      "O ASCII com contornos acompanha a silhueta com barras e traços e sombreia o resto pelo tom. Todos os quadros passam pelos mesmos ajustes e são salvos num GIF só.",
  },
  lion: {
    by: MADE_HERE,
    shows: "Uma cabeça de leão de pedra",
    blurb:
      "Linhas retas, empurradas para cima onde a pedra pega luz. Quem esculpe é o Deslocamento: em 0, isto seria uma retícula de linhas comum.",
  },
  marble: {
    by: MADE_HERE,
    shows: "Um busto de mármore em três quartos, metade na sombra",
    blurb:
      "Verde de nota de dólar, com o sombreado das cédulas: a Hachura cruzada traça um conjunto de linhas e o cruza com outro onde a sombra é mais escura.",
  },
  antinoos: {
    by: "Mármore romano, ca. 130–138 d.C.",
    shows: "A cabeça de mármore de um jovem, de perto",
    blurb:
      "A Retícula de linhas desenha o rosto só com linhas, que sobem meia linha onde o mármore pega a luz. Rosa sobre preto, com o enquadramento fechado na cabeça.",
  },
  seashell: {
    by: MADE_HERE,
    shows: "Uma concha cheia de pontas e a sua sombra",
    blurb:
      "Tinta azul-marinho sobre papel amarelado, a 30°, como uma prancha de um livro antigo de história natural. O Ponto branco limpa o papel, e a concha fica solta no vazio.",
  },
  "cafe-racer": {
    by: RAWPIXEL,
    shows: "Uma moto antiga estacionada junto a uma parede",
    blurb:
      "Uma retícula de linhas simples, de 5 px a 30°, num verde só. Na sombra, as linhas engrossam até fechar, e ainda dá para reconhecer os raios e o tanque.",
  },
  "open-late": {
    by: RAWPIXEL,
    shows:
      "Duas pessoas na frente de um restaurante pequeno em Tóquio, à noite",
    blurb:
      "Retícula de linhas em RGB: linhas vermelhas, verdes e azuis em três ângulos, somadas sobre o preto. Parece a foto de uma televisão, tirada de perto demais.",
  },
  mercury: {
    by: MADE_HERE,
    shows: "Um anel de metal líquido que derrete e se fecha de novo",
    blurb:
      "Quarenta e oito quadros em preto, dois azuis e branco. O Bayer mantém o padrão no mesmo lugar de um quadro para o outro: o metal se mexe, e a textura, não.",
  },
  turntable: {
    by: MADE_HERE,
    shows: "Um busto de mármore girando, desenhado com linhas",
    blurb:
      "Linhas a cada 4 px, curvadas pela luz num busto que gira. A retícula fica onde está, e o rosto passa por baixo dela.",
  },
  "horse-in-motion": {
    by: "Eadweard Muybridge, 1887",
    shows: "Um cavalo e seu cavaleiro a galope",
    blurb:
      "Quinze fotografias de Muybridge em loop, nos quatro verdes do Game Boy. O dithering ordenado mantém o padrão parado de um quadro para o outro, e só o cavalo se mexe.",
  },
};

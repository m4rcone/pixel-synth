import type { EditorTexts, ExportPart } from "@/i18n/en/editor";
import { PANEL } from "@/i18n/pt-br/panel";
import { WORK_TITLES } from "@/i18n/pt-br/work-titles";
import { MAX_SAVED_PRESETS } from "@/lib/editor/presets";
import { MAX_PALETTE_COLORS, MIN_PALETTE_COLORS } from "@/lib/palettes";

const count = (n: number) => n.toLocaleString("pt-BR");

/** O que um arquivo tem um por chapa ou por camada, e mais de um. */
const PARTS: Record<ExportPart, [one: string, many: string]> = {
  ink: ["tinta", "tintas"],
  light: ["luz", "luzes"],
  color: ["cor", "cores"],
};

export const EDITOR: EditorTexts = {
  panel: PANEL,

  heading: "Editor do PixelSynth",
  workspace: "Área de trabalho do editor",
  workTitle: ({ slug }) => WORK_TITLES[slug],
  dropToReplace: "Solte para substituir a imagem. Os ajustes são mantidos.",

  says: {
    undone: "Desfeito.",
    redone: "Refeito.",
    opening: "Abrindo a imagem.",
    loaded: "Imagem aberta.",
    animationLoaded: (frames) => `GIF animado aberto: ${frames} quadros.`,
    resized: ({ width, height }) =>
      `A imagem agora tem ${width} por ${height} pixels.`,
    nothingToSave: "Só dá para salvar depois que a imagem for renderizada.",
    panelShown: "Painel de controles à mostra.",
    panelHidden: "Painel de controles escondido.",
  },
  renders: {
    image: "Renderizando a imagem.",
    animation: "Renderizando a animação.",
    imageReady: "A imagem está pronta.",
    animationReady: "A animação está pronta.",
  },
  busy: {
    opening: "Abrindo",
    rendering: "Processando",
    animation: "Renderizando a animação",
    frame: (frame, of) => `Renderizando o quadro ${frame} de ${of}`,
  },
  retry: {
    smaller: ({ width, height }) => `Reduzir para ${width} × ${height} px`,
    again: "Tentar de novo",
  },

  bar: {
    undo: "Desfazer",
    redo: "Refazer",
    reset: "Voltar ao padrão",
    resetAll: "Restaurar os ajustes padrão",
    wasReset: "Os ajustes voltaram ao padrão.",
    share: "Compartilhar",
    help: "Ajuda",
    helpName: "Ajuda do editor",
    export: "Exportar",
    panel: "Painel de controles",
  },

  menu: {
    name: "Menu da imagem",
    site: "Site",
    open: "Abrir imagem…",
    replace: "Substituir imagem…",
    crop: "Cortar e girar…",
    discard: "Descartar imagem…",
    confirm: {
      title: "Descartar a imagem?",
      text: "A imagem, todos os ajustes e o resultado serão removidos. Não dá para desfazer.",
      cancel: "Cancelar",
      discard: "Descartar",
    },
  },

  start: {
    title: "Solte uma imagem",
    text: "ou cole uma da área de transferência. Ela não sai deste navegador.",
    choose: "Escolher imagem",
    opening: "Abrindo a imagem…",
    works: "Sem imagem à mão? Comece por uma obra",
    worksWith: (look) => `Sem imagem à mão? Teste ${look} em uma obra`,
    noDither: "Sem dithering",
    customPalette: "Paleta personalizada",
    extracted: "Cores da imagem",
    starters: {
      jellyfish: "RGB · Retícula · 6 px",
      whiskers: "Game Boy · Bayer 4×4 · 160 × 144",
      "small-wave": "Atkinson · preto no branco",
    },
    loading: "Carregando…",
    gallery: (works) => `As ${works} obras da galeria`,
    sample: {
      before: "· ou teste o",
      name: "exemplo animado",
      loading: "carregando…",
      after: "(GIF)",
    },
    limit: (pixels) => `Até ${pixels} px`,
    limitNote: ": imagens maiores são reduzidas",
    local: "Sem upload",
    localNote: ": a imagem fica no seu dispositivo",
  },

  problems: {
    svg: (name) =>
      `Arquivos SVG não são aceitos. Exporte “${name}” como PNG e tente de novo.`,
    notAnImage: (name, formats) =>
      `“${name}” não é uma imagem. Escolha um arquivo ${formats.slice(0, -1).join(", ")} ou ${formats.at(-1)}.`,
    tooLarge: (name, { width, height }, side) =>
      `“${name}” é grande demais para abrir neste dispositivo (${count(width)} × ${count(height)} pixels). Reduza para ${count(side)} pixels no lado maior e tente de novo.`,
    unreadable: (name) =>
      `O navegador não consegue ler “${name}”. Converta para PNG ou JPEG e tente de novo.`,
    unprepared: "Não deu para preparar a imagem.",
    tooManyFrames: (name, most) =>
      `“${name}” tem mais de ${most} quadros, o máximo de uma animação aqui. Encurte o GIF e tente de novo.`,
    frameTooLarge: (name, millions) =>
      `“${name}” é grande demais para animar aqui: no máximo ${millions} milhões de pixels por quadro. Reduza o tamanho e tente de novo.`,
    animationTooLarge: (name, millions) =>
      `“${name}” é grande demais para animar aqui: no máximo ${millions} milhões de pixels somando todos os quadros. Tire quadros ou reduza o tamanho e tente de novo.`,
    pasted: "Não deu para abrir a imagem colada.",
    other: "Não deu para abrir essa imagem.",
    fromPage:
      "Uma imagem arrastada de outra página não pode ser lida aqui. Salve a imagem no dispositivo e solte o arquivo.",
    sample:
      "Não deu para carregar a imagem de exemplo. Confira a conexão e tente de novo.",
    work: (title) =>
      `Não deu para abrir ${title}. Confira a conexão e tente de novo.`,
    noWork: "Essa obra não está na galeria. Confira o link.",
    settingsLink:
      "Este link de ajustes não pode ser lido. Confira se ele foi copiado inteiro.",
  },

  compare: {
    label: "Comparar",
    original: "Original",
    split: "Dividir",
    result: "Resultado",
    says: {
      original: "Mostrando a imagem original.",
      split: "Tela dividida: original à esquerda, resultado à direita.",
      result: "Mostrando o resultado.",
    },
  },

  zoom: {
    label: "Zoom",
    fit: "Ajustar",
    in: "Aumentar o zoom",
    out: "Diminuir o zoom",
    fitted: (zoom) => `Zoom ajustado à tela, ${zoom}.`,
    at: (zoom) => `Zoom ${zoom}.`,
  },

  playback: {
    play: "Reproduzir a animação",
    pause: "Pausar a animação",
    playing: "Animação em reprodução.",
    paused: "Animação pausada.",
    slider: "Quadro",
    frame: (frame, of) => `Quadro ${frame} de ${of}`,
  },

  canvas: {
    role: "área interativa da imagem",
    original: "Imagem original",
    result: "Resultado",
    tiled: "Resultado, repetido lado a lado",
    split: "Comparação dividida, original à esquerda",
    keys: "Prévia interativa da imagem. Use as setas para mover; com Shift, elas movem mais. As teclas de mais e de igual aumentam o zoom, e a de menos diminui. 0 ajusta a imagem à tela; 1 mostra em 1:1, um pixel do resultado para cada pixel da tela, e 2, 4 e 8 ampliam esse número de vezes. Segure Espaço para ver o original. Na tela dividida, abre e fecha colchetes movem a divisão.",
    animationKeys:
      "Numa animação, vírgula e ponto voltam ou avançam um quadro, e K reproduz ou pausa.",
    panned: {
      up: "Imagem movida para cima.",
      right: "Imagem movida para a direita.",
      down: "Imagem movida para baixo.",
      left: "Imagem movida para a esquerda.",
    },
    edge: "Não dá para mover mais nessa direção.",
    divider: (percent) => `Divisão em ${percent}%.`,
  },

  controls: {
    title: "Painel de controles",
    tabs: "Seções do painel de controles",
    about: (control) => `Ajuda: ${control.toLowerCase()}`,
    reset: (control) => `Voltar ao padrão: ${control.toLowerCase()}`,
    type: "Digitar um valor",
    changed: (options) => `${options} em uso`,
    moreOptions: "Mais opções",
    seed: "Semente",
    reroll: "Sortear",
  },

  looks: {
    panel: {
      "pixel-art": {
        name: "Pixel art",
        description: "PICO-8 e Bayer 2×2, com cerca de 128 × 96 pixels",
      },
      "game-boy": {
        name: "Game Boy",
        description: "Quatro verdes e Bayer 4×4, com cerca de 160 × 144 pixels",
      },
      newsprint: {
        name: "Jornal",
        description: "Pontos redondos de retícula, em tinta preta sobre papel",
      },
    },
    applied: (look) => `Estilo aplicado: ${look}.`,
    unreadable: (look) => `O estilo ${look} não pode mais ser lido.`,
    save: "Salvar estilo",
    name: "Nome do estilo",
    saveName: "Salvar",
    saved: (look) => `Estilo salvo: ${look}.`,
    full: `Cabem ${MAX_SAVED_PRESETS} estilos seus. Apague um para salvar outro.`,
    refused: "Este navegador não está deixando salvar estilos agora.",
    here: "Salvo neste navegador",
    allHere: "Salvos neste navegador",
    of: (saved) => `${saved} de ${MAX_SAVED_PRESETS}`,
    none: "Os estilos que você salva entram junto com os outros, prontos para qualquer imagem. Eles ficam neste navegador.",
    delete: (look) => `Apagar ${look}`,
    deleted: (look) => `Estilo apagado: ${look}.`,
  },

  dither: {
    choose: "Escolha um algoritmo",
    none: "Sem dithering",
    shimmers:
      "A difusão de erro pode cintilar de um quadro para outro; Bayer e Ruído azul ficam estáveis.",
    unmixed: (algorithm, same, mode) =>
      `${algorithm} foi criado para misturar as cores de uma paleta: ${
        {
          mono: "em 1-bit, ele dá",
          cmyk: "em CMYK o dithering é feito tinta por tinta, e ele dá",
          palette: "ao aproximar por brilho, ele dá",
          rgb: "em RGB o dithering é feito luz por luz, e ele dá",
        }[mode]
      } o mesmo resultado que ${same}.`,
    matchByColor: "Aproximar por cor",
    use: (palette) => `Usar ${palette}`,
    keepsTone: "A difusão de erro mantém o tom: o limiar só muda a textura.",
    lpi: (lpi, width) => `${lpi} LPI com ${width} de largura`,
    displacementInfo:
      "Levanta as linhas onde a imagem é clara, como num osciloscópio ou numa TV antiga. A unidade é a distância entre as linhas.",
    more: "do dithering",
    scanOrder: "Ordem de varredura",
    scans: { serpentine: "Serpentina", raster: "Linha a linha" },
    linearInfo:
      "O dithering é calculado com a intensidade real da luz, e os meios-tons mantêm o brilho. Com a opção desligada, o visual é o clássico: os meios-tons saem mais claros.",
  },

  ascii: {
    tastes: {
      standard: ".-:+=*%@#",
      detailed: "95 caracteres",
      blocks: "░▒▓█",
      digits: "0–9",
      custom: "os seus",
      text: "em ordem",
    },
    customHint: "Ordenados do mais leve ao mais pesado.",
    customEdgesHint:
      "Ordenados do mais leve ao mais pesado. Deixe vazio para ter só os contornos.",
    textHint:
      "O texto se repete pela imagem, com letras mais grossas onde o tom é mais forte.",
    grid: (columns, rows) => `${columns} × ${rows} caracteres`,
    edgesInfo:
      "Define quais contornos viram caracteres de linha. Valores baixos traçam só os mais fortes; valores altos, também os mais fracos.",
    tones: "Tom dos caracteres",
    light: "Claro sobre escuro",
    dark: "Escuro sobre claro",
  },

  adjust: {
    more: "Mais filtros",
    invertInfo:
      "O negativo da imagem, feito depois dos filtros: luzes, sombras e matizes chegam trocados ao dithering.",
    edgesInfo:
      "Desenha os contornos da imagem em preto por cima dela, para manter formas que o dithering sozinho perderia. Valores altos desenham também os mais fracos. São os contornos da imagem como ela veio: clareie tudo com Brilho e as linhas continuam.",
  },

  color: {
    dotColorsInfo: [
      "Pontos mais claros que o fundo marcam as áreas claras; os mais escuros marcam as sombras, como tinta no papel.",
      "Com duas ou três cores, cada ponto fica com a cor da sua faixa de brilho, e faixas vizinhas se misturam onde se encontram.",
    ],
    count: (colors) => (colors === 1 ? " cor" : " cores"),
    bands: {
      highlights: "Luzes",
      midtones: "Meios-tons",
      shadows: "Sombras",
    },
    ofBand: ": cor",
    darkDots: "Pontos mais escuros que o fundo marcam as sombras, como tinta.",
    lightDots: "Pontos mais claros que o fundo marcam as áreas claras.",

    inks: "Tintas",
    lights: "Luzes",
    screenAt: "retícula a ",
    inksInfo:
      "O dithering é feito em cada tinta, e uma é impressa sobre a outra em papel branco.",
    inksAngles:
      "O ângulo da retícula é o do preto; as outras tintas mantêm os desvios clássicos de 30° e 45°, e as retículas formam rosetas em vez de moiré.",
    blackInfo:
      "Quanto do cinza que ciano, magenta e amarelo formam juntos sai em preto. Com 0%, o preto não é impresso.",
    lightsInfo:
      "O dithering é feito no vermelho, no verde e no azul, e os três se somam sobre o preto, como numa tela. São oito cores ao todo.",
    lightsAngles:
      "O ângulo da retícula é o do verde; vermelho e azul ficam 30° para cada lado, e as retículas formam rosetas em vez de moiré.",
    misregistrationInfo:
      "Imprime cada tinta a essa distância do lugar dela, cada uma para um lado, como acontece na risografia e na serigrafia. As chapas e os SVGs saem em registro.",
    more: "de cor",
  },

  inks: {
    cyan: "Ciano",
    magenta: "Magenta",
    yellow: "Amarelo",
    black: "Preto",
    red: "Vermelho",
    green: "Verde",
    blue: "Azul",
    ink: "Tinta",
    highlights: "Luzes",
    midtones: "Meios-tons",
    shadows: "Sombras",
  },

  palette: {
    choose: "Escolha uma paleta",
    count: (colors) => `${colors} ${colors === 1 ? "cor" : "cores"}`,
    later: "As cores aparecem na próxima renderização.",
    extractCount: "Cores",
    matchInfo: {
      color:
        "Cada pixel fica com a cor da paleta mais próxima da dele. Melhor com paletas de muitos matizes.",
      brightness:
        "O brilho da imagem percorre a paleta, da cor mais escura à mais clara. Melhor com paletas de um matiz só.",
    },
    extract: "Extrair da imagem",
    edit: "Editar cores",
    custom: "Cores personalizadas",
    colorNumber: (n) => `Cor ${n}`,
    removeColor: (n) => `Remover a cor ${n}`,
    addColor: "Adicionar cor",
    kept: `Salvas neste navegador. De ${MIN_PALETTE_COLORS} a ${MAX_PALETTE_COLORS} cores.`,
  },

  paletteImport: {
    open: "Importar",
    title: "Importar uma paleta",
    text: "Cole códigos hex ou abra um arquivo de paleta. Servem os HEX, GPL, PAL e TXT do Paint.NET que o Lospec oferece. As cores substituem a sua paleta personalizada.",
    field: "Cores",
    file: "Abrir arquivo",
    submit: "Importar cores",
    done: (colors, name, found) =>
      `${colors} cores importadas${name ? ` de ${name}` : ""}.${
        found > colors ? ` Ficaram as primeiras ${colors} de ${found}.` : ""
      }`,
    noColors:
      "Nenhuma cor encontrada. Cole códigos hex ou abra um arquivo de paleta HEX, GPL, PAL ou TXT do Paint.NET.",
    oneColor: `Só 1 cor encontrada. Uma paleta precisa de pelo menos ${MIN_PALETTE_COLORS}.`,
    tooLarge: "Esse arquivo é grande demais para ser uma paleta.",
    unreadable: "Não deu para ler esse arquivo.",
  },

  knockout: {
    label: "Vazar uma cor",
    info: "Deixa de fora tudo o que sairia na cor escolhida, para imprimir sobre algo que já é dessa cor: camiseta preta não precisa de tinta preta. Onde a cor se mistura às outras, o recorte se desfaz em pontos, como pede o filme de DTF.",
    color: "Cor a vazar",
    tolerance: "Tolerância",
    toleranceInfo:
      "Quanto um pixel pode ser diferente dessa cor e ainda sumir por completo. Com 0%, some só a cor exata.",
    feather: "Suavização",
    featherInfo:
      "Quanto o recorte avança além da tolerância, cada vez mais fraco. Nessa faixa, quanto menos pontos sobram, mais fortes eles são: impressos sobre a cor, eles ainda formam a imagem. Com 0%, o corte é seco.",
  },

  size: {
    scale: "Escala",
    more: "Repetição e impressão",
    tile: "Padrão sem emenda",
    tiles: { off: "Não", repeat: "Repetir", mirror: "Espelhar" },
    tileInfo:
      "Faz do resultado um padrão que se repete lado a lado sem emenda, para tecido, papel de presente ou fundo. Repetir é para quando as bordas da imagem já se encaixam; Espelhar monta quatro cópias espelhadas, e aí serve qualquer imagem. O desenho do dithering se fecha nas bordas, as retículas giram um pouco para encaixar, e a tela mostra tudo repetido.",
    fitted: ({ width, height }, pattern) =>
      `${width} × ${height} px, para caberem ${
        pattern
          ? `desenhos inteiros de ${pattern.width} × ${pattern.height} px`
          : "caracteres inteiros"
      }, que se encaixam nas bordas.`,
    print: "Tamanho de impressão",
    printInfo:
      "A largura em que a imagem será impressa. PNGs, chapas e SVGs saem com ela, e os programas de layout, de RIP e de laser abrem o arquivo nesse tamanho. Os pixels continuam os mesmos: numa impressão maior, cada um fica maior.",
    width: "Largura",
    unit: "Unidade",
    units: { mm: "mm", cm: "cm", in: "pol" },
    onePixel: (size) => `um pixel tem ${size}`,
    tooFine: (least) =>
      `Serve para papel. Em fotolito, tela de serigrafia ou transfer, marcas com menos de ${least} podem se perder: diminua o tamanho de saída ou imprima maior.`,
  },

  crop: {
    title: "Cortar e girar",
    keys: "Arraste a moldura, os lados ou os cantos dela. No teclado, as setas movem a moldura, Shift com as setas muda o tamanho e Enter aplica o corte.",
    keysShort: "As setas movem a moldura; com Shift, mudam o tamanho",
    reset: "Zerar",
    cancel: "Cancelar",
    apply: "Aplicar",
    role: "moldura do corte",
    frame: ({ width, height }) => `Moldura, ${width} por ${height}`,
    place: ({ width, height, x, y }) =>
      `${width} por ${height} pixels, a ${x} da esquerda e ${y} do topo`,
    rotateLeft: "Girar para a esquerda",
    rotateRight: "Girar para a direita",
    flipHorizontal: "Espelhar na horizontal",
    flipVertical: "Espelhar na vertical",
    proportions: "Proporções",
    free: "Livre",
    original: "Original",
  },

  share: {
    name: "Compartilhar ajustes",
    title: "Compartilhe estes ajustes",
    text: "O link abre o editor com o mesmo visual, para qualquer imagem. A sua nunca vai junto.",
    link: "Link dos ajustes",
    copy: "Copiar link",
    copied: "Link copiado",
    done: "Link copiado para a área de transferência.",
    failed:
      "Não deu para copiar automaticamente. O link está selecionado: copie pelo teclado.",
  },

  export: {
    title: "Exportar",
    format: "Formato",
    animatedGif: "GIF animado",
    thisFrame: (format) => `${format} (este quadro)`,
    plates: "Chapas",
    text: "Texto",
    framesFailed:
      "Alguns quadros não renderizaram. Mude um ajuste para tentar de novo.",
    framesPending: "Para salvar um GIF, espere todos os quadros renderizarem.",
    frameShown: "Salva o quadro que está na tela.",

    moreInks: (inks) => `e mais ${inks}`,
    platesIn: "Chapas em",
    inBlack: "Preto",
    inInk: "Cor",
    files: "Arquivos",
    paperPlate: (color) => `Incluir a chapa da cor mais clara (${color})`,

    size: "Tamanho",
    sizeName: (factor, { width, height }, dpi, suggested) =>
      `${factor}x, ${width} por ${height} pixels${dpi === null ? "" : `, ${dpi} pontos por polegada`}${suggested ? ", sugerido" : ""}`,
    suggested: "Sugerido",

    fileName: "Nome do arquivo",
    savedAs: (extension) => `, salvo como .${extension}`,

    about: {
      gif: (frames, size) => `${frames} quadros de ${size} px.`,
      plates: (files, part, black) =>
        `Um ZIP com um ${files.toUpperCase()} por ${PARTS[part][0]}${black ? ", preto onde ela imprime," : ""} e a imagem que elas formam juntas, tudo em registro.`,
      svg: (part) =>
        `Um arquivo vetorial com uma camada por ${PARTS[part][0]}.`,
      png: "PNG sem perdas.",
      text: (columns, rows) =>
        `Os caracteres como texto puro, ${columns} por linha e ${rows} ${rows === 1 ? "linha" : "linhas"}, para uma fonte monoespaçada.`,
      textLeaves: {
        mono: "",
        palette:
          "As cores ficam de fora: cada caractere é escolhido só pelo brilho.",
        cmyk: "Cada tinta tem os caracteres numa grade própria. O texto usa uma só, com os caracteres escolhidos pelo brilho.",
        rgb: "Cada luz tem os caracteres numa grade própria. O texto usa uma só, com os caracteres escolhidos pelo brilho.",
      },
      outlines:
        "Os pontos da retícula são desenhados com contorno liso, nítido em qualquer tamanho.",
      squares:
        "Cada pixel é desenhado como um quadrado, nítido em qualquer tamanho.",
      heavy:
        "Uma imagem deste tamanho dá um arquivo pesado. Com um tamanho de saída menor, ele fica mais leve.",
      crisp: "Ampliado sem suavizar: cada pixel continua um bloco nítido.",
      platesInRegister:
        "O fora de registro não entra: a máquina já desloca as tintas por conta própria.",
      layersInRegister: (part) =>
        `As ${PARTS[part][1]} estão em registro: o fora de registro não entra.`,
      tooLarge: (factors, gif) =>
        `×${factors.join(", ×")} ${factors.length > 1 ? "são grandes" : "é grande"} demais ${gif ? "para um GIF tão longo" : "para os navegadores desenharem"}.`,
      opensAt: (size) => `Abre com ${size}.`,
      lowDpi: (least) =>
        `Abaixo de ${least} DPI, a impressora pode suavizar as bordas dos pixels.`,
    },

    copy: "Copiar",
    copied: "Imagem copiada. Cole onde quiser.",
    textCopied: "Texto copiado. Cole onde a fonte for monoespaçada.",
    save: {
      gif: "Salvar GIF",
      png: "Salvar PNG",
      svg: "Salvar SVG",
      plates: "Salvar chapas",
      txt: "Salvar texto",
    },
    saveSize: ({ width, height }) => `, ${width} por ${height} pixels`,
    saving: "Salvando…",
    renderFailed: "A renderização falhou",
    rendering: "Renderizando…",

    failed: {
      file: "O navegador não conseguiu gravar este arquivo. Diminua o tamanho de saída e tente de novo.",
      image: ({ width, height }) =>
        `O navegador não conseguiu criar uma imagem de ${width} × ${height}. Escolha um tamanho menor.`,
      colors:
        "Estes quadros usam mais de 256 cores, o máximo que cabe num GIF.",
      unsupported:
        "Este navegador não consegue gravar esses arquivos. Salve um PNG ou tente em um navegador atual.",
      copy: "O navegador não conseguiu copiar a imagem. Salve o arquivo ou escolha um tamanho menor.",
      copyText: "O navegador não conseguiu copiar o texto. Salve o arquivo.",
    },
  },

  help: {
    topics: [
      {
        title: "Tamanho de saída",
        body: "O dithering é feito neste tamanho, com um ponto por pixel. Um tamanho menor dá pontos maiores. Exportar amplia o resultado sem borrar.",
      },
      {
        title: "Estilos",
        body: `Um clique aplica um visual pronto, com um tamanho próprio. Salvar estilo guarda os seus ajustes neste navegador, até ${MAX_SAVED_PRESETS} estilos. Abra, solte ou cole outra imagem e os ajustes são mantidos.`,
      },
      {
        title: "Difusão de erro",
        body: "Quanto do erro de arredondamento de cada pixel passa para os vizinhos. Valores baixos dão áreas mais chapadas, com menos pontos soltos.",
      },
      {
        title: "Contraste e níveis",
        body: "São os filtros que mais transformam o dithering, mesmo em doses pequenas. Gama clareia ou escurece os meios-tons. Em Mais filtros, Ponto preto e Ponto branco escolhem os tons que viram preto e branco puros.",
      },
      {
        title: "Impressão",
        body: "Tamanho de impressão, em Tamanho, dá à imagem uma largura no papel, e os arquivos saem com ela. Um SVG mantém os pontos da retícula nítidos em qualquer tamanho. O formato Chapas salva um arquivo por tinta, em preto para fotolito ou cada um na sua cor.",
      },
      {
        title: "GIFs animados",
        body: "Bayer e Ruído azul ficam estáveis de um quadro para outro, enquanto a difusão de erro cintila. Exportar salva a animação, ou o quadro da tela em PNG.",
      },
    ],

    everywhere: "Atalhos",
    onSlider: "Em um controle deslizante",
    onImage: "Na imagem",
    does: {
      undo: "Desfazer",
      redo: "Refazer",
      export: "Exportar",
      open: "Abrir uma imagem",
      panel: "Mostrar ou esconder o painel",
      original: "Ver o original",
      type: "Digitar um valor",
      reset: "Voltar ao padrão",
      move: "Mover",
      zoom: "Zoom",
      fit: "Ajustar à tela",
      zooms: "1:1, 2×, 4×, 8×",
      split: "Mover a divisão",
      step: "Mudar de quadro",
      play: "Reproduzir ou pausar",
    },
    keys: {
      original: "Segure Espaço",
      type: "Enter ou um número",
      reset: "Duplo clique",
      move: "Arraste, ou setas",
      zoom: "Role, + ou −",
      split: "[ ou ]",
      step: ", ou .",
    },
    read: {
      command: "Command",
      control: "Control",
      shift: "Shift",
      backslash: "barra invertida",
      zoom: "Role, mais ou menos",
      split: "Abre ou fecha colchetes",
      step: "Vírgula ou ponto",
    },

    feedback:
      "Achou um erro ou tem uma ideia? Conte no GitHub. O relato leva os seus ajustes e a versão do navegador, nunca a sua imagem.",
    bug: "Relatar um erro",
    idea: "Sugerir um recurso",
    newTab: "(abre em outra aba)",
  },
};

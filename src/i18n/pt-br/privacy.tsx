import {
  Code,
  CookieSettings,
  ExternalLink,
  List,
  P,
} from "@/components/privacy/prose";
import type { PrivacyTexts } from "@/i18n/en/privacy";
import { QUESTION_URL } from "@/lib/feedback";
import { siteConfig } from "@/lib/site-config";

export const PRIVACY: PrivacyTexts = {
  title: "Privacidade",
  description:
    "O PixelSynth processa as suas imagens no navegador e nunca as envia. Veja o que o site registra, os cookies que ele pede e o que fica no seu dispositivo.",
  heading: "As suas imagens ficam no seu dispositivo",
  updated: "Atualizada em",
  contents: "Nesta página",
  glance: { id: "em-resumo", title: "Em resumo" },
  glanceRows: [
    ["As suas imagens", "Só nesta aba, no seu dispositivo"],
    ["Contagem de visitas", "Vercel, sem cookies"],
    ["Cookies de estatísticas", "Google, só se você aceitar"],
    ["Estilos e paleta salvos", "Armazenamento local deste navegador"],
  ],
  card: {
    title: "As suas imagens ficam no seu dispositivo",
    text: "O que o site registra e o que fica guardado no seu navegador.",
    alt: "Um carro coberto sob um poste de luz, com dithering em 1-bit",
  },
  sections: {
    images: {
      id: "suas-imagens",
      title: "As suas imagens",
      body: (
        <P>
          Toda imagem é processada no navegador, por código que roda no seu
          dispositivo. Imagens, quadros de animações e arquivos exportados nunca
          são enviados: o editor não tem um servidor que os receba. Salvar um
          arquivo ou copiar uma imagem também acontece no seu dispositivo, e
          fechar a aba descarta a imagem e as edições.
        </P>
      ),
    },
    visits: {
      id: "contagem-de-visitas",
      title: "Contagem de visitas",
      body: (
        <>
          <P>
            O PixelSynth fica hospedado na Vercel, que conta as páginas vistas
            em cada visita com o Vercel Web Analytics. Ele não usa cookies:
            distingue os visitantes por um hash de cada requisição, que muda
            todos os dias. Por isso uma visita não pode ser seguida de um dia
            para o outro nem de um site para outro, e as contagens só aparecem
            como totais.{" "}
            <ExternalLink
              locale="pt-br"
              href="https://vercel.com/docs/analytics/privacy-policy"
            >
              Como funciona o Vercel Web Analytics (em inglês)
            </ExternalLink>
            .
          </P>
          <P>
            Como qualquer hospedagem, a Vercel também recebe cada requisição,
            com o seu endereço IP e dados do navegador, para entregar as páginas
            e mantê-las seguras.
          </P>
        </>
      ),
    },
    analytics: {
      id: "google-analytics",
      title: "Google Analytics",
      body: (
        <>
          <P>
            Se você aceitar, o site também carrega o Google Analytics, e o
            Google grava os cookies <Code>_ga</Code> para contar as visitas e
            saber quais páginas são usadas. Além das páginas vistas e do que o
            Google Analytics mede por conta própria, como cliques em links para
            outros sites, ele recebe alguns eventos do editor:
          </P>
          <List
            items={[
              "uma imagem aberta: de um arquivo, colada, de exemplo ou da galeria, e se ela é animada",
              "um arquivo salvo: o formato (PNG, GIF, SVG, chapas ou texto) e a escala, ou por que não deu certo",
              "uma imagem copiada, e em que escala",
              "um estilo aplicado: qual dos que vêm no editor ou, se for um dos seus, só a palavra “saved”",
              "um link de compartilhamento copiado",
            ]}
          />
          <P>
            Eles descrevem o que foi feito, nunca a imagem: nada de pixels, de
            nomes de arquivo ou de cores, nem os nomes dos seus estilos. O
            armazenamento e a personalização de anúncios ficam desligados.
          </P>
          <P>
            Se você recusar, o Google Analytics nunca é carregado. Recusar leva
            um clique, o mesmo que aceitar.{" "}
            <ExternalLink
              locale="pt-br"
              href="https://policies.google.com/technologies/partner-sites?hl=pt-BR"
            >
              Como o Google usa esses dados
            </ExternalLink>
            .
          </P>
        </>
      ),
    },
    choice: {
      id: "mudar-de-ideia",
      title: "Mudar de ideia",
      body: (
        <P>
          Use <CookieSettings locale="pt-br" />, aqui ou no rodapé de qualquer
          página, menos a do editor, para abrir o aviso de novo. Recusar depois
          de ter aceitado desliga o Google Analytics e apaga os cookies{" "}
          <Code>_ga</Code> dele neste site. Limpar os dados do site no navegador
          também apaga a sua escolha, e o aviso volta a perguntar.
        </P>
      ),
    },
    storage: {
      id: "o-que-fica-no-navegador",
      title: "O que fica no seu navegador",
      body: (
        <P>
          Três coisas ficam no armazenamento local deste navegador, no seu
          dispositivo, e nunca são enviadas a lugar nenhum: a sua escolha sobre
          os cookies, os estilos que você salva (os ajustes, com os caracteres
          ou o texto que você digitou) e a sua paleta personalizada. Limpar os
          dados do site apaga as três.
        </P>
      ),
    },
    sharing: {
      id: "links-de-compartilhamento",
      title: "Links de compartilhamento",
      body: (
        <P>
          Um link de compartilhamento leva os seus ajustes no endereço, depois
          de <Code>?s=</Code>, e nunca a sua imagem. Os ajustes incluem o que
          você digita neles: os caracteres ou o texto de um estilo ASCII. Quem
          receber o link pode ler tudo isso e, quando ele é aberto, o endereço
          entra na contagem de visitas com os ajustes. Um estilo aberto na
          página inicial vai para o editor do mesmo jeito, com as palavras que
          você digitou lá.
        </P>
      ),
    },
    others: {
      id: "outros-sites",
      title: "Outros sites",
      body: (
        <P>
          Fora o Google Analytics, quando você aceita, nada nestas páginas é
          carregado de outro site: as fontes, as imagens e o editor vêm todos de
          pixelsynth.art. Links para o GitHub e outros sites levam a serviços
          com políticas de privacidade próprias. “Relatar um erro”, na ajuda do
          editor, abre o formulário do GitHub já preenchido com os seus ajustes,
          o tamanho da imagem e a versão do navegador: nunca com a imagem, o
          nome dela, as suas cores ou o que você digitou.
        </P>
      ),
    },
    contact: {
      id: "contato",
      title: "Contato",
      body: (
        <P>
          O PixelSynth é um projeto independente de{" "}
          <ExternalLink locale="pt-br" href={siteConfig.links.github}>
            {siteConfig.creator}
          </ExternalLink>
          . Dúvidas sobre privacidade?{" "}
          <ExternalLink locale="pt-br" href={QUESTION_URL}>
            Pergunte no GitHub
          </ExternalLink>
          , nas discussões públicas do projeto. Quando esta página muda, a data
          lá em cima muda junto.
        </P>
      ),
    },
  },
};

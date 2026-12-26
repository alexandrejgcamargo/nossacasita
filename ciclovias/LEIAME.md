# Ciclovias do Plano Piloto

Mapa de ciclovias do Plano Piloto e de 10 km em volta, com satélite, caminhos e links para fotos de rua.

- `index.html`: a página do mapa.
- `dados/dados.js`: cópia das ciclovias, dos bicicletários, das oficinas e das quadras.
- `dados/ruas.json`: rede de ruas e ciclovias, compactada, usada para pintar as ruas e traçar caminhos.
- `rotas.js`: traça os caminhos no próprio aparelho.
- `ferramentas/ruas.mjs`: monta a rede e classifica as ruas pela velocidade.
- `ferramentas/regras.mjs`: área coberta e regras de classificação.
- `ferramentas/avisos.mjs`: calcula cruzamentos com vias movimentadas e pontos em que a ciclovia para.
- `ferramentas/passeios.mjs`: passeios sugeridos. Depois de pedalar um trajeto inteiro, ponha a data em `testado`.
- `imagens/`: ilustrações da capa, da ajuda e do aviso de distância.
- `ferramentas/atualizar.mjs`: baixa os dados do OpenStreetMap e refaz a cópia.
- `icone.svg` e `fontes/`: ícone e letras da página (Urbanist e Reddit Sans, licença OFL).
- `sw.js`: impede que o mapa tome o lugar da cópia do app da casita para uso sem internet. O `sw.js` da raiz também ignora `/ciclovias/`; mantenha esse trecho ao subir versões novas.

## Atualizar

No GitHub: **Actions > Atualizar ciclovias > Run workflow**. Depois disso, roda sozinho no dia 3 de cada mês. Se o servidor recusar ou responder com poucos dados, a cópia anterior fica como está.

## Ruas e caminhos

- Rosa-claro: limite de até 40 km/h, ou rua comum sem limite informado. Rosa mais escuro: acima de 40, ou avenida sem limite informado.
- O caminho respeita mão única, nunca usa via de 80 km/h ou mais e não usa rua com acesso privado ou proibida para bicicletas no OpenStreetMap.
- Os pesos de "Mais ciclovia", "Mais curto" e "Até 40 km/h" ficam em `PESO`, no começo de `rotas.js`.
- Da rua para a ciclovia, a passagem é suposta quando a esquina fica a até 30 m. Guias, grades e degraus não aparecem nos dados.
- O tempo usa 12 km/h.

## Subidas, Eixão do Lazer, seguir e relatar

- **Subidas**: `ferramentas/relevo.mjs` lê a altitude de cada nó nos Mapzen Terrain Tiles (dados SRTM, cerca de 30 m de resolução) e grava em `ruas.json`. O resumo do caminho mostra a subida somada, já suavizada, e o perfil. É aproximação: serve para comparar caminhos, não para medir ladeira curta. Se o relevo falhar na atualização, o mapa segue sem ele.
- **Eixão do Lazer**: o Eixo Rodoviário entra na rede como classe 5 e só é usado quando a pessoa liga a opção. Ela já vem ligada aos domingos, das 6h às 18h. Dias e horário vêm de notícia da Agência Brasília (2025), sem número de norma: se mudarem, ajuste em `index.html`. Feriado não é detectado: a pessoa liga à mão.
- **Seguir**: usa a localização do aparelho, mostra quanto falta, avisa e vibra perto de cruzamento ou interrupção marcados no caminho e refaz o trajeto quando a pessoa sai dele. Não dá instrução de curva. Só funciona com a página aberta e dentro da área.
- **Relatar**: erro de mapa abre nota no OpenStreetMap; problema na rua copia o local e abre o Participa DF (ouvidoria do GDF). O site não guarda relato nenhum.

## Autopropelido, comparação, estações, luz, app, primeira visita e voz

- **Autopropelido**: quarto tipo de caminho. Usa os pesos de "Até 40 km/h" e ainda foge de piso ruim (etiquetas `surface` e `smoothness`) e de ladeira acima de 4%. Não verifica a regra de circulação desses veículos, que é do órgão de trânsito.
- **Comparação**: ao traçar, a página calcula os quatro tipos e mostra tempo e subida em cada botão; os outros caminhos aparecem em linha clara por baixo do escolhido.
- **Estações**: metrô (`railway=station` com `station=subway`) e terminais de ônibus com nome. O OpenStreetMap não separa aqui o que é BRT. A regra de bicicleta no metrô vem de notícia da Agência Brasília de 4/8/2024, sem número de regulamento: se mudar, ajuste `METRO` em `index.html`.
- **Luz**: na Legenda, "Trechos sem luz" destaca as ciclovias com `lit=no`. Poucos trechos têm essa etiqueta; o texto diz quantos. O resumo do caminho soma os metros sem iluminação.
- **App**: `manifest.webmanifest` e `sw.js` deixam instalar e abrir sem internet. O `sw.js` guarda a página, os dados e os blocos do mapa de base já vistos (até 700). A imagem de satélite não é guardada. Para forçar a troca de tudo, mude o número em `PAGINA` no `sw.js`.
- **Primeira visita**: três passos, guardados em `ciclovias-visto` no aparelho. "Como usar", na Legenda, repete.
- **Voz**: no modo Seguir, os avisos são falados pela voz do próprio aparelho (`speechSynthesis`). O botão "Voz" desliga.

## Avisos e passeios

Tudo é calculado do OpenStreetMap a cada atualização, e ninguém conferiu na rua. Via movimentada é a classificada como `motorway`, `trunk`, `primary` ou `secondary`. As que não têm semáforo no OpenStreetMap podem ter na rua, e o contrário também. Se o caminho de um passeio sumir ou mudar muito de tamanho, ele sai da lista e o registro da atualização avisa.

Os lugares salvos ficam só no aparelho de quem usa (`localStorage`).

## Busca

Enquanto a pessoa digita, a página mostra na hora as quadras e os lugares guardados em `dados/dados.js` e, depois de uma pausa de quase meio segundo e a partir de três letras, sugestões do Photon (komoot), que também usa dados do OpenStreetMap e aceita busca por trecho de nome. O servidor público do Photon é de demonstração: sem garantia de funcionamento e só para uso ocasional. Se ele não responder, a página fica um minuto sem pedir e segue só com a lista local. Para desligar, troque `SUGESTOES` para `false`. Ao tocar em **Buscar**, consulta o Nominatim, serviço público do OpenStreetMap: no máximo um pedido por segundo e sem sugestões a cada letra, como pede a política de uso. O texto buscado vai para esse serviço. Para desligar a consulta, troque `BUSCA_EXTERNA` para `false` em `index.html`.

## Aparência

A página segue o estilo Encaixe: blocos chapados que partilham arestas, sem contorno, raio ou sombra. As cores ficam no começo do `<style>`; as das vias e dos símbolos, nas constantes `VIA` e `SOLIDO`. No trecho dividido com pedestres, o miolo da faixa troca de cor.

### Botões e linha do caminho

Regra das cores: tudo o que se toca tem cor própria; papel e cinza ficam para texto. Escolha em grupo: rosa pálido solto, azul escolhido. Chave de ligar e desligar diz o estado no próprio texto. Linha de lista é da cor de link e termina em "›". Fechar é sempre o bloco de tinta com o X.

O caminho é uma linha fina de borda escura (`fio` em `index.html`), com a cor do tipo de via: azul-céu em ciclovia, branco em rua até 40 km/h, magenta em via acima de 40, amarelo no Eixão. Setas mostram o sentido. Os outros tipos de caminho aparecem pontilhados. No modo Seguir, o trecho já percorrido fica cinza.

### Faixas de pedestre, caminhos salvos e créditos

- **Faixas de pedestre**: `highway=crossing` do OpenStreetMap, menos as marcadas como sem pintura. Verde quando há semáforo. Aparecem a partir da aproximação 14,5.
- **Caminhos salvos**: guardados em `ciclovias-caminhos`, só no aparelho. Quem partiu de "Onde estou" salva só a chegada.
- **Créditos**: saíram do rodapé e ficam na Legenda. Não apague: OpenStreetMap, OpenFreeMap e Esri exigem o crédito ao alcance de quem usa o mapa.

### Apoio, atalhos, bateria e uso sem internet
- **Apoio**: bebedouros, banheiros e pontos de conserto ou calibragem entram pela consulta mensal (`regras.mjs`, função `ponto`); ficam de fora os de acesso restrito. O botão Apoio mostra ou oculta cada tipo e leva ao mais perto do centro da tela. O OpenStreetMap tem poucos desses pontos em Brasília, e ninguém conferiu se funcionam.
- **Casa, trabalho e volta**: em qualquer ponto, "Casa ou trabalho" marca o lugar. Em Salvos e na pergunta "Para onde você vai?" aparecem os atalhos, que traçam a partir de onde a pessoa está. "Voltar por onde vim" leva ao começo do último caminho traçado; esse ponto fica guardado só no aparelho (`ciclovias-ultimo`).
- **Voz**: quem segue um caminho também ouve aviso de faixa de pedestres a 80 m, além de cruzamento e fim de ciclovia. O botão "Silenciar a voz" cala a fala; a vibração continua.
- **Velocidade e autonomia**: a conta de tempo usa a velocidade escolhida (uma para bicicleta, outra para autopropelido; padrão 12 km/h). No perfil autopropelido, quem informa a autonomia vê a parte dela que o caminho pede. Cada metro de subida conta como 25 m no plano (`SUBIDA`): é conta nossa, para 100 kg e 13,5 Wh por km, sem fonte oficial.
- **Sem internet**: em Legenda, "Usar sem internet" baixa o mapa de base de um bairro (OpenFreeMap, até o nível 14, mais letras e ícones) para a gaveta `ciclovias-baixado-v1`, que o `sw.js` não apara. O endereço dos blocos muda a cada semana; sem rede, o `sw.js` serve o mesmo bloco da versão guardada. Satélite não é guardado: sem rede, o mapa abre no fundo desenhado.

### Tela de seguir, curvas, faixas e feriados
- **Seguir em tela cheia**: o mapa ocupa a tela; em cima, seta e distância da próxima curva; embaixo, o que falta. Arrastar e pinçar funcionam, tocar no mapa não faz nada. "Segure para sair" e o botão da voz só agem com o dedo parado neles por 1,2 segundo (`segura`).
- **Curvas**: `ruas.json` guarda o nome da rua de cada trecho (`nm` e `r`). `curvas()` olha as esquinas do caminho e marca as que mudam a direção em 40 graus ou mais; desvio curto para um lado e logo para o outro é ignorado. A voz fala a 120 m e de novo em cima da curva. Não há tratamento próprio para rotatória.
- **Faixas de pedestre**: placa amarela (verde com semáforo), visível a partir do nível 13,5. As que ficam sobre o caminho traçado aparecem maiores e entram na contagem do resumo.
- **Feriados do Eixão**: `FERIADOS` traz os de 2027, tirados de lista do Metrópoles de 24/12/2026 (a portaria do GDF ainda não tinha saído). Carnaval e Corpus Christi ficaram de fora de propósito. O funcionamento "aos domingos e feriados, das 6h às 18h" está no art. 3º do Plano de Uso e Ocupação do Eixão do Lazer, do DER-DF. Atualize a lista a cada ano.
- **Cores vizinhas**: botões que se encostam, lado a lado ou um sobre o outro, nunca têm a mesma cor. Uma faixa escura separa o menu de baixo da ficha. O tipo de caminho escolhido leva "✓" além do azul.

### Avatares, distância da semana e layout do caminho
- **Fundo**: o mapa abre no modo desenhado. O satélite só volta para quem tocar no botão de troca (chave `ciclovias-fundo2`).
- **Quem usa**: na primeira visita, a pessoa escolhe o avatar (`QUEM`) ou entra como visitante. A escolha fica no aparelho (`ciclovias-quem`).
- **Distância**: com o Seguir ligado, o mapa soma o que foi percorrido (sinal com erro de até 40 m, passos de 4 a 250 m, até 50 km/h) na semana de segunda a domingo (`ciclovias-km`). Não há servidor: cada aparelho guarda a do dono. "Enviar minha semana", em Salvos > Distância da semana, gera um link `?km=` que leva os números para o outro aparelho. Na primeira abertura da semana aparece o resumo da anterior.
- **Imagens**: `imagens/avatar-xan.webp`, `imagens/avatar-isa.webp` e `imagens/autopropelido.webp` substituem os desenhos provisórios assim que existirem; não é preciso mexer no código.
- **Tipos de trajeto**: uma linha por tipo, com tempo, distância e subida; o botão Seguir ocupa a largura toda.

## Licenças

- Dados: © colaboradores do OpenStreetMap, ODbL. Mantenha o crédito visível no mapa. A cópia em `dados/` segue a mesma licença.
- Cópia inicial: dados do OpenStreetMap de 23/12/2026, extraídos do arquivo público do CicloMapa e reclassificados com as regras deste projeto.
- MapLibre GL JS: ver `lib/LICENCA-maplibre.txt`.
- Satélite: imagem da Esri. Para divulgar o mapa, confira os termos e use uma conta própria.

## Seguir: cartão do próximo passo

Com o Seguir ligado, o mapa aproxima um pouco (zoom 17,2 na primeira posição; depois vale o zoom que a pessoa escolher com a pinça) e o canto de cima à direita mostra o próximo passo: sinal, distância e o que fazer. O próximo passo é o que vier primeiro no caminho, curva ou aviso (cruzamento, faixa de pedestres, fim de ciclovia); a faixa azul embaixo do cartão diz o que vem depois. "Pare e olhe" aparece nos cruzamentos sem semáforo informado no OpenStreetMap; o dado não foi conferido na rua.

Segurar o dedo no mapa durante o Seguir abre só o balão "Ver a rua aqui" (Street View em outra aba), sem mexer no caminho. Sair do Seguir continua sendo apenas pelo botão de segurar 1,2 s. Os avatares e o autopropelido vêm de `imagens/avatar-xan.webp`, `avatar-isa.webp` e `autopropelido.webp` (ilustrações geradas por Xan; no avatar do Xan o capacete foi trocado para branco e os dois ganharam fundo de cor). Se um arquivo faltar, entra o desenho reserva do código (`BONECO`, `MOTO`).

O mapa acompanha a posição a cada sinal do GPS, com zoom mínimo de 17. Se a pessoa arrastar ou usar a pinça, o mapa fica onde ela deixou por 8 s e depois volta a acompanhar.

Por padrão o mapa gira para o rumo do caminho logo à frente (dos 4 aos 38 m adiante na linha, não a bússola do aparelho), com o marcador mais embaixo para sobrar mapa adiante. O botão do canto de cima à esquerda alterna entre "Mapa gira" e "Norte travado"; a escolha fica em `ciclovias-norte`. Ao sair do Seguir o mapa volta ao norte.

## Modo foco e simulação

O modo foco (`body.foco`, guardado em `ciclovias-foco`) usa o fundo escuro e deixa na tela só o que serve para ir de um lugar a outro: some a fileira de bairros, o menu fica com Caminho, Salvos e Mais, o resumo do caminho vira três frases e os tipos de trajeto e botões secundários ficam atrás de "Mais opções". No mapa, somem os pontos de apoio e as faixas de pedestre fora do caminho; no Seguir, some a linha "Depois". Liga sozinho ao escolher uma pessoa marcada com `foco:true` em `QUEM` e desliga ao escolher outra; também há o botão na Legenda e em Mais. Os créditos das fontes continuam em Mais, Legenda.

"Simular trajeto" faz o marcador percorrer a linha do caminho (20 m a cada 0,4 s) com a mesma tela do Seguir, sem GPS, sem voz e sem registrar distância. O botão "Ver a rua deste ponto" abre o Street View em outra aba, já virado para o rumo do caminho; a simulação para enquanto a aba do mapa está escondida. O Street View não é embutido na página: os termos da Google Maps Platform (3.2.3(e)) não permitem o conteúdo deles junto de mapa que não seja Google.

Na simulação pode aparecer uma janelinha com a foto da rua do Mapillary (fotos de voluntários, CC BY-SA, com crédito e link na legenda da foto). Ela só liga com um token de cliente do Mapillary, gratuito, criado em mapillary.com/dashboard/developers: vai na constante `MAPILLARY` do `index.html` ou, só num aparelho, em `localStorage['ciclovias-mapillary']`. Sem token, nada é pedido ao Mapillary e a janelinha não aparece. A busca usa `graph.mapillary.com/images` (raio de 40 m, a cada 60 m de caminho) e escolhe a foto mais alinhada com o rumo; onde não há foto, a janelinha some. Testado só com resposta simulada.

## Tela inicial, voz no modo foco e progresso no caminho

Ao abrir, se há casa, trabalho, "voltar por onde vim" ou caminhos salvos, a ficha "Para onde?" os oferece a um toque (`inicio()`); sem nada guardado, o mapa abre limpo. No modo foco a voz fala só na hora da curva e nos cruzamentos e fins de ciclovia; o aviso antecipado de curva e o de faixa de pedestres ficam de fora (o cartão continua mostrando). A simulação não vibra.

O progresso no caminho (`passo`) procura primeiro perto de onde a pessoa já estava na linha (60 m atrás a 350 m adiante) e só olha a linha inteira se ela não estiver ali. Antes valia o ponto mais próximo da linha toda, e num caminho de ida e volta pela mesma rua a posição pulava de um sentido para o outro e podia dar "Você chegou" na partida.

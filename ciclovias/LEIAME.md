# Ciclovias do Plano Piloto

Mapa de ciclovias de Asa Norte, Asa Sul e Sudoeste, com satélite e links para fotos de rua.

- `index.html`: a página do mapa.
- `dados/dados.js`: cópia das ciclovias, dos bicicletários, das oficinas e das quadras.
- `ferramentas/regras.mjs`: área coberta e regras de classificação.
- `ferramentas/avisos.mjs`: calcula cruzamentos com vias movimentadas e pontos em que a ciclovia para.
- `ferramentas/passeios.mjs`: passeios sugeridos. Depois de pedalar um trajeto inteiro, ponha a data em `testado`.
- `imagens/`: ilustrações da capa, da ajuda e do aviso de distância.
- `ferramentas/atualizar.mjs`: baixa os dados do OpenStreetMap e refaz a cópia.
- `icone.svg` e `fontes/`: ícone e letras da página (Urbanist e Reddit Sans, licença OFL).
- `sw.js`: impede que o mapa tome o lugar da cópia do app da casita para uso sem internet. O `sw.js` da raiz também ignora `/ciclovias/`; mantenha esse trecho ao subir versões novas.

## Atualizar

No GitHub: **Actions > Atualizar ciclovias > Run workflow**. Depois disso, roda sozinho no dia 3 de cada mês. Se o servidor recusar ou responder com poucos dados, a cópia anterior fica como está.

## Avisos e passeios

Tudo é calculado do OpenStreetMap a cada atualização, e ninguém conferiu na rua. Via movimentada é a classificada como `motorway`, `trunk`, `primary` ou `secondary`. As que não têm semáforo no OpenStreetMap podem ter na rua, e o contrário também. Se o caminho de um passeio sumir ou mudar muito de tamanho, ele sai da lista e o registro da atualização avisa.

Os lugares salvos ficam só no aparelho de quem usa (`localStorage`).

## Busca

Enquanto a pessoa digita, a página procura só nas quadras e nos lugares guardados em `dados/dados.js`. Ao tocar em **Buscar**, consulta o Nominatim, serviço público do OpenStreetMap: no máximo um pedido por segundo e sem sugestões a cada letra, como pede a política de uso. O texto buscado vai para esse serviço. Para desligar a consulta, troque `BUSCA_EXTERNA` para `false` em `index.html`.

## Aparência

A página segue o estilo Encaixe: blocos chapados que partilham arestas, sem contorno, raio ou sombra. As cores ficam no começo do `<style>`; as das vias e dos símbolos, nas constantes `VIA` e `SOLIDO`. No trecho dividido com pedestres, o miolo da faixa troca de cor.

## Licenças

- Dados: © colaboradores do OpenStreetMap, ODbL. Mantenha o crédito visível no mapa. A cópia em `dados/` segue a mesma licença.
- Cópia inicial: dados do OpenStreetMap de 23/12/2026, extraídos do arquivo público do CicloMapa e reclassificados com as regras deste projeto.
- MapLibre GL JS: ver `lib/LICENCA-maplibre.txt`.
- Satélite: imagem da Esri. Para divulgar o mapa, confira os termos e use uma conta própria.

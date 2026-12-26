# Ciclovias do Plano Piloto

Mapa de ciclovias de Asa Norte, Asa Sul e Sudoeste, com satélite e links para fotos de rua.

- `index.html`: a página do mapa.
- `dados/dados.js`: cópia das ciclovias, dos bicicletários, das oficinas e das quadras.
- `ferramentas/regras.mjs`: área coberta e regras de classificação.
- `ferramentas/atualizar.mjs`: baixa os dados do OpenStreetMap e refaz a cópia.
- `sw.js`: impede que o mapa tome o lugar da cópia do app da casita para uso sem internet. O `sw.js` da raiz também ignora `/ciclovias/`; mantenha esse trecho ao subir versões novas.

## Atualizar

No GitHub: **Actions > Atualizar ciclovias > Run workflow**. Depois disso, roda sozinho no dia 3 de cada mês. Se o servidor recusar ou responder com poucos dados, a cópia anterior fica como está.

## Licenças

- Dados: © colaboradores do OpenStreetMap, ODbL. Mantenha o crédito visível no mapa. A cópia em `dados/` segue a mesma licença.
- Cópia inicial: dados do OpenStreetMap de 23/12/2026, extraídos do arquivo público do CicloMapa e reclassificados com as regras deste projeto.
- MapLibre GL JS: ver `lib/LICENCA-maplibre.txt`.
- Satélite: imagem da Esri. Para divulgar o mapa, confira os termos e use uma conta própria.

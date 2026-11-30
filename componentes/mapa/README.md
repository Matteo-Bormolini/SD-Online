# Mapa

Mapa grátis, sem chave e sem cadastro: **MapLibre GL** (biblioteca) + **OpenFreeMap** (desenho do mapa).

## O que mostra
- Ponto **Você** (vinho), prestadores (preto) e destaque (vermelho).
- Clicar num ponto seleciona o prestador na lista.
- Sem internet: aparece um aviso e a lista continua funcionando.

## Arquivos
| Arquivo | Para que serve |
|---|---|
| `mapa.js` | `SDMapa.criar(elemento, { centro })` e funções para marcar e selecionar pontos. |
| `mapa.css` | Caixa do mapa, pontos e legenda. |

## Como mudar
- Versão e endereço do mapa: `configuracoes/config.js` → `mapa`.
- Os créditos do mapa no canto **não podem ser removidos** (exigência da licença).

## Situação
✅ pronto · ⬜ a fazer

- ✅ Mapa desenhado de verdade no site publicado (27/11/2026): biblioteca e mapas carregaram em menos de 3 segundos, com os pontos Você, prestador e destaque e os créditos no canto.
- ✅ Usado com prestadores reais em **Encontrar prestadores** (v0.7.9).
- ⬜ Proteção extra da biblioteca do mapa (conferir se o arquivo baixado não foi trocado) — **Ciclo 5**.

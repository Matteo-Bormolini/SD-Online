# Facilidade de uso (comprovada por testes)

O que foi medido, o resultado e como repetir. Feito na v0.9.6 (10/12/2026).
Público: jovem (18 anos), adulto ocupado, adulto com tempo, idoso com pouca tecnologia e idoso experiente.

## Regras do site (valem para toda página nova)
- **Toque:** no celular, todo botão tem **pelo menos 44 × 44 px** (`--toque-minimo`). Nunca menos de 24 px em nenhuma tela.
- **Letra:** texto com **pelo menos 14 px** (`--texto-pequeno`). Só etiquetas curtas (Ligado, Anúncio, UF…) podem ter 12 px (`--texto-etiqueta`). Nada abaixo de 12 px.
  - Exceção anotada: a 2ª linha dos blocos da busca (bairro · km · nota) fica em 13 px para a lista continuar compacta (pedido de 04/12).
- **Erro no formulário:** aparece **ao sair do campo** (CPF, CNPJ, telefone, e-mail), não só no fim.
- **Nomes claros:** o que está escrito no botão é o que o leitor de tela fala; nada de ícone sem nome no celular.
- **Acessibilidade:** 0 problemas no axe-core (regras WCAG 2.2 AA).

## Resultado (17 telas × celular 375 px e computador 1280 px, claro e escuro = 51 medições)
| Medida | Antes | Depois |
|---|---|---|
| Problemas de acessibilidade (axe-core, WCAG 2.2 AA) | 102 | **0** |
| Botões menores que 24 px (todas as telas) | 4 | **0** |
| Botões menores que 44 px no celular | 322 | **0** (só links dentro de frases, que a regra permite) |
| Textos menores que 14 px no celular | 570 de 2.446 | **192** (todos etiquetas de 12 px ou a exceção de 13 px) |
| Textos menores que 12 px | 16 | **0** |
| Campos sem nome / telas com rolagem para o lado / erros de JavaScript | 0 / 0 / 0 | 0 / 0 / 0 |
| Lighthouse (Google) — Início, Suporte, Entrar: acessibilidade · boas práticas · SEO | 100 · 100 · 100 | 100 · 100 · 100 |

## Tarefas principais no celular (feitas por robô, como uma pessoa faria)
| Tarefa | Quem | Toques | Digitar | Resultado |
|---|---|---|---|---|
| Ver os prestadores de um serviço | visitante com conta | 2 | e-mail + senha | cai na busca já em Elétrica ✓ |
| Chamar um prestador no WhatsApp | cliente | 4 | — | WhatsApp abre ✓ |
| Ver os orçamentos recebidos | cliente | 2 | — | orçamento de R$ 850,00 na tela ✓ |
| Responder "Fez orçamento?" | prestador | 1 | — | a pergunta abre sozinha ao entrar ✓ |
| Avaliar um serviço feito | cliente | 4 | — | avaliação enviada ✓ |
| Esqueci a senha | qualquer pessoa | 3 | e-mail | pedido enviado ✓ |

## O que mudou para chegar nisso
- `base.css`: `--toque-minimo` (44 px), `--texto-pequeno` (14 px), `--texto-etiqueta` (12 px); no celular `.btn-pequeno`, `.btn-icone`, botões da barra, olho da senha, setas do carrossel e do calendário, links-título e "link-botão" com 44 px.
- 82 tamanhos de letra de 10–13 px trocados pelos tokens (23 arquivos).
- Cadastro: erro na hora ao sair do campo. Login: "Esqueceu o login?" → **"Não lembra o e-mail?"** (o login é o e-mail).
- Rodapé: "Em breve Google Play" lido igual ao que aparece.

## Como repetir os testes
Scripts no computador de testes do Claude (Chrome + Firebase falso, sem tocar no banco real): auditoria (axe-core 4.14, toque, letras), tarefas e Lighthouse 12. Peça: "rodar a auditoria de facilidade de uso" depois de cada versão grande.

## Limites (o que o robô não mede)
- Não substitui gente de verdade: ainda vale pedir para 1 pessoa de cada perfil (18 anos, ocupada, idosa) fazer as 6 tarefas e anotar onde travou.
- Mapa e Firebase reais não carregam no computador de testes; o site publicado e as regras do banco não foram testados nesta parte.

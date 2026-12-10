# Avaliações

Página onde o cliente avalia o serviço que fez e onde todos veem as avaliações, **separadas por área do serviço**.

## Quem vê
- **Cliente CPF e CNPJ:** avalia os serviços dele e vê as avaliações de todos os prestadores.
- **Prestador:** vê só as avaliações **que recebeu** (nunca as dos concorrentes) e pode responder.
- **Adm:** vê todas e pode excluir (ofensa, dado pessoal ou propaganda).
- Visitante não abre (vai para o login).

## Como funciona
Blocos, de cima para baixo:
1. **Para avaliar** (cliente): serviços que ele confirmou como realizados e ainda não avaliou. Botão **Avaliar** → estrelas (1 a 5), comentário opcional (até 500 letras) e **Mostrar meu nome** (desmarcado = anônima).
2. **Resumo** (prestador): média, total, quantas de cada nota e quantas sem resposta.
3. **Buscar avaliações:** filtros de área, prestador (nome), nota, ordem (mais recentes, maior nota, menor nota), só com comentário, só as minhas (cliente) e só sem resposta (prestador). Botão **Limpar filtros**.
4. **Avaliações por área** (blocos dentro de blocos):
   - **Área** (Elétrica, Hidráulica…), com média e quantidade. Abre e fecha.
   - **Prestador** (dentro da área), com média e link para o perfil. Mostra 3 e um "Ver mais".
   - **Avaliação**: estrelas, mês, comentário, nome (ou "Avaliação anônima") e a resposta do prestador.

Também:
- A avaliação do cliente aparece marcada **"Sua avaliação"**, com **Editar** e **Excluir**.
- Perfil do prestador: **média real**, as **3 mais novas** e "Ver todas" (abre esta página já filtrada).
- Perfil do cliente → **Serviços realizados**: mostra a nota dada ou o link **Avaliar**.
- Botão **Avaliações** na Home do cliente e na do prestador.

## Regras
- Só avalia quem teve o serviço **confirmado** ("prestado"). **1 avaliação por serviço.**
- **Anônima por padrão.** A avaliação **não guarda** quem avaliou nem o orçamento, e a data é **só o mês** → o prestador não descobre quem foi. O nome só aparece se o cliente marcar.
- O prestador responde **1 vez** (pode editar ou apagar a resposta).
- Excluir a conta apaga as avaliações feitas (cliente) ou recebidas (prestador).
- Os filtros funcionam na tela, **sem novas leituras** do banco. Ficam guardados no endereço da página.

## Onde mudar
- Quantas avaliações por prestador antes do "Ver mais", áreas abertas, textos das notas: `avaliacoes.js` → `CONFIG`.
- Tamanho do comentário e da resposta, quantas avaliações a página lê: `firebase/avaliacoes.js` → `LIMITES` **e** `firebase/firestore.rules` (área 90).

## Arquivos
| Arquivo | Para que serve |
|---|---|
| `index.html` | Página em blocos. |
| `avaliacoes.js` | Monta os blocos de cada tipo de conta, filtros, formulário e botões. |
| `avaliacoes.css` | Visual dos blocos (claro e escuro, celular à TV). |
| `firebase/avaliacoes.js` | Ler, avaliar, editar, excluir e responder (banco). |

## Situação
✅ pronto · 🟠 pronto, falta teste real · ⬜ a fazer

- 🟠 Página completa (v0.9.1, US26) — testada só no computador de testes. Regras publicadas (v0.9.2, 01/12); falta testar com contas reais (cliente, prestador e adm).
- 🟠 Fotos do serviço finalizado (v0.9.2): o cliente junta ao confirmar o serviço ou em Serviços realizados — falta teste real.
- 🟠 Filtro por avaliação na busca de prestadores (v0.9.2, média por área) — falta teste real.
- 🟠 v0.9.6 parte 5: botão **Denunciar** em cada avaliação (menos as suas) e tela vazia com saída (Procurar prestador / Divulgar meu trabalho). Testado com banco falso.

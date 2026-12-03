# Encontrar prestadores (menu "Serviços")

O cliente escolhe o tipo de serviço e vê os prestadores daquela área, do mais perto ao mais longe, com um mapa ao lado.

## Quem vê
- Clientes CPF e CNPJ (precisa entrar na conta) e o adm.
- O prestador **nunca** abre esta página (seria ver a concorrência).

## Como funciona
1. Caixas com os tipos de serviço (a mesma lista da Home).
2. Ao clicar: lista de prestadores + mapa (no celular, abaixo).
3. **Filtros:**
   - **Nome** da pessoa ou empresa (sem precisar de acento).
   - **Localização:** até 5, 10, 20 ou 50 km, ou **Minha região** (quem atende você).
   - **Dias:** Seg a Sex ou Sáb e Dom.
   - **Horário de atendimento:** barra com início e fim, de 00:00 a 23:59 (como o filtro de preço das lojas). Aparece quem atende em algum momento desse horário.
   - **Atende emergência.**
   - **Avaliação** (v0.9.2): ★ 3, 4 ou 4,5 ou mais. A média usa só as avaliações deste tipo de serviço.
4. **Botões:** Limpar filtros · Do mais perto · Do mais longe.
5. Ao escolher um prestador: cartão com logo, nome, serviços, **visita técnica**, WhatsApp (ou **Pedir contato**) e **Ver perfil**.
6. Destaque: contorno vermelho e etiqueta. **Não** sobe na lista. Marcado pelo adm na aba Usuários (v0.9.4).
7. **Verificado** (v0.9.4): etiqueta verde dada pelo adm. Prestador **suspenso** pelo adm não aparece.

## Regras
- Dados reais: prestadores da **vitrine** (cartão público). Ponto do cliente = endereço do perfil ou **Usar minha localização atual** (GPS, pede permissão, não é salvo).
- **Atende sua região** (etiqueta verde): o cliente está dentro do raio de atendimento do prestador ou a cidade do perfil do cliente está nas cidades que ele atende. Com o GPS vale só o raio.
- Dias e horário conferem **todas** as faixas de horário do prestador. Quem não informou o horário some quando esses filtros estão em uso.
- Prestador com o botão **Localização** desligado: continua na lista, no fim e sem distância, com "sem localização no mapa". Não aparece no mapa. Some quando o cliente filtra por distância.
- Cliente com o botão **Localização** desligado: lista em ordem alfabética, com aviso; filtro de localização e botões de ordem ficam desligados.
- Filtros e ordem ficam **guardados no endereço da página**: ao voltar do perfil do prestador, tudo continua igual.
- WhatsApp só aparece se o prestador deixar **Mostrar meus contatos** ligado; antes de abrir, **aviso de cobrança** e o contato é **registrado**. Senão, botão **Pedir contato**.
- Os filtros funcionam na tela: **não** fazem novas leituras do banco. As avaliações do tipo de serviço são lidas 1 vez ao escolher o tipo (até 300).
- Nota na lista e no cartão ("★ 4,5 (2)"). Sem avaliação na área: "Sem avaliações" e some quando há nota mínima.

## Onde mudar
- Opções dos filtros (km, textos): `index.html`, bloco `<form class="filtros">`.
- Passo da barra de horário (30 min): `componentes/datahora/datahora.js` → `passoFaixaHoras`.

## Arquivos
| Arquivo | Para que serve |
|---|---|
| `index.html` / `localizar-prestador.css` / `localizar-prestador.js` | Página, visual e regras (dados reais). |
| `componentes/datahora/` | Barra de horário do filtro (`faixaHoras`). |
| `componentes/mapa/` | Mapa (MapLibre + OpenFreeMap, grátis). |

## Situação
✅ pronto · 🟠 pronto, falta teste real · ⬜ a fazer

- ✅ Tela com dados reais, GPS e mapa (testado no site publicado em 27/11/2026).
- ✅ Contato registrado e Pedir contato (testado no site publicado em 25/11/2026).
- 🟠 Filtros, ordem, "Atende sua região" e voltar sem perder os filtros (v0.9.0) — falta testar com contas reais.
- 🟠 Filtro por **avaliação** e nota por área (v0.9.2) — falta testar com contas reais.
- 🟠 Etiquetas **Verificado** e **Destaque** e prestador suspenso fora da busca (v0.9.4) — testado com banco falso; falta regras v0.9.4 e conta real.

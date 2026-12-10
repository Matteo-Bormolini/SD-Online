# Encontrar prestadores (menu "Serviços")

O cliente escolhe o tipo de serviço e vê os prestadores daquela área, do mais perto ao mais longe, com um mapa ao lado.

## Quem vê
- Clientes CPF e CNPJ (precisa entrar na conta) e o adm.
- O prestador **nunca** abre esta página (seria ver a concorrência).

## Como funciona
1. Caixas com os tipos de serviço (a mesma lista da Home).
2. Ao clicar (v0.9.5):
   - **Computador:** grade 2 × 2 — **Filtros | Mapa** (mesma altura) · **Lista | Prestador selecionado** (mesma linha). Mapa e cartão ficam **parados**; só a lista rola (cabem 40+ prestadores).
   - **Celular:** Filtros → Lista → Mapa → Cartão (ao tocar num prestador, a página desce até o mapa).
3. **Filtros:**
   - **Nome** da pessoa ou empresa (sem precisar de acento).
   - **Localização:** até 5, 10, 20 ou 50 km, ou **Minha região** (quem atende você).
   - **Dias:** Seg a Sex ou Sáb e Dom.
   - **Horário de atendimento:** barra com início e fim, de 00:00 a 23:59 (como o filtro de preço das lojas). Aparece quem atende em algum momento desse horário.
   - **Atende emergência.**
   - **Avaliação** (v0.9.2): ★ 3, 4 ou 4,5 ou mais. A média usa só as avaliações deste tipo de serviço.
4. **Botões:** Limpar filtros · Do mais perto · Do mais longe.
5. **Blocos menores** (v0.9.5): logo, nome e 1 linha com bairro · km · nota · "Atende sua região" (cidade some quando é a mesma do cliente). Antes ~107 px por bloco; agora ~58 px.
6. **Marcar e desmarcar** (v0.9.5): 1º clique marca (cartão + mapa no prestador); **2º clique desmarca** (vale também no ponto do mapa). **Limpar filtros** também desmarca. Ao desmarcar, o mapa **volta para o seu ponto**.
7. Cartão do prestador marcado: logo, nome, serviços, **visita técnica**, WhatsApp (ou **Pedir contato**) e **Ver perfil**.
8. **Selos em ícone** no canto superior direito do bloco e do cartão (v0.9.5): **✓ verde** = Verificado · **P vermelho** = Destaque. O nome aparece ao passar o mouse (computador) ou ao tocar (celular). O cliente vê **"Destaque"** (sem "pago"). Quem usa leitor de tela ouve os nomes no próprio bloco.
9. Destaque: contorno vermelho e selo P. **Não** sobe na lista. Marcado pelo adm na aba Usuários (v0.9.4). Prestador **suspenso** pelo adm não aparece.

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

## Velocidade (v0.9.5)
- O mapa (MapLibre, ~270 KB) começa a baixar **ao abrir a página**, junto com o Firebase (antes: só depois da lista chegar).
- Com um tipo no endereço (`?categoria=`), a lista é lida **junto** com o perfil do cliente (antes: um depois do outro).

## Onde mudar
- Opções dos filtros (km, textos): `index.html`, bloco `<form class="filtros">`.
- Altura da lista no computador: `localizar-prestador.css` → `--altura-lista`.
- Nome dos selos: `localizar-prestador.js` → `SELOS` (texto do destaque: `configuracoes/config.js` → `destaque.rotulo`). Visual: `configuracoes/base.css`, seção 7.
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
- 🟠 Selos **Verificado** e **Destaque** e prestador suspenso fora da busca (v0.9.4) — testado com banco falso; falta regras v0.9.4 e conta real.
- 🟠 Grade 2 × 2, blocos menores, marcar/desmarcar, mapa volta para você e selos em ícone (v0.9.5) — testado com banco falso (PC e celular, tema escuro); falta conferir no site publicado.
- 🟠 v0.9.6 parte 5: **lista vazia com saída** (serviços parecidos, Ver todos os tipos, Convidar profissional pelo WhatsApp), "Costuma responder em …" no cartão (quando o adm publicar) e botão **Denunciar** no cartão. Testado com banco falso.

# Pedidos — telas do fluxo "Contato registrado" (v0.8.0)

Carregado **sozinho** por `firebase/pedidos.js` para quem tem conta completa (não precisa colocar `<script>` nas páginas).

| Parte | Quem vê | O que faz |
|---|---|---|
| Aviso de cobrança | Cliente | Antes do WhatsApp: visita técnica, taxa extra, "a S.D não participa da negociação". Repete só depois de 7 dias. |
| Pedir contato | Cliente | Prestador com contatos escondidos: descrição (10–500) + fotos opcionais (até 6). |
| "Chamar mais um prestador?" | Cliente | v0.9.8: sem limite rígido. Até 3 prestadores no mesmo serviço é livre; a partir do 4º, a janela mostra quantos já tem (e quantos responderam) com link para a aba **Serviços**, e pede confirmação. Número em `firebase/pedidos.js → REGRAS.confirmarAPartirDe`. |
| "Você fez orçamento?" | Prestador | Janela ao entrar no site. Não → Encerrados · Sim → formulário · Responder depois. |
| Formulário do orçamento | Prestador | Informativo: valor total*, validade*, visita, visitas, materiais, mão de obra, funcionários, início, duração, observações. |
| Bloco "Em orçamento" | Cliente | Perfil → Serviços. Um bloco por pedido, um cartão por prestador, "Fechei com este" (vale também antes do orçamento: fechou fora do app, só anotação), "Não fechei com nenhum", aviso sutil de 10 dias, lembretes. |
| Confirmar serviço | Cliente | Serviço "concluído" pelo prestador → cliente confirma (+ fotos do serviço finalizado, opcionais até 6) → Serviços realizados. "Serviços concluídos" do prestador sobe +1 no mesmo envio (v0.9.2). |
| Adicionar fotos | Cliente | Serviços realizados → abrir o serviço → "Adicionar fotos" (até completar 6). O prestador vê as fotos no quadro (Prestados). |

## Mudar textos e prazos
- Textos: bloco `1. TEXTOS` de `pedidos.js`.
- Prazos (10 dias, 7 dias, 1 ano, lembretes) e **fotos obrigatórias** (pedido US13 e serviço finalizado US54): bloco `1. CONFIGURAÇÃO` de `firebase/pedidos.js` (+ área 00 das regras do banco).

Arquivos: `pedidos.js`, `pedidos.css` (prefixo `pd-`).

## Situação
✅ pronto · 🟠 pronto, falta teste real · ⬜ a fazer · ⏸️ pago (depois do MVP)

- ✅ Fluxo completo testado no site publicado com contas reais (25/11/2026): 3 e 4 orçamentos, prestador muda o valor, "Fechei com este", concluído → cliente confirma, "Não fechei com nenhum", chamar de novo depois de "Não fiz" e aviso que não repete em 7 dias.
- ✅ Segurança testada no site publicado (25 e 26/11): 24 tentativas de mexer em dados de outra pessoa negadas, avisos falsos negados e valor acima do limite mostra erro sem salvar.
- ✅ Decidido (01/12): "Fechei com este" vale antes do orçamento (anotação).
- 🟠 "Serviços concluídos" +1 ao confirmar (v0.9.2) — regras v0.9.2 publicadas (01/12); falta testar com contas reais.
- 🟠 Fotos do serviço finalizado (v0.9.2) — testado só no computador de testes; falta publicar as regras e testar com contas reais.
- ⏸️ Fotos do serviço finalizado obrigatórias (2) — só com o Storage (pago).
- ⏸️ Fotos do "Pedir contato" obrigatórias (3) — só com o Storage (pago).
- 🟠 v0.9.8: confirmação a partir do 4º prestador no mesmo serviço (WhatsApp e Pedir contato). Testado com banco falso.
- 🟠 v0.9.6 parte 5: `compararOrcamentos()` (tabela lado a lado, Menor valor, Fechei com este por coluna), `etapasPedido()` (linha do tempo), tempo de resposta (`horasResposta`, `SD.tempoResposta`) e `avisarPorWhatsApp()` (Fechei com este, orçamento salvo, Concluído). Testado com banco falso.

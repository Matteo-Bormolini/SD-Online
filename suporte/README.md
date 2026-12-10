# Suporte

Lugar para tirar dúvidas sobre o site e mandar ideias de melhoria.

## Quem vê
- Todos (visitantes e quem tem conta).

## O que tem (v0.8.7: tela enxuta)
- Botões **Dúvidas** e **Sugestões** → escrever e enviar por e-mail (abre o e-mail da pessoa com o texto pronto). A lixeira pede confirmação.
- **Perguntas frequentes** (5): abrem e fecham (sanfona).
- **Dicas de segurança** (3).
- **Fale com a equipe:** e-mails por assunto + **prazo de resposta**.

## Arquivos
| Arquivo | Para que serve |
|---|---|
| `index.html` | Página. Perguntas e dicas são texto direto aqui. |
| `suporte.css` / `suporte.js` | Visual e envio. |

## Como mudar
- Perguntas frequentes e dicas → `index.html` (cada pergunta é um `<details>`).
- **E-mail** → `configuracoes/config.js` → `legal.email` (o mesmo dos Termos e da Privacidade; v0.9.6). Hoje: **sd.online.suporte@gmail.com**. A página mostra 1 cartão "E-mail da S.D".
- Prazo de resposta → `suporte.js`, `PRAZO_RESPOSTA`.

## Visual (v0.9.6)
- Igual às outras páginas: título à esquerda, botões **Dúvidas | Sugestões** no padrão (branco e borda preta; aberto = vinho + sublinhado), **Enviar** = botão principal, **Excluir** = botão de perigo, pop-up com cantos e sombra do padrão. Saiu a cópia de reserva do `base.css` que ficava no `suporte.css`.

## Situação
- ✅ Pronto (US27).
- ⬜ Assistente com inteligência artificial — depois do MVP (US40). O assistente de demonstração saiu na v0.8.7.

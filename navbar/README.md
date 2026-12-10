# Menu do topo (NavBar)

A barra vinho no alto de todas as páginas.

## Quem vê
- Todos. Cada tipo de conta vê só os itens que pode usar.

## O que tem
- Início · Serviços 🔒 (clientes) · Seus Serviços 🔒 (prestador) · Políticas · Suporte. (Sobre nós saiu na v0.8.7.)
- 🔒 = leva ao login se a pessoa ainda não entrou.
- Botão de tema claro/escuro (a escolha fica salva).
- Entrar / Criar conta (visitante) ou Meu perfil / Sair (com conta).
- Abaixo de 1260 px vira o botão de 3 riscos.
- **Celular (até 767 px, v0.9.6):** no máximo 3 botões na barra e nenhum ícone sem nome. Visitante: **Entrar** (com texto) · **Criar conta** · ☰. Com conta: 🔔 · Meu perfil · ☰. O **tema** ("Tema escuro"/"Tema claro") e o **Sair da conta** ficam dentro do menu (itens `.menu-celular`).

## Arquivos
| Arquivo | Para que serve |
|---|---|
| `navbar.js` | Monta a barra, o tema e o menu compacto. |
| `navbar.css` | Visual da barra. |

## Como mudar
- Itens e links → `configuracoes/config.js`. Quem vê cada item → `seguranca/acesso.js`.

## Situação
- ✅ Pronta.
- 🟠 Barra do celular com 3 botões (v0.9.6) — testado com banco falso em 320 e 375 px; falta conferir no site publicado.

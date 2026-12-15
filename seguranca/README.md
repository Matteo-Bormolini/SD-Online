# Segurança e LGPD — quem pode ver o quê

Define o que cada tipo de pessoa pode ver. Regra: **cada um vê só o que precisa.**

## Arquivos
| Arquivo | Para que serve |
|---|---|
| `acesso.js` | Regras usadas pela tela: esconde menus e páginas de quem não pode ver. |
| `permissoes.json` | As mesmas regras em lista (para um servidor próprio no futuro). **Manter igual ao `acesso.js`.** |
| `index.html` | Tabela de consulta das regras. |
| `recuperacao-acesso.md` | Regras de "esqueci a senha / o login". |
| `csp.md` | Lista do que o site pode carregar (proteção contra código malicioso). |
| `seguranca.css` / `seguranca.js` | Estilo e tabela da página `index.html`. |

## Regras principais
- CPF, telefone e endereço completo de clientes **nunca** são públicos.
- Prestador não vê outros prestadores. Cliente não vê outros clientes.
- Prestador vê só a região aproximada do cliente.
- Senha: só *hash* no servidor. Ninguém vê, nem o adm.
- Conta **suspensa** pelo adm (v0.9.4): as regras do banco barram tudo, menos ler o próprio perfil para a tela avisar e sair.
- **v0.9.7 · Hierarquia:** Cliente · Empresa · Prestador · Administrador · **Master** (UID nas regras). Cada adm só faz o que o Master ligou; toda ação do adm fica no **registro** (5 anos); excluir conta, permissões e comandos pedem a **senha de novo**. Guia: [`docs/seguranca-adm.md`](../docs/seguranca-adm.md).
- **v0.9.7 · Sessões:** "Sair dos outros aparelhos" (todos) e "Encerrar sessões" (adm); adm entra de novo a cada 30 dias.
- **v0.9.7 · Abuso:** limites por dia (fotos 40, contatos 30, denúncias 5, avaliações 10), campo-isca no cadastro, fotos conferidas pelo **tipo real**, site não abre dentro de outro site.
- **Página pública:** [`politica-privacidade/seguranca.html`](../politica-privacidade/seguranca.html) ("Segurança na S.D", só o que o site faz de verdade).

## Importante
- **Páginas:** o bloqueio continua na tela (o site é estático no GitHub Pages).
- **Dados:** protegidos pelas regras do banco ([`firebase/firestore.rules`](../firebase/firestore.rules)) desde 11/11/2026.
  Mexer no navegador pode mostrar uma página de adm vazia, mas **não** dá acesso aos dados de ninguém.
  Resultado completo dos testes: [`docs/testes-e-seguranca.md`](../docs/testes-e-seguranca.md).
- **CSP** em todas as páginas desde v0.7.6: [`csp.md`](csp.md).

## LGPD
| Cuidado | Situação |
|---|---|
| Sem cookies e sem rastreadores **hoje** | ✅ (anúncios vão exigir aviso e consentimento — depois do MVP) |
| Autorização clara no cadastro | ✅ v0.9.8: caixa só onde muda algo (CPF: bairro). A caixa "Autorizo exibir" do CNPJ e do Prestador saiu (era gravada e não fazia nada) |
| Botões de privacidade (localização, contatos, dados do CPF) | ✅ Salvos no banco; a busca e os pedidos respeitam · v0.9.8: as regras recusam cartão com WhatsApp ou ponto no mapa com o botão desligado |
| Fotos sem localização escondida (EXIF) | ✅ Redesenhadas antes de salvar · conferir no Ciclo 5 |
| Pedidos encerrados apagados em 1 ano | ✅ O site apaga quando cliente ou prestador entra · apagar sem ninguém entrar = pago |
| Avaliação anônima por padrão | 🟠 v0.9.1: sem quem avaliou, sem o orçamento e só o mês · falta teste real (regras v0.9.1) |
| Ver, corrigir, baixar e apagar meus dados | ✅ Ver, corrigir, **baixar (v0.9.7: Baixar meus dados)** e apagar a conta |
| Política de privacidade e canal de contato | ⬜ Textos no Ciclo 4 ou 5 · revisão final no Ciclo 5 |
| Plano de aviso de vazamento (ANPD) | ✅ v0.9.7: [`docs/seguranca-adm.md`](../docs/seguranca-adm.md), item 8 (sem advogado: decisão do Matteo, 15/12/2026) |
| Registro das ações da administração | ✅ v0.9.7 (coleção `registros`, as regras exigem) |

## Situação
✅ pronto · 🟠 em parte · ⬜ a fazer

- ✅ Regras do banco publicadas (v0.8.6) e testadas no site publicado: 24 tentativas de ler ou mudar dados de outras pessoas negadas (25/11/2026) e avisos falsos negados (26/11).
- ✅ Bloqueio de tentativas no login testado no site publicado (27/11/2026).
- 🟠 **v0.9.7 (11/12/2026):** hierarquia, registro do adm, sessões, limites por dia, tipo real das fotos, denúncias nas regras e Baixar meus dados. Testado com banco falso (50/50) e acessibilidade (axe 0); **falta o teste com as regras reais publicadas**.
- ⬜ **Ciclo 5:** revisão completa (US32–US34) e os itens ⬜ restantes.
- Esta página termina no **Ciclo 5**. O Ciclo 6 (lançamento) não tem itens dela.

## v0.9.7 — funcionários
Perfis novos: `equipe-prestador` e `equipe-cnpj` (login próprio ligado à conta CNPJ por convite). Páginas: `perfil-equipe` (o próprio funcionário) e `convite` (aberta a todos; o convite só funciona com o e-mail convidado). O que cada funcionário faz depende das permissões que o dono liga (`contatos`, `avaliacoes`) e quem confere é o banco (regras, área 01c).


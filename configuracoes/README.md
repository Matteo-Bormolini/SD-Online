# Configurações

O "painel de controle" do site. Tudo que vale para o site inteiro fica aqui, **uma vez só**.

## Arquivos
| Arquivo | Para que serve |
|---|---|
| `base.css` | **Identidade visual inteira** (v0.9.6): fonte da marca, cores (claro e escuro), cantos, sombras, título das páginas, botões (normal, **principal**, **perigo**), links, mensagens, pop-ups e **botões liga/desliga**. Manual: `docs/padrao-global.md`. |
| `fontes/` | **v0.9.6** Fonte Inter 5.3.1 (só caracteres latinos, ~48 KB) + licença livre `LICENCA-Inter-OFL.txt`. Todas as páginas pré-carregam (`<link rel="preload">`). |
| `config.js` | Links das páginas, itens do menu e do rodapé, ícones, tema escuro salvo, sessão da tela a **lista única de serviços** (área principal + atividades secundárias + aviso de taxa) e os **dados legais** (`legal`: versão dos Termos, responsável e e-mail). |
| `interruptores.js` | **Lista de todos os botões liga/desliga**: nome, o que faz, se começa ligado ou desligado, quem tem e onde fica. |

## Como mudar
- Uma cor → `base.css`, seção 1 (claro) e 2 (escuro). Vinho de texto/ícone (muda no escuro) → `--cor-vinho-texto`.
- Cantos, sombras, tamanho do título das páginas → `base.css`, seção 1 (tokens `--raio-*`, `--sombra-*`, `--titulo-pagina`, `--texto-intro`).
- Um link ou item do menu → `config.js`, parte `paginas` ou `menu`.
- Se um botão começa ligado ou desligado → `interruptores.js`, campo `padrao` (`true` = ligado).
- Aviso que aparece quando o botão está desligado → campo `avisoDesligado`.
- Ver todos os botões → Perfil do adm → aba **Administração**.
- Responsável, CPF/CNPJ, cidade e e-mail dos Termos, da Privacidade e do Suporte → `config.js`, parte `legal` (`documento` vazio = linha escondida). Nova versão dos textos → `legal.versao` (todos aceitam de novo).

## Padrão dos botões liga/desliga
- Desligado = **cinza escuro**. Ligado = **vinho**.
- O estado também aparece escrito ("Ligado" / "Desligado").

## Cuidado
- O modo demonstração (dados fictícios) foi retirado na v0.7.9: o login é sempre o real (Firebase).
- `config.js` → `api` fica vazio: é reservado para um servidor próprio no futuro (hoje o servidor é o Firebase).

## Situação
✅ pronto · 🟠 pronto, falta teste real · ⬜ a fazer

- ✅ Pronta e usada em todas as páginas.
- ✅ Comandos do site (aba Administração do adm): **Conferir CPF e CNPJ** e **Mostrar destaques**.
- 🟠 Comando novo (v0.9.5): **Pesquisa página inicial** (começa desligado) — falta publicar as regras v0.9.5.
- 🟠 Selos em ícone (v0.9.5, `base.css` seção 7): ✓ verde = Verificado · P vermelho = Destaque; o cliente vê "Destaque" (`config.js → destaque.rotulo`).
- ✅ Botões de cada pessoa cadastrados na lista (v0.9.4): **Conta ativa**, **Verificado** e **Destaque** — ficam só na aba Usuários do adm.
- ⬜ Comandos novos: quando precisar (passo a passo no README do `perfil-adm/`).

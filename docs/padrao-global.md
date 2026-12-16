# Site S.D — Padrão global de TODAS as páginas (atualizado 10/12/2026, v0.9.6)

**Objetivo (v0.9.6):** a S.D ser reconhecida pela aparência. Todas as páginas parecem do mesmo site:
mesma fonte, mesmas cores, mesmos botões, mesmos cantos, mesmo topo. Quem decide a cara é **só** o
`configuracoes/base.css`; as páginas usam os tokens (`var(--...)`) e não criam cor, raio, sombra ou botão próprios.

Regra: toda página nova parte de `modelo-pagina/index.html`. NÃO recriar NavBar, Rodapé, cores, botões ou campos dentro de cada página — alterar só nos arquivos globais:

| Parte | Arquivo |
|---|---|
| Cores, fontes, botões, links, mensagens | `configuracoes/base.css` |
| Caminhos, menu, rodapé, ícones, sessão da tela | `configuracoes/config.js` |
| Quem vê o quê (tela) | `seguranca/acesso.js` (os dados: regras do banco, `firebase/firestore.rules`) |
| Barra do topo | `navbar/navbar.css` + `navbar/navbar.js` |
| Rodapé | `rodape/rodape.css` + `rodape/rodape.js` |
| Campos de formulário | `componentes/formulario/formulario.css` |
| Funções pequenas (telefone, CEP, R$, estrelas, fotos) | `componentes/utilidades/utilidades.js` |
| Base dos perfis | `componentes/perfil-base/` |

## Estrutura de toda página
```html
<body data-pagina="ID_DO_MENU" data-logado="nao|sim" data-tipo="" data-raiz="../">
  <header id="sd-navbar"></header>   <!-- montado pelo navbar.js -->
  <main id="conteudo"> ... </main>
  <footer id="sd-rodape"></footer>   <!-- montado pelo rodape.js -->
```

## NavBar
- Fundo vinho #800000, textos brancos; fixa no topo; hover #5C0000 com contorno branco.
- 5 itens: Início · Serviços 🔒 · Seus Serviços 🔒 · Políticas · Suporte ("Sobre nós" saiu na v0.8.7).
- 🔒 visitante → login com destino. Logado → só os itens permitidos para o tipo (prestador não vê "Serviços"; clientes não veem "Seus Serviços"; adm vê os dois).
- Direita: tema (lua/sol); visitante: Entrar + Criar conta; logado: sino de avisos + Meu perfil + Sair.
- Menu compacto (3 riscos) abaixo de 1260px; fecha com Esc ou clique fora.
- **Celular (até 767px, v0.9.6):** no máximo 3 botões e nenhum ícone sem nome — visitante: Entrar (com texto) · Criar conta · ☰; logado: sino · Meu perfil · ☰. Tema e Sair ficam dentro do menu.

## Rodapé
- Marca (sem frase) · Navegação · Baixe o app (selos oficiais das lojas; "Em breve"; escondido no app).
- Linha de baixo: © à esquerda; Termos de Uso · Política de Privacidade à direita (2 links; nomes padronizados na v0.9.3).
- Aviso: Suporte é só para erros e melhorias da plataforma.

## Identidade visual (v0.9.6)
| Elemento | Padrão | Token / classe |
|---|---|---|
| **Fonte** | Inter (licença livre OFL), dentro do site (`configuracoes/fontes/`, ~48 KB). Todos os aparelhos veem igual. | `--fonte` ("SD Inter") |
| **Cores** | Bege #F2ECE6 (fundo) · branco (cartões e botões) · vinho #800000 (marca, botão principal, links) · vinho escuro #5C0000 (mouse/pressionado) · preto (contornos) | `--cor-*` |
| **Vinho em texto/ícone** | #800000 no claro, **#F2C4C4** no escuro (legível) | `--cor-vinho-texto` |
| **Cantos** | 3 só: cartão/bloco/pop-up **12px** · caixa dentro do cartão **8px** · botão e campo **8px** · etiquetas e selos redondos (999px) | `--raio-cartao` · `--raio-interno` · `--raio-botao` |
| **Sombras** | Foto: leve · Pop-up, sino, calendário: flutuante · Fundo atrás do pop-up | `--sombra-imagem` · `--sombra-flutuante` · `--cor-fundo-popup` |
| **Título da página** | 1 por página, à esquerda, 28 px (celular 24 px), negrito; embaixo 1 frase cinza de 15 px | `main h1` (automático) · `--texto-intro` |
| **Espaço do topo** | 24 px entre a barra vinho e o título, em todas as páginas | `.pagina` (1.5rem) |
| **Faixa vinho** | Barra de 6 px à esquerda dos blocos de destaque (topo da Home, "Olá") | `.hero::before`, `.boas-vindas::before` |

### Logo e ícone (v0.9.6 parte 5 — escolha do Matteo)
| Imagem | Onde | Arquivos (`fotos/marca/`) |
|---|---|---|
| **Logo da marca**: 2 losangos vinho com borda creme e dourada e "SD" entrelaçado. **Sem fundo** (só os losangos). | Barra, rodapé (ao lado de "Serviços Digitais"), Google (dados estruturados), prévia do link | `logo.webp` (113 × 160, 7 KB, usada no site) · `logo-256.png` (Google) · `logo-oficial.png` (original recortado, guardar) · `compartilhar.jpg` |
| **Ícone do app**: quadrado vinho com os losangos brancos | Aba do navegador, atalho na tela do celular, futuro app (PWA) | `favicon.png` (48) · `apple-touch-icon.png` (180) · `icone-app-192.png` · `icone-app-512.png` · `icone-app-original.png` |
- No código: `SD.logoHtml()` (barra e rodapé) e `config.js → logo / favicon / iconeCelular`. Altura na barra 44 px (celular 40 px); a largura segue a proporção.
- Não esticar, não recolorir, não pôr sombra nem fundo atrás da logo. Em fundo vinho ela aparece pela borda creme.
- ⚠️ O ícone original tem só 234 px: o de 512 px foi aumentado. Antes do app, pedir o ícone em 1024 px.

### Botões (4 tipos, e só eles)
| Tipo | Quando | Cara | Classe |
|---|---|---|---|
| Normal | Quase tudo | Branco, borda preta, vinho no mouse | `.btn` |
| **Principal** | A ação mais importante do bloco (Avaliar, Ver perfil, Fechei com este, Fiz orçamento, Enviar, Sim, salvar). No máximo 1 por bloco | Vinho cheio, texto branco | `.btn .btn-principal` |
| **Perigo** | Excluir, apagar, suspender, liberar (Sim, excluir) | Texto e borda vermelhos, vermelho cheio no mouse | `.btn .btn-perigo` |
| Escolhido | Aba ou opção marcada (Perfil/Serviços, tipo de conta, Dúvidas/Sugestões, Do mais perto) | Vinho cheio + sublinhado (não depende só da cor) | `[aria-expanded="true"]` / `[aria-pressed="true"]` / `aria-selected` |
Desabilitado: borda tracejada. Tamanhos: `.btn-pequeno`, `.btn-grande`, `.btn-icone`.

### Cores (detalhe)
- Fundo claro #F2ECE6 · botões #FFFFFF borda #000000 · hover/links/setas #800000 · menu hover #5C0000.
- Tema escuro só se o usuário escolher (a escolha fica salva entre as páginas). Fundo #161312, superfície #221E1C. Botões continuam brancos.
- Estados: sucesso verde, atenção amarelo, erro vermelho, informação azul (`.mensagem.*`). Destaque: vermelho #E00000.

### Toque e letras (v0.9.6 — facilidade de uso)
- No celular, todo botão tem **44 × 44 px** no mínimo (`--toque-minimo`). Nunca menos de 24 px.
- Letra mínima **14 px** (`--texto-pequeno`); etiquetas curtas 12 px (`--texto-etiqueta`); nada menor. Exceção: 2ª linha dos blocos da busca (13 px).
- Erros de formulário aparecem ao sair do campo. Detalhes e números: `docs/facilidade-de-uso.md`.

### Telas vazias (v0.9.6 parte 5)
- Nunca só "Nenhum…". A tela diz **por quê** e **o que fazer agora** (1 a 3 botões): `.tela-vazia` + `.tela-vazia-acoes` (`base.css`).
- Exemplos: Serviços do cliente sem pedido → Procurar prestador · busca sem prestador → serviços parecidos, Ver todos os tipos, Convidar profissional pelo WhatsApp · Seus Serviços sem contato → Completar meu perfil, Divulgar meu trabalho · Avaliações vazias → Procurar prestador / Divulgar.

### Denunciar (v0.9.6 parte 5)
- Botão discreto (texto cinza + bandeira, vermelho no mouse): `.btn-denunciar` (`base.css`), criado por `SDDenunciar.botao(...)` (`componentes/denunciar`). Sempre embaixo das ações principais, nunca no lugar delas.

### Gráficos (v0.9.6 parte 5 — aba Indicadores)
- 1 série: **vinho** (#800000; escuro #D9686A). 2–3 séries: **azul #257DE0 · laranja #F47230 · verde-água #00B894** (escuro #338CED · #E76624 · #00A888), sempre nessa ordem. Testadas para daltonismo (validador do dataviz).
- Linha 2 px; barra até 24 px com canto de 4 px só na ponta; grade fina e clara; texto nunca na cor da série; sempre legenda (2+ séries) e **tabela** com os mesmos números.
- Desenhados à mão em SVG (sem biblioteca): `perfil-adm/indicadores-adm.js`.

### Checklist ao mexer numa página
1. Nenhuma cor em `#` ou `rgba` na página: use `var(--cor-...)`. (Exceção: branco/preto sobre o vinho.)
2. Nenhum `border-radius` em px: `var(--raio-cartao)`, `var(--raio-interno)` ou `var(--raio-botao)`.
3. Título é `<h1>` dentro do `<main>` (o tamanho vem sozinho); frase de apoio com `--texto-intro`.
4. Botão principal/perigo: só as classes acima.
5. Conferir no celular (375 px e 320 px) e no tema escuro.
6. Botão ≥ 44 px no celular e letra ≥ 14 px (`--toque-minimo`, `--texto-pequeno`).

## Componentes globais
- .btn (normal, hover vinho, foco, pressionado, desabilitado tracejado), **.btn-principal**, **.btn-perigo** (v0.9.6), .btn-icone, .btn-pequeno, .btn-seta.
- .link, .mensagem.sucesso|erro|info|atencao, .selo-demo, .visualmente-oculto, .img-sombra.
- Campos: .campo, .campo-erro, .campo-check, .senha-caixa + .btn-olho, .form-grade.
- Pop-up: dialog.modal (+ .modal-largo para formulários) em base.css; fecha clicando fora com SDUtil.ligarPopup().
- Endereço: componentes/endereco (CEP primeiro, preenche rua/bairro/cidade/UF). Ordem: CEP | Endereço · UF | Cidade | Bairro · Número | Complemento.
- Senha: componentes/senha (mínimo 8 caracteres para senha nova, bloqueia senhas comuns, medidor de força).
- Data e hora: componentes/datahora (digitar, rodinhas horas : minutos ou calendário). Usar SEMPRE este componente.
- Interruptor liga/desliga: .interruptor (role="switch"), com o estado escrito ("Ligado"/"Desligado").

# Site S.D — Padrão global de TODAS as páginas (atualizado 01/12/2026)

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

## Rodapé
- Marca (sem frase) · Navegação · Baixe o app (selos oficiais das lojas; "Em breve"; escondido no app).
- Linha de baixo: © à esquerda; Termos de Uso · Política de Privacidade à direita (2 links; nomes padronizados na v0.9.3).
- Aviso: Suporte é só para erros e melhorias da plataforma.

## Cores
- Fundo claro #F2ECE6 · botões #FFFFFF borda #000000 · hover/links/setas #800000 · menu hover #5C0000.
- Tema escuro só se o usuário escolher (a escolha fica salva entre as páginas). Fundo #161312, superfície #221E1C.
- Sombra de imagens: 0 2px 8px rgba(0,0,0,.10). Cartões raio 12px, botões 8px.

## Componentes globais
- .btn (normal, hover vinho, foco, pressionado, desabilitado tracejado), .btn-icone, .btn-pequeno, .btn-seta.
- .link, .mensagem.sucesso|erro|info|atencao, .selo-demo, .visualmente-oculto, .img-sombra.
- Campos: .campo, .campo-erro, .campo-check, .senha-caixa + .btn-olho, .form-grade.
- Pop-up: dialog.modal (+ .modal-largo para formulários) em base.css; fecha clicando fora com SDUtil.ligarPopup().
- Endereço: componentes/endereco (CEP primeiro, preenche rua/bairro/cidade/UF). Ordem: CEP | Endereço · UF | Cidade | Bairro · Número | Complemento.
- Senha: componentes/senha (mínimo 6 caracteres, bloqueia senhas comuns, medidor de força).
- Data e hora: componentes/datahora (digitar, rodinhas horas : minutos ou calendário). Usar SEMPRE este componente.
- Interruptor liga/desliga: .interruptor (role="switch"), com o estado escrito ("Ligado"/"Desligado").

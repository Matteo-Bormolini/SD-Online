# Ver como — barra do adm

Só o **administrador** vê. Fica no topo do **Início** e mostra a página como cada conta vê, sem entrar em outro perfil:

**Adm (normal) · Visitante · Cliente CPF · Cliente CNPJ · Prestador**

## Como funciona
- A escolha fica salva **só nesta aba** (vale ao recarregar).
- É só prévia: os dados são lidos como adm.
- **Espelho:** a prévia lê o banco **na hora** (sem leitura guardada) e separa os itens com as **mesmas funções** do cliente e do prestador (`firebase/divulgacoes.js` → `listarPrevia`). Se falhar, mostra o motivo na tela.
- Limite: a prévia **não testa as regras** da conta cliente/prestador (o adm lê tudo). Para isso, entrar com a conta real.

## Arquivos
`ver-como.js`, `ver-como.css` (prefixo `ver-como-`).
Mudar as opções: bloco `1. OPÇÕES` de `ver-como.js`.

## Situação
✅ pronto · 🟠 pronto, falta teste real · ⬜ a fazer

- ✅ Barra pronta (v0.8.5). Testada no site publicado em 24/11/2026: Cliente CPF (comunicados e anúncios) e Prestador (comunicados, agenda e grupos).
- 🟠 A correção do espelho (25/11, no ar desde a v0.8.6) foi testada só no computador de testes. Falta 1 conferência: entrar como adm → Ver como **Cliente CPF** e **Prestador** → comparar com uma conta real.
- ⬜ Avaliações e Políticas entram na barra quando forem diferentes para cada tipo de conta (Ciclos 4 e 5).

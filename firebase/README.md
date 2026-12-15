# Firebase (login e banco de dados)

A única pasta que conversa com o **Firebase** (plano grátis Spark): login (Authentication) e banco (Firestore).
As telas usam só `window.SDFirebase`. O site continua no **GitHub Pages**.

**Velocidade (v0.9.5):** o banco usa o **Firestore Lite** (`firebase-firestore-lite.js`, ~36 KB compactado) no lugar do Firestore completo (~113 KB): mesmas funções, cada leitura é um pedido simples. O site não usa atualização ao vivo nem modo sem internet, que só o completo tem. As páginas começam a baixar o Firebase junto com o HTML (`modulepreload`). **Ao trocar a versão do Firebase (hoje 12.14.0): troque nos 6 arquivos desta pasta e no topo de cada página.**

## Arquivos
| Arquivo | Para que serve |
|---|---|
| `firebase.js` | Conexão: entrar, sair, criar conta, nova senha, confirmar e-mail, ler/salvar/excluir perfil. **Bloco 1 = configuração do projeto.** |
| `fotos.js` | Fotos compactadas no banco (coleção `fotos`), grátis. |
| `pedidos.js` | Contatos/orçamentos (coleção `orcamentos`) e avisos do sino (coleção `avisos`). |
| `divulgacoes.js` | Comunicados, anúncios, eventos e grupos da Home (coleção `divulgacoes`). |
| `avaliacoes.js` | Avaliações (coleções `avaliacoes` e `avaliacoesFeitas`): avaliar, editar, excluir, responder e média. |
| `usuarios-adm.js` | **v0.9.4** Aba Usuários do adm: listar contas, suspender/reativar, Verificado, Destaque, editar, excluir conta, link de nova senha, cadastro pendente e CPF/CNPJ sem conta. |
| `indicadores.js` | **v0.9.6** Aba Indicadores do adm: lê contas, vitrine, orçamentos e avaliações para os gráficos; publica o tempo de resposta na vitrine (adm com "Indicadores", regras v0.9.7). Baixado só quando a aba abre. |
| `denuncias.js` | **v0.9.6** Coleção `denuncias`: enviar (cliente ou prestador; 1 por alvo, até 5 por dia), listar e resolver (moderação, com registro). Regras v0.9.7, área 95. |
| `registro-adm.js` | **v0.9.7** Hierarquia e permissões do adm (Master), **registro de ações** (coleção `registros`), **pedir a senha de novo** nas ações críticas e a Equipe (só o Master). Baixado só no Perfil do adm. |
| `meus-dados.js` | **v0.9.7** **Baixar meus dados** (LGPD): monta no aparelho um arquivo .json com tudo o que a pessoa pode ler sobre ela. Baixado só quando ela clica. |
| `senha-recente.js` | **v0.9.7** Pop-up "Confirme sua senha" das ações críticas (adm e dono da conta ao convidar/mudar funcionários). |
| `equipe.js` | **v0.9.7** Funcionários das empresas: convidar, cancelar, mudar permissões, pausar, remover (dono) · abrir, criar acesso e aceitar o convite (funcionário). Coleções `equipes` e `convites`. |
| `push.js` | **v0.9.7** Avisos no celular: ligar/desligar por aparelho (coleção `tokensPush`) e o bloco "Avisos no celular" nos perfis. Chave pública em `configuracoes/config.js → push.chaveVapid` (colada na v0.9.8). Quem envia: `servidor/cloudflare-worker.js`. |
| `firestore.indexes.json` | Índice da coleção `divulgacoes` (já criado no console). |
| `firestore.rules` | Regras de segurança do banco. Só valem depois de coladas e publicadas no console. |

## Uso no dia a dia
| Preciso… | Como fazer |
|---|---|
| Publicar regras novas | Console → Firestore Database → **Regras** → apagar tudo → colar o texto novo → **Publicar**. Conferir a linha 2 (versão). **v0.9.8:** o UID do Master já vem preenchido em `MASTER_UID()` (conta principal do Matteo). Para trocar de Master: [`docs/seguranca-adm.md`](../docs/seguranca-adm.md). |
| Voltar às regras anteriores | Firestore Database → **Regras** → histórico (relógio, à esquerda) → versão anterior → Publicar. |
| Criar outro administrador | 1) No site, criar uma conta Cliente CPF com o e-mail da pessoa. 2) Console → Firestore → `usuarios` → documento da conta → campo `tipo` = `adm`. 3) **v0.9.7:** o Master liga as permissões em Perfil do adm → **Segurança → Equipe** (sem permissão a conta não faz nada). 4) A pessoa sai e entra de novo. |
| Dar o selo **Verificado** ou o **Destaque** a um prestador | No site: Perfil do adm → aba **Usuários** → Gerenciar (conferir antes a "Consulta do CNPJ"; se precisar, pedir o cartão CNPJ ou CCMEI). |
| Suspender ou reativar uma conta | No site: aba **Usuários** → Gerenciar → **Conta ativa**. Para bloquear também o login: Authentication → Usuários → ⋮ → Desativar conta. |
| Pessoa não consegue entrar (esqueceu a senha) | No site: aba **Usuários** → Gerenciar → **Enviar link de nova senha**. |
| "Este CPF/CNPJ já tem uma conta" sem a pessoa ter conta | No site: aba **Usuários** → Situação **CPF/CNPJ sem conta** → Liberar. Se for de uma conta que existe: suspender e, confirmado o uso indevido, excluir. |
| Publicar comunicado, anúncio, evento ou grupo | No site: Perfil do adm → aba **Divulgações**. |
| Ligar/desligar Conferir CPF e CNPJ, Mostrar destaques ou Pesquisa página inicial | No site: Perfil do adm → aba **Administração**. |
| Excluir avaliação ofensiva (ou com dado pessoal/propaganda) | No site, como adm: página **Avaliações** → **Excluir** na avaliação. |
| Apagar cadastro que nunca confirmou o e-mail | No site: aba **Usuários** → Situação **Esperando e-mail** → Apagar. O login some quando a pessoa tentar entrar de novo (ou apague em Authentication → **Usuários**). |
| Excluir a conta de alguém (pedido da pessoa ou Termos) | No site: aba **Usuários** → Gerenciar → **Excluir conta**. O login some quando a pessoa tentar entrar de novo (ou apague em Authentication → **Usuários**). |
| Pessoa travada em "Muitas tentativas seguidas" | Esperar alguns minutos ou usar **Esqueceu a senha?** no site. |
| E-mail de confirmação ou de nova senha não chegou | Olhar o spam e usar **Reenviar** no site. Limite do plano grátis: 1.000 confirmações e 150 novas senhas por dia. |
| Ver quanto do plano grátis foi usado | Console → Firestore Database → aba **Uso**. |
| Mudar um limite de tamanho (ex.: nome, "sobre") | Na área certa de `firestore.rules` (marcada com `← MUDE AQUI`) **e** na tela. Lista completa: [`docs/guia-tecnico.md`](../docs/guia-tecnico.md), seção 13. |

Detalhes técnicos (como entra nas páginas, configuração inicial, mapa das áreas das regras, limites de cada campo e campos para cadastrar divulgação pelo console): [`docs/guia-tecnico.md`](../docs/guia-tecnico.md), seção 13.

## Segurança (o que faz)
- **v0.9.7 · Hierarquia:** Master (UID nas regras) dá permissões a cada adm; toda ação do adm leva um **registro** no mesmo envio; excluir conta, permissões e comandos pedem a **senha de novo**; adm entra de novo a cada 30 dias; **Sair dos outros aparelhos**; **limites por dia** (cotas); fotos conferidas pelo **tipo real**.
- **Regras do banco:** tudo que não está liberado é proibido. Cada conta lê e grava só o que é dela. Ninguém muda o próprio tipo de conta nem o selo verificado; os comandos do site só o adm muda.
- **Senha:** só o Firebase guarda, com hash. Ninguém vê, nem o adm.
- **Avaliações:** só quem teve o serviço confirmado avalia, 1 vez por serviço; a avaliação não guarda quem avaliou (o prestador não descobre).
- **Cadastro em 2 passos:** perfil e CPF/CNPJ só são gravados depois de confirmar o e-mail. 1 CPF/CNPJ = 1 conta.
- **Login:** bloqueio do próprio Firebase depois de várias senhas erradas.
- **Conta suspensa (v0.9.4):** não lê nem grava nada (só o próprio perfil, para a tela avisar). Custo: 1 leitura a mais por pedido ao banco que antes não lia o perfil.
- A `apiKey` do `firebase.js` pode ficar pública (é assim no Firebase). Quem protege são as regras.

## Limites do plano grátis (conferido em 10/11/2026 e 18/11/2026)
- Login: cerca de 3.000 usuários ativos por dia · e-mails de confirmação 1.000/dia · nova senha 150/dia.
- Banco: 1 GiB · 50 mil leituras e 20 mil gravações por dia.
- Fotos ficam no próprio banco, compactadas (o Cloud Storage exige o plano pago desde 03/02/2026). 1 GiB ≈ 8 a 15 mil fotos. Cada abertura de foto conta no limite de 10 GiB/mês de download.

## Situação
✅ pronto · 🟠 pronto, falta teste real · ⬜ a fazer · ⏸️ pago (depois do MVP)

- ✅ Login por e-mail, cadastro em 2 passos (CPF/CNPJ único), sair, nova senha, confirmação de e-mail.
- ✅ Bloqueio de tentativas do login testado no site publicado (27/11/2026).
- ✅ Perfis reais, cartão público do prestador (vitrine), contatos/orçamentos, sino, fotos grátis, divulgações da Home e comandos do adm.
- ✅ Regras v0.8.6 publicadas e testadas no site publicado (25 e 26/11/2026).
- 🟠 Regras **v0.9.2**: Avaliações (área 90), "Serviços concluídos" +1 quando o cliente confirma (área 25) e fotos do serviço finalizado (áreas 00, 50 e 70) — publicar de novo (2ª parte) e testar com contas reais.
- 🟠 Regras **v0.9.3**: aceite dos Termos (`aceite` no cadastro e no perfil; áreas 02, 10–13 e 20) — publicar e testar com contas reais.
- 🟠 Regras **v0.9.4**: conta suspensa barrada (área 01), último acesso (02), suspensão só pelo adm e adm não exclui outro adm (20, 24), selo/destaque/suspensão no cartão público (25), prestador suspenso não recebe contato (50), adm apaga avisos ao excluir uma conta (60), apagar fotos sem consulta extra (70) — publicar e testar com contas reais.
- 🟠 Regras **v0.9.5**: comando "Pesquisa página inicial" (área 40, campo `pesquisaInicio`) — publicar antes de subir os arquivos.
- 🟠 Firestore Lite (v0.9.5): testado no navegador do Matteo (leitura do perfil e da busca com a conta de cliente, regras respeitadas) e com banco falso; falta usar o site publicado com as 4 contas.
- ⬜ Revisão de segurança e LGPD — **Ciclo 5**. Login por CPF/CNPJ — depois do MVP.
- ⏸️ Fotos no Storage, aviso por e-mail/celular, prazos automáticos sem abrir o site, cookie HttpOnly, selo automático, limpeza automática de contas e cadastros pendentes, consulta do CNPJ no servidor.

# Perfil do Administrador

Espaço da equipe S.D. O adm cuida do site e dá suporte. Vê os dados das contas, mas **nunca vê senhas**.

## Quem vê
- Só o administrador.

## O que tem
- **Aba Perfil:** nome, cargo, e-mail, telefones, endereço e senha (só "••••••••"). Editar perfil, foto (sem foto = iniciais do nome) e excluir perfil.
- **Aba Administração (v0.8.5):** só os **botões de comando do site todo**, separados em **Todos · Clientes · Prestadores** (deslizante em cima, nome embaixo). Ligado = faz a regra; desligado = pula a etapa. Hoje: **Conferir CPF e CNPJ** (Todos), **Mostrar destaques** e **Pesquisa página inicial** (Clientes; v0.9.5, começa desligado). Salva na hora e confirma "Salvo"; se o banco recusar, o botão volta.
- **Aba Usuários (v0.9.4):** todas as contas numa página só.
  - **Filtros:** busca (nome, e-mail, CPF/CNPJ, telefone, cidade) · **Tipo** (Todos · Clientes → CPF/CNPJ · Prestadores · Adm) · **Situação** (Ativas · Suspensas · Esperando e-mail · CPF/CNPJ sem conta) · **Letra** A–Z · **Ordem** (nome, mais novos, último acesso). Cada botão mostra quantos há.
  - **Cada linha:** nome, tipo, e-mail, cidade, **criada em** e **último acesso**.
  - **Gerenciar → Botões:** **Conta ativa** (suspender/reativar, com motivo que só a administração vê) · **Verificado** e **Destaque** (só prestador; aparecem na busca e no perfil público).
  - **Gerenciar → Ações:** editar dados básicos · enviar **link de nova senha** · escrever e-mail · ver cartão público · **excluir a conta inteira**.
  - **Liberar acesso:** apagar **cadastro pendente** (e-mail nunca confirmado) e **liberar CPF/CNPJ** reservado sem conta.
  - Contas de **adm** e a sua própria: só leitura aqui (adms: aba **Segurança → Equipe**, só o Master).
- **Aba Divulgações (v0.8.3 / v0.8.5):** comunicados (para "Todos os usuários" ou "Clientes"), Divulgações (só prestadores), eventos, grupos e anúncios. Exemplos ilustrativos, formulário e lista (editar, publicar/suspender, encerrar, excluir).
- **Aba Segurança (v0.9.7):** **Seu acesso** (Master ou adm e as permissões) · **Equipe** (só o Master: permissões de cada adm, suspender/reativar adm, encerrar sessões) · **Denúncias** e **Sinais de fraude** (permissão Moderação) · **Registro de ações** (quem fez o quê, quando, em quem e o motivo; CSV).
- **Abas por permissão (v0.9.7):** cada adm só vê as abas das permissões que o Master ligou (Indicadores · Administração = Comandos · Usuários · Divulgações). Perfil e Segurança: sempre. O banco confere de novo.
- **Usuários (v0.9.7):** **Encerrar sessões** · **Conferir CNPJ na Receita** · **Verificado** pede os 3 critérios públicos · **Excluir** só conta suspensa, com motivo, palavra EXCLUIR e senha.
- **Excluir, suspender, reativar, editar e liberar pedem confirmação** antes de agir.

## Arquivos
| Arquivo | Para que serve |
|---|---|
| `index.html` / `perfil-adm.css` / `perfil-adm.js` | Página, visual e regras (dados reais da conta). |
| `usuarios-adm.js` | **v0.9.4** Aba Usuários (usa `firebase/usuarios-adm.js`). |
| `divulgacoes-adm.js` | **v0.8.3** Aba Divulgações (usa `firebase/divulgacoes.js`). |
| `seguranca-adm.js` / `seguranca-adm.css` | **v0.9.7** Aba Segurança (usa `firebase/registro-adm.js`, `firebase/denuncias.js` e `firebase/indicadores.js`). |

## Limites do plano grátis (sem servidor)
- **Suspender** não desliga o login: a pessoa entra, vê "Conta suspensa — fale com o Suporte" e sai. As regras do banco barram tudo.
- **Excluir** apaga os dados; o login some na próxima vez que a pessoa tentar entrar. Para impedir um novo cadastro com o mesmo CPF/CNPJ, use **Suspender**.
- Trocar e-mail ou senha de outra pessoa e confirmar o e-mail por ela: só com servidor (pago).

## Ainda pelo console do Firebase
- Criar outro adm (mudar o `tipo` para `adm`) e trocar a conta Master (UID nas regras). Passo a passo: [`docs/seguranca-adm.md`](../docs/seguranca-adm.md).

## Situação
✅ pronto · 🟠 pronto, falta teste real · ⬜ a fazer

- ✅ Perfil com dados reais (US10).
- ✅ Aba **Administração**: Conferir CPF e CNPJ e Mostrar destaques (US56; v0.8.5).
- 🟠 Comando **Pesquisa página inicial** (v0.9.5): testado com banco falso; falta publicar as regras v0.9.5.
- ✅ Aba **Divulgações**: testada no site publicado (24 e 26/11/2026).
- 🟠 Aba **Usuários** (v0.9.4, US44): testada com banco falso; falta publicar as regras v0.9.4 e testar com contas reais.
- 🟠 Aba **Indicadores** (v0.9.6 parte 5, US35): números do período, funil, contatos por tipo, gráficos por semana (contatos/orçamentos/fechados e novas contas), por prestador (tempo de resposta, nota), denúncias, resumo para divulgar e CSV. Testada com banco falso (PC e celular, claro e escuro). v0.9.7: **Denúncias** passaram para a aba **Segurança** (aqui fica só o resumo); **Publicar tempo de resposta** precisa da permissão Indicadores. Arquivos: `indicadores-adm.js`, `indicadores-adm.css`, `firebase/indicadores.js`.
- ⬜ Depois do MVP: Perfil Master (US47).

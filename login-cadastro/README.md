# Entrar e criar conta

A porta de entrada: aqui a pessoa entra na conta ou cria uma nova.

## Quem vê
- Visitantes. Quem já entrou vê atalhos para o início, o perfil e Sair.

## O que tem
- **Entrar** com **e-mail** + senha (MVP; CPF/CNPJ voltam depois). Login real pelo Firebase (`firebase/firebase.js`).
- **Criar conta** em 3 tipos, cada botão com 1 linha dizendo para quem é (v0.9.6): **Cliente CPF** "Para sua casa ou apartamento" · **Cliente CNPJ** "Para empresa ou condomínio" · **Prestador** "Ofereço serviços (CNPJ ou MEI)". O cabeçalho virou **Criar conta** (antes "Criar login"), igual ao botão do topo.
- **Veio de um cartão de serviço da Home** (v0.9.6, `?destino=clientes&categoria=<id>`): aviso "Para ver os prestadores de <serviço> perto de você, entre ou crie sua conta grátis." Ao entrar, o cliente abre a busca já no serviço. O cadastro leva a categoria junto até o passo 2 (mesma aba). Só ids da lista oficial (`config.js → categorias`); outro valor é ignorado.
- E-mail obrigatório. Endereço com CEP automático. Senha nova com 8 caracteres ou mais (v0.9.8). Entrar aceita as senhas antigas.
- Prestador: botão **Mostrar meus contatos** já vem **ligado** (com aviso se desligar).
- **Privacidade (v0.9.8):** só o Cliente CPF tem caixa (mostrar também o **bairro** ao prestador que ele chamar). CNPJ e Prestador não têm mais a caixa "Autorizo exibir" (era gravada e não mudava nada): cada um vê uma nota com o que aparece de verdade.
- **Esqueceu a senha? / Não lembra o e-mail?** em pop-ups (o progresso não se perde ao fechar). v0.9.6: erro de CPF, CNPJ, telefone e e-mail aparece **ao sair do campo**.
- **Aceite obrigatório** (v0.9.3): "Li e aceito os Termos de Uso, li a Política de Privacidade e declaro ter 18 anos ou mais" (links abrem em outra aba). Versão e hora ficam no perfil (`aceite`).
- Depois de criar a conta (v0.9.8): cartão **"Falta 1 passo: confirme seu e-mail"** com **Já cliquei no link**, **Enviar o e-mail de novo** e **Sair e usar outro e-mail**. Sem abrir o link, "Já cliquei no link" não conclui. (Antes o aviso ficava escondido.)
- **Conta suspensa** (v0.9.4): o login é recusado com o aviso "Esta conta está suspensa. Fale com o Suporte…"; quem já estava conectado é levado para cá com o mesmo aviso.

## Arquivos
| Arquivo | Para que serve |
|---|---|
| `index.html` / `login-cadastro.css` / `login-cadastro.js` | Página, visual e regras. |
| `recuperacao.js` | Pop-ups de recuperação de acesso. |

## Cuidado
- Os links dos e-mails do Firebase (nova senha e confirmação) abrem **esta página** (configurar a "URL de ação" no console).
- **Referrer (v0.9.8):** a página usa `strict-origin` (manda só o endereço do site, nunca o caminho, o código ou o token). Não volte para `no-referrer`: com a chave do Firebase restrita ao site, o login e o cadastro param.

## Situação
✅ pronto · ⬜ a fazer

- ✅ Login, cadastro, sair e nova senha reais pelo Firebase (US03, US04, US05) — 11/11/2026.
- ✅ Bloqueio por tentativas (do próprio Firebase) testado no site publicado em 27/11/2026: 5 senhas erradas seguidas → na 6ª aparece "Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo." O bloqueio vale só para aquele e-mail (outro e-mail continua podendo tentar) e acontece também com e-mail que não existe (não serve para descobrir se uma conta existe).
- ✅ CPF/CNPJ conferidos conforme o botão do adm (modo teste desligado = só tamanho). Prestador: CNPJ consultado na Receita (`servicos/consulta-cnpj.js`); CNPJ inativo não entra (11/11/2026).
- ✅ Cadastro que parou no meio não prende o e-mail: é reaproveitado ou apagado (11/11/2026).
- 🟠 Caixa de aceite dos Termos nos 3 cadastros — v0.9.3 (testada com banco falso; falta conta real).
- 🟠 Aviso de conta suspensa — v0.9.4 (testado com banco falso; falta conta real).
- 🟠 Categoria da Home até a busca + descrições dos tipos de conta — v0.9.6 (testado com banco falso; falta conta real). O link de confirmação do e-mail aberto em outro aparelho não leva a categoria (abre o Início).
- 🟠 Cartão "Falta 1 passo" + caixa de privacidade só no CPF — v0.9.8 (testado com banco falso; falta conta real).
- ⬜ Entrar com CPF/CNPJ — depois do MVP (já preparado em `servicos/identificadores.js`).

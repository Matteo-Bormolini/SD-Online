# Entrar e criar conta

A porta de entrada: aqui a pessoa entra na conta ou cria uma nova.

## Quem vê
- Visitantes. Quem já entrou vê atalhos para o início, o perfil e Sair.

## O que tem
- **Entrar** com **e-mail** + senha (MVP; CPF/CNPJ voltam depois). Login real pelo Firebase (`firebase/firebase.js`).
- **Criar conta** em 3 tipos: Cliente CPF (casas), Cliente CNPJ (empresas e condomínios) e Prestador (CNPJ ou MEI).
- E-mail obrigatório. Endereço com CEP automático. Senha com 6 caracteres ou mais.
- Prestador: botão **Mostrar meus contatos** já vem **ligado** (com aviso se desligar).
- **Esqueceu a senha / o login?** em pop-ups (o progresso não se perde ao fechar).
- **Aceite obrigatório** (v0.9.3): "Li e aceito os Termos de Uso, li a Política de Privacidade e declaro ter 18 anos ou mais" (links abrem em outra aba). Versão e hora ficam no perfil (`aceite`).
- Depois de criar a conta: aviso para **confirmar o e-mail** + botão de reenviar.
- **Conta suspensa** (v0.9.4): o login é recusado com o aviso "Esta conta está suspensa. Fale com o Suporte…"; quem já estava conectado é levado para cá com o mesmo aviso.

## Arquivos
| Arquivo | Para que serve |
|---|---|
| `index.html` / `login-cadastro.css` / `login-cadastro.js` | Página, visual e regras. |
| `recuperacao.js` | Pop-ups de recuperação de acesso. |

## Cuidado
- Os links dos e-mails do Firebase (nova senha e confirmação) abrem **esta página** (configurar a "URL de ação" no console).

## Situação
✅ pronto · ⬜ a fazer

- ✅ Login, cadastro, sair e nova senha reais pelo Firebase (US03, US04, US05) — 11/11/2026.
- ✅ Bloqueio por tentativas (do próprio Firebase) testado no site publicado em 27/11/2026: 5 senhas erradas seguidas → na 6ª aparece "Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo." O bloqueio vale só para aquele e-mail (outro e-mail continua podendo tentar) e acontece também com e-mail que não existe (não serve para descobrir se uma conta existe).
- ✅ CPF/CNPJ conferidos conforme o botão do adm (modo teste desligado = só tamanho). Prestador: CNPJ consultado na Receita (`servicos/consulta-cnpj.js`); CNPJ inativo não entra (11/11/2026).
- ✅ Cadastro que parou no meio não prende o e-mail: é reaproveitado ou apagado (11/11/2026).
- 🟠 Caixa de aceite dos Termos nos 3 cadastros — v0.9.3 (testada com banco falso; falta conta real).
- 🟠 Aviso de conta suspensa — v0.9.4 (testado com banco falso; falta conta real).
- ⬜ Entrar com CPF/CNPJ — depois do MVP (já preparado em `servicos/identificadores.js`).

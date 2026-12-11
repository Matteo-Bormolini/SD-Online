# Segurança do painel e plano de incidente (v0.9.7)

Guia do **Master** (Matteo). O que fazer, passo a passo, sem explicação longa.

## 1. Publicar as regras v0.9.7 (uma vez)
**O UID não se cria:** o Firebase gera sozinho quando a conta é cadastrada. Só copie.
1. Console do Firebase → **Authentication** → **Usuários** → na linha da sua conta principal, passe o mouse na coluna **UID do usuário** e clique no ícone de copiar. (Depois da v0.9.7 no ar, também aparece em **Perfil do adm → Segurança → Seu acesso → Copiar UID**.)
   - Confira em **Firestore Database → usuarios → (documento com esse UID)** que o campo `tipo` é `adm`.
2. Abra `firebase/firestore.rules`, troque `COLE_AQUI_O_UID_DO_MASTER` pelo UID (entre as aspas).
3. **Firestore Database** → **Regras** → apagar tudo → colar → **Publicar**. Conferir a linha 2: `v0.9.7`.
4. Subir os arquivos da v0.9.7 no GitHub **no mesmo dia** (site novo + regras velhas, ou o contrário, falha em fotos, contatos e no painel).
5. Abrir o Perfil do adm: a aba **Segurança** deve dizer **Administrador Master**.

> O UID não é senha: pode ficar no GitHub. Se preferir, deixe o texto `COLE_AQUI...` no GitHub e cole o UID só no console.

## 2. Hierarquia
| Nível | Quem | Pode |
|---|---|---|
| Cliente | `cliente-cpf` | Só os próprios dados |
| Empresa | `cliente-cnpj` | Só os próprios dados |
| Prestador | `prestador` | Só os próprios dados; não vê concorrentes |
| Administrador | `adm` | Só o que o Master ligar (permissões abaixo) |
| Master | `adm` com o UID das regras | Tudo + dar permissões, suspender adm, encerrar sessão de adm |

Permissões (aba **Segurança → Equipe**): Contas · Excluir contas · Moderação · Comandos do site · Divulgações · Indicadores · Registro de todos.

## 3. Criar outro adm
1. A pessoa cria uma conta **Cliente CPF** no site (só para a equipe).
2. Console → Firestore → `usuarios` → documento dela → `tipo` = `adm`.
3. Site → Perfil do adm → **Segurança → Equipe → Atualizar equipe** → ligar só o necessário → **Salvar permissões** (pede a sua senha).

## 4. Trocar de conta Master (quando criar a conta só para o Master)
1. Criar a conta nova (passo 3, itens 1 e 2).
2. Copiar o UID dela e trocar em `MASTER_UID()` nas regras → **Publicar**.
3. Na conta antiga: console → `usuarios` → apagar o campo `master` (é só a marca da tela).
4. Entrar com a conta nova → aba **Segurança** deve dizer **Administrador Master**.

## 5. O que pede a senha de novo (vale 15 min)
Excluir conta · mudar permissões · suspender/reativar adm · encerrar sessões de adm · comandos do site.
Adm e Master entram de novo com a senha a cada **30 dias**.

## 6. Excluir uma conta (proteção contra exclusão indevida)
1. **Usuários → Gerenciar → Conta ativa** = desligado (suspender, com motivo).
2. Conferir o caso. 3. **Excluir conta** → motivo → digitar `EXCLUIR` → senha.
Tudo fica no **Registro de ações** (5 anos). Ninguém apaga o registro pelo site.

## 7. Selo Verificado (critério público, Termos item 8)
1. **Conferir CNPJ na Receita** (botão no Gerenciar) → precisa dar **ATIVO** e o nome conferir.
2. Ligar ou mandar WhatsApp para o telefone principal.
3. Ligar **Verificado** → marcar os 3 critérios.

## 8. Plano de incidente (vazamento ou invasão) — LGPD art. 48 e Resolução CD/ANPD nº 15/2024
| Quando | O que fazer |
|---|---|
| Na hora | Trocar a sua senha · **Segurança → Equipe → Encerrar sessões** dos adms · suspender a conta suspeita · se preciso, voltar as regras para uma versão segura (Regras → histórico) |
| Mesmo dia | Anotar: o que aconteceu, quando soube, quais dados, quantas pessoas. Baixar o **Registro de ações** (CSV) |
| Até 3 dias úteis* | Se houver risco ou dano relevante: comunicar a **ANPD** (gov.br/anpd → Comunicação de Incidente) e as pessoas afetadas (e-mail ou aviso no site) |
| Até 20 dias úteis | Completar a comunicação à ANPD, se faltou informação |
| Sempre | Guardar o registro do incidente por pelo menos **5 anos** |

\* Agente de pequeno porte pode ter prazo diferente (Resolução CD/ANPD nº 2/2022). **Confirmar com advogado.** Isto não é parecer jurídico.

## 9. Conferências de rotina (5 minutos por semana)
- **Segurança → Denúncias:** responder em até 3 dias úteis (prazo dos Termos).
- **Segurança → Sinais de fraude → Procurar sinais agora.**
- **Segurança → Registro:** alguma ação que você não reconhece?
- Comando **Conferir CPF e CNPJ** = ligado (os Termos dizem que a S.D confere).

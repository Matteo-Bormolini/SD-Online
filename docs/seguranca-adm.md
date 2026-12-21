# Segurança do painel e plano de incidente (v0.9.7 · v0.9.8 · v0.9.9)

Guia do **Master** (Matteo). O que fazer, passo a passo, sem explicação longa.

## 1. Master nas regras (v0.9.8: UID já preenchido)
- `MASTER_UID()` já vem com o UID da conta principal: `h2c7HdR87JNyQwGqGSjvblwZYCz2`.
- O UID não é senha: sozinho não dá acesso a nada. Pode ficar no GitHub.
- **No banco, o Master continua com `tipo` = `adm`.** Isso é o certo. O que faz dele Master: o UID nas regras + o campo `master: true`, que o próprio site grava quando o Master abre o Perfil do adm.

**Conferir (1 vez):**
1. Console → **Firestore Database** → **Regras** → linha 2 = `v0.9.8` · `MASTER_UID()` com o UID acima · `EXIGIR_EMAIL_CONFIRMADO()` = `return true;`.
2. Console → **Firestore Database** → **Dados** → `usuarios` → documento `h2c7HdR87JNyQwGqGSjvblwZYCz2` → `tipo` = `adm`.
3. Site → entrar com a conta principal → **Perfil do adm** → aba **Segurança** → deve dizer **Administrador Master**. Se disser só "Administrador": aperte F5. Continuou? O UID das regras publicadas não é o desta conta (refaça o passo 1).

**`EXIGIR_EMAIL_CONFIRMADO()`:** `true` = o perfil e a reserva do CPF/CNPJ só nascem depois que a pessoa clica no link do e-mail. Deixe sempre `true` (`false` só para teste).

**Publicar regras novas:** Firestore Database → **Regras** → apagar tudo → colar → **Publicar** → subir os arquivos da versão no GitHub **no mesmo dia**.

## 1b. Chave do Firebase só para o site (grátis, sem domínio próprio) — ✅ feito em 16/12/2026
O endereço do GitHub Pages já é fixo e grátis. Domínio próprio no futuro = só acrescentar mais uma linha.
1. **console.cloud.google.com** → projeto **plataforma-sdonline** → **APIs e serviços** → **Credenciais**.
2. Abra a chave **Browser key (auto created by Firebase)** (a mesma que está em `configuracoes/config.js`).
3. **Restrições de aplicativos** → **Sites** → **Adicionar** (uma por vez):
   - `https://matteo-bormolini.github.io/*`
   - `https://plataforma-sdonline.firebaseapp.com/*`
4. **Restrições de API:** não mexa (o Firebase já deixou só as APIs dele).
5. **Salvar** → espere 5 min → teste: entrar, abrir a busca, sair, "Esqueci a senha".
6. Deu erro "requests from referer … are blocked"? Volte em **Restrições de aplicativos** → **Nenhuma** → **Salvar** e me avise.

O que isso faz: outro site não consegue usar a chave da S.D pelo navegador. Não barra um robô que finge ser o site: quem protege os dados continua sendo as **regras do banco**.
Precisa da v0.9.8 no ar antes (a página de login mandava o endereço vazio e seria barrada).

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
| Até 3 dias úteis* (pequeno porte: 6) | Se houver risco ou dano relevante: comunicar a **ANPD** (gov.br/anpd → Comunicação de Incidente) e as pessoas afetadas (e-mail **suporte.sdonline@gmail.com** ou **Comunicado da S.D** para todos) |
| Até 20 dias úteis* (pequeno porte: 40) | Completar a comunicação à ANPD, se faltou informação |
| Sempre | Guardar o registro do incidente por pelo menos **5 anos** |

\* A S.D hoje é de uma pessoa física: em regra conta como **agente de pequeno porte** (Resolução CD/ANPD nº 2/2022) e tem os **prazos em dobro** (Resolução CD/ANPD nº 15/2024, art. 6º, § 8º), salvo as exceções da norma. Melhor não esperar: comunicar o quanto antes. Conferido em 21/12/2026. Isto não é parecer jurídico.

## 9. Conferências de rotina (5 minutos por semana)
- **Segurança → Denúncias:** responder em até 3 dias úteis (prazo dos Termos).
- **Segurança → Sinais de fraude → Procurar sinais agora.**
- **Segurança → Registro:** alguma ação que você não reconhece?
- Comando **Conferir CPF e CNPJ** = ligado (os Termos dizem que a S.D confere).

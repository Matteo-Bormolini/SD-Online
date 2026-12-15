# Servidor de avisos e limpeza (Cloudflare Workers, grátis)

Arquivo: `cloudflare-worker.js`. Ele roda **fora** do GitHub, no Cloudflare. Não precisa de cartão.

O que ele faz:
- **A cada minuto:** envia os **avisos no celular** (push) de contato, orçamento e respostas, para o dono da conta e para os funcionários com "Contatos e orçamentos".
- **A cada hora (minuto 17):** **apaga o que passou do prazo**: orçamentos de 1 ano (com as fotos deles), avisos de 30 dias, denúncias de 1 ano, registros do adm de 5 anos, anti-spam, convites vencidos, cadastros e logins que nunca confirmaram o e-mail (7 dias) e limites por dia antigos.
- Grava como foi em `sistema/push` e `sistema/limpeza`. Você vê em **Perfil do adm → Segurança → Rotinas automáticas**.

Limites do plano grátis: 100 mil execuções por dia (usa ~1.440), 10 ms de CPU e 50 pedidos de rede por execução. O código já respeita isso.

> ⚠️ A **chave da conta de serviço** passa por cima das regras do banco. Ela fica **só** no Cloudflare (como Segredo). **Nunca** coloque o arquivo `.json` no GitHub.

---

## 1. Chave pública dos avisos (Firebase) — ✅ feito (v0.9.8, 15/12/2026)
A chave pública já está em `configuracoes/config.js → push.chaveVapid`. Só refaça se gerar um par de chaves novo:
1. Console do Firebase → ⚙️ **Configurações do projeto** → aba **Cloud Messaging**.
2. Confira: **API Firebase Cloud Messaging (V1)** = Ativada.
3. **Configuração da Web** → **Certificados push da Web** → copie a chave pública.
4. Troque em `configuracoes/config.js → push.chaveVapid`.

## 2. Conta de serviço (Google Cloud) — só com 3 permissões
1. Abra **console.cloud.google.com** com a mesma conta do Firebase e escolha o projeto **plataforma-sdonline**.
2. Menu → **IAM e administrador** → **Contas de serviço** → **+ Criar conta de serviço**.
3. Nome: `sd-rotinas` → **Criar e continuar**.
4. Papéis (adicione os 3):
   - **Usuário do Cloud Datastore** (*Cloud Datastore User*)
   - **Administrador da API Firebase Cloud Messaging** (*Firebase Cloud Messaging API Admin*)
   - **Administrador do Firebase Authentication** (*Firebase Authentication Admin*)
5. **Continuar** → **Concluir**.
6. Clique em `sd-rotinas` → aba **Chaves** → **Adicionar chave** → **Criar nova chave** → **JSON** → **Criar**. Um arquivo `.json` é baixado.

## 3. Worker no Cloudflare
1. Crie a conta grátis em **dash.cloudflare.com/sign-up**.
2. **Workers & Pages** → **Create application** → modelo **Hello World** → nome `sd-rotinas` → **Deploy**.
3. **Edit code** → apague tudo → cole o conteúdo de `servidor/cloudflare-worker.js` → **Deploy**.
4. **Settings** → **Variables and Secrets** → **Add**:
   - Type **Secret** · Name `FIREBASE_CONTA` · Value = abra o `.json` no Bloco de Notas e cole **tudo** → **Deploy**.
   - Type **Text** · Name `SITE_URL` · Value `https://matteo-bormolini.github.io/SD-Online/` → **Deploy**.
5. **Settings** → **Triggers** → **Cron Triggers** → **Add** → `* * * * *` (a cada minuto) → **Add**. Pode levar até 15 min para começar.
6. Apague o arquivo `.json` do computador (o Cloudflare já guardou).

## 4. Conferir
1. Espere 2 minutos.
2. Perfil do adm → **Segurança** → **Rotinas automáticas**: "servidor conferiu há X min".
3. No Cloudflare: Worker `sd-rotinas` → **Logs** (ou **Observability**) → linhas `[S.D]`.
4. Teste: numa conta de prestador de teste, **Perfil → Avisos no celular → Ligar neste aparelho**. Com uma conta de cliente de teste, peça um contato. O aviso chega em 1 a 2 minutos.

## Se a chave da API do site estiver restrita
- **Restrição por site** (v0.9.8, guia em [`docs/seguranca-adm.md`](../docs/seguranca-adm.md) item 1b): não muda nada aqui. O Worker usa a conta de serviço, não a chave do site.
- **Restrição de API:** a chave do navegador precisa ter **Firebase Installations API** e **FCM Registration API** na lista (o Firebase costuma já colocar).

## Problemas comuns
| Aparece | O que fazer |
|---|---|
| "ainda não ligado" depois de 5 min | Confira o Cron `* * * * *` e as 2 variáveis (passo 3). |
| Logs com `TOKEN_GOOGLE` | O `FIREBASE_CONTA` não é o `.json` inteiro ou a chave foi apagada no Google Cloud. |
| Logs com `HTTP 403` | Falta um dos 3 papéis da conta de serviço (passo 2.4). |
| "Exceeded CPU" nos logs | Rara (limite grátis de 10 ms). A próxima execução continua de onde parou. |
| Não dá para criar chave JSON | Política da organização no Google Cloud bloqueando. Me avise. |

## Trocar a chave (se vazar)
Google Cloud → conta `sd-rotinas` → **Chaves** → apague a antiga → crie outra → atualize `FIREBASE_CONTA` no Cloudflare.

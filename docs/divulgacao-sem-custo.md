# Divulgação sem custo (potencial comercial)

Como fazer a S.D crescer **sem gastar nada**. Regra do projeto: tudo grátis e sem prazo.
Feito na v0.9.6 (10/12/2026).

## 1. O que já está no site (v0.9.6)
| O quê | Para que serve | Onde |
|---|---|---|
| **Prévia do link** (imagem + título + frase) | Quando alguém manda o link no WhatsApp, Facebook ou LinkedIn, aparece um cartão bonito em vez de um link "cru". Parte 5: logo oficial e título novo ("O profissional certo, perto de você."). | `<meta property="og:...">` nas páginas públicas + `fotos/marca/compartilhar.jpg` (1200 × 630, 64 KB; o WhatsApp só mostra imagem de até 300 KB) |
| **Botão "Indicar a S.D"** (cliente) e **"Divulgar meu trabalho"** (prestador) | Abre o WhatsApp com a mensagem pronta + o link. É o boca a boca do lançamento (amigos e família em Indaiatuba). O prestador traz os próprios clientes. | Home de cada um. Textos em `configuracoes/config.js → indicar` |
| **Título e descrição para o Google** | O que aparece no resultado da busca. | `<title>` e `<meta name="description">` |
| **Dados estruturados** (Organização + Site) | O Google entende o nome, o logo e que a S.D atende o **Brasil** (não só uma cidade). | `home/index.html` (`application/ld+json`) |
| **Mapa do site** | Lista as páginas públicas para o Google. | `sitemap.xml` |
| **Convidar profissional** (busca sem prestador) | O cliente que não achou ninguém convida um profissional que conhece, pelo WhatsApp. Cada busca vazia vira um convite. | `localizar-prestador` · texto em `config.js → indicar.convidarPrestador` |
| **Resumo para divulgar** | Frase pronta só com números reais (pedidos, orçamentos, fechados, realizados, nota, tempo de resposta) para post e conversa. | Meu perfil (adm) → **Indicadores** → Copiar resumo |
| **"Não indexar"** nas páginas com login | O Google não mostra páginas que só têm o login. | `<meta name="robots" content="noindex">` (perfis, busca, Seus Serviços, Avaliações) |

## 2. O que fazer FORA do site (grátis)
Na ordem do que dá mais resultado no começo:

1. **Prestadores primeiro.** Sem prestador, o cliente entra e não acha ninguém. Chamar 10–20 prestadores conhecidos de Indaiatuba (eletricista, encanador, pintor…), cadastrar junto com eles e marcar **Verificado** (aba Usuários). Pedir que usem o **"Divulgar meu trabalho"** com os próprios clientes.
2. **Síndicos e condomínios (Cliente CNPJ).** Um síndico traz o prédio inteiro. Começar pelo seu condomínio. Mensagem curta + link (a prévia aparece sozinha).
3. **Status e grupos do WhatsApp** (família, bairro, condomínio): 1 mensagem por semana, com um caso real ("achei um eletricista a 2 km em 5 minutos").
4. **Instagram/Facebook da S.D** (perfil grátis): antes/depois de serviços (com autorização do prestador e do cliente; sem endereço nem rosto sem permissão).
5. **Google Search Console** (grátis): mostra quantas pessoas acharam a S.D no Google e com quais palavras. Passo a passo abaixo.
6. **Perfil da Empresa no Google (Google Maps):** **a S.D não se qualifica** — o Google só aceita empresa que atende o cliente **pessoalmente**. Quem pode (e deve) criar são os **prestadores** (atendem em domicílio). Dica para eles: colocar o link da S.D no perfil deles.

## 3. Google Search Console — passo a passo
1. Abra `search.google.com/search-console` com a sua conta Google → **Adicionar propriedade** → **Prefixo do URL** → cole `https://matteo-bormolini.github.io/SD-Online/`.
2. Escolha **Tag HTML** → copie a linha `<meta name="google-site-verification" ...>`.
3. Cole no arquivo `index.html` **da raiz**, no lugar do comentário "Google Search Console → cole aqui". Suba no GitHub e clique em **Verificar**.
4. Menu **Sitemaps** → digite `sitemap.xml` → **Enviar**.
- Não dá para usar `robots.txt`: o Google só lê esse arquivo na raiz do endereço (`matteo-bormolini.github.io/robots.txt`), que não é a pasta do projeto. Sem ele, o Google pode ler tudo; o "não indexar" das páginas resolve o resto.

## 4. ⚠️ Antes de ganhar dinheiro: sair do GitHub Pages
- As regras do GitHub Pages **não permitem** usá-lo como hospedagem grátis de negócio on-line ou site comercial. Para teste, tudo bem; para lançar e, depois, cobrar o Destaque, precisa mudar.
- **Opção grátis:** Firebase Hosting (o mesmo projeto do login e do banco), plano Spark sem cartão: 10 GB guardados e 360 MB por dia de tráfego, com domínio próprio e HTTPS. Medido na v0.9.6: a 1ª visita baixa ~140–160 KB **dos arquivos do site** (o Firebase e o mapa vêm de outros servidores) → 360 MB/dia dão para ~2.000 primeiras visitas por dia; quem volta usa o cache. Folga grande para o lançamento. Já estava planejado (decisões de 09/11).
- **Ao mudar de endereço, trocar em:** `configuracoes/config.js → enderecoPublico` · `index.html` (raiz) · `home/index.html` · `suporte/index.html` · `politica-privacidade/index.html`, `termos.html`, `privacidade.html` · `login-cadastro/index.html` (linhas `canonical` e `og:`) · `sitemap.xml`. Dica: buscar e trocar `https://matteo-bormolini.github.io/SD-Online/` em todos os arquivos.
- Mudança de hospedagem **não mexe nas regras do banco** (fica para depois, como combinado).

## 5. Como medir (sem custo e sem rastrear ninguém)
- **Tudo numa tela (v0.9.6 parte 5):** Meu perfil (adm) → **Indicadores**: contas, pedidos, funil (contato → orçamento → fechado → realizado → avaliado), por semana, por tipo de serviço e por prestador (tempo de resposta e nota). Botão **Baixar tabela (CSV)** abre no Excel.
- Cada "Atualizar dados" lê o banco 1 vez (a tela mostra quantas leituras). O plano grátis dá 50.000 leituras por dia.
- **Google:** Search Console (cliques e buscas).
- Ferramentas de "analytics" ficam fora: a Política de Privacidade diz que o site não usa cookies de propaganda nem de análise. Se um dia usar, a Política precisa mudar antes.

## 6. Recrutar prestadores (roteiro honesto)
- **Cada prestador cria a própria conta** e aceita os Termos. A S.D não pode cadastrar os dados de outra pessoa por ela (LGPD: o dono dos dados decide; e o aceite dos Termos é pessoal).
- **Não prometer vendas** (o Código de Defesa do Consumidor proíbe propaganda enganosa). Prometer o que o site faz: aparecer na busca da região, receber contatos no WhatsApp, juntar avaliações de quem contratou, grátis.
- Mensagem sugerida (WhatsApp, 1 a 1): *"Oi, [nome]! Estou lançando a S.D Serviços Digitais, um site grátis onde clientes da região acham prestadores, pedem orçamento e chamam direto no WhatsApp. Você entra no seu nome, sem pagar nada e sem taxa por contato. Quer ver? [link] Se quiser, eu te ajudo a fazer o cadastro agora pelo celular (leva uns 5 minutos)."*
- Ajudar ao lado da pessoa (ela digita os dados e a senha). Depois marcar **Verificado** (aba Usuários) e pedir que use **Divulgar meu trabalho** com os clientes dela.
- Começar pelos tipos com mais procura (aba Indicadores → Contatos por tipo de serviço) e pelas buscas vazias.

## 7. Provar que a S.D funciona
1. **Piloto de 30 dias** com 10–20 prestadores e alguns condomínios. Meta antes de divulgar: pedidos toda semana e prestadores respondendo.
2. **Números reais** na aba Indicadores (pedidos, % que responderam, fechados, realizados, nota, tempo de resposta). Só divulgar número que existe ("Resumo para divulgar" já faz isso).
3. **Depoimentos reais** com autorização por escrito (nome, foto e texto). Nunca inventar avaliação.
4. **Antes e depois** de serviços (com autorização de cliente e prestador; sem endereço e sem rosto).
5. Contadores na Home (ex.: "120 serviços realizados") **só** quando o número for real e atualizado.

## 8. Ideias para depois (não feitas: são coisas novas)
- **Notificação no celular (push):** junto com o app instalável (PWA). Grátis com um servidor pequeno (ex.: Cloudflare Workers) e chaves VAPID; no iPhone só funciona com o app instalado na tela. O Firebase Cloud Messaging sozinho também é grátis, mas enviar sem servidor próprio exige Cloud Functions (plano pago Blaze). Hoje: WhatsApp com mensagem pronta.
- Páginas públicas por serviço e cidade (ex.: "Eletricista em Indaiatuba") — é o que mais traz gente pelo Google, mas mostra conteúdo sem login (decidir antes).
- Instalar como aplicativo (PWA) — já está no "Ato final, Parte 2".
- Página "Sobre nós" com a história da S.D (dá confiança; precisa do texto do Matteo).
- Cobrança do Destaque (R$ 20/mês, decidido em 09/11) — só depois de sair do GitHub Pages e com o texto "Destaque · Patrocinado" (CDC art. 36).

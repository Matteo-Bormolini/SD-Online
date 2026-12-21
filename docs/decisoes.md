# Decisões do projeto

Registro com data. **A decisão mais nova vale.** As em aberto ficam no fim da seção 1.

## 1. Registro datado

### 21/12/2026 — v0.9.9 · E-mail oficial e rotinas automáticas (decisões do Matteo)
- **E-mail público da S.D:** `suporte.sdonline@gmail.com` (criado em 21/12). Trocado em todo o site, nos .md e nos README. O endereço planejado antes não foi criado. Sem domínio próprio por enquanto. A versão dos textos (`legal.versao`) **não** muda: só o contato mudou, ninguém precisa aceitar de novo.
- **Pesquisa de campo** com prestadores de Indaiatuba antes de seguir (5 perguntas). Domínio pago só se a pesquisa mostrar que o app faz falta em Indaiatuba e região.
- **Ordem até o lançamento:** pesquisa de campo → conferir a limpeza automática → **teste real logo após a pesquisa** → exemplos da aba Divulgações: **deixar 1 ou 2** e apagar o resto → ligar **Conferir CPF e CNPJ** assim que possível → limpeza do código, compactar e PWA → v1.0.0.
- **Versões:** cada versão tem um número só, sem "parte 1 / parte 2" no nome (o Matteo divide o trabalho, a versão continua uma).
- Chave da conta de serviço trocada (21/12). Worker conferido no Perfil do adm: avisos e limpeza rodando (21/12, 09:05).

### 18/12/2026 — Worker no Cloudflare (Matteo)
- **Limpeza automática no minuto 05 de cada hora** (antes 17), de hora em hora para usar o limite grátis do dia (cada vez limpa 1 dos 9 tipos; cada tipo 2 a 3 vezes por dia). Os outros minutos continuam com os avisos no celular.
- Worker `sd-rotinas` criado na conta pessoal do Matteo no Cloudflare (trocar para a conta da plataforma depois).
- **Chave da conta de serviço:** nunca colar em chat, e-mail ou GitHub. Se vazar, apagar no Google Cloud (Contas de serviço → Chaves) e criar outra.

### 16/12/2026 — v0.9.8 parte 2 (decisões do Matteo)
- **Senha:** mínimo **8** para senha nova ou trocada (cadastro, convite, nova senha, editar perfil). Entrar e "confirmar a senha" aceitam as antigas: adm e Master continuam com 6 por enquanto. A política de senha do Firebase fica em 6 (subir para 8 no modo "Exigir" pode barrar quem tem senha antiga).
- **Prestador autoriza o WhatsApp no cadastro:** caixa "Autorizo mostrar meu WhatsApp" começa desmarcada. Sem autorizar, o WhatsApp não aparece e o cliente usa "Pedir contato" (por isso o botão continua). Muda depois em Meu perfil → Mostrar meus contatos. Privacidade/Termos versão 2026-12-16.
- **Orçamentos por serviço:** sem limite rígido. Até 3 prestadores é livre; a partir do 4º, confirmação com quantos já tem e link para a aba Serviços.
- **Convite:** "Esqueci a senha" na página do convite; aviso "use um e-mail sem conta na S.D" (convite e bloco Funcionários).
- **Campo-isca: mantido.** Barra robôs simples que preenchem formulários; não custa nada e não atrapalha ninguém. Os robôs que chamam o Firebase direto são barrados pelos limites por dia nas regras.
- **Tirados:** `seguranca/permissoes.json` (não estava vazio, mas nada lia), pasta `chaves-api/` (só um modelo de `.env`, sem uso: o site não tem servidor com `.env`) e selos "Em breve" das lojas.
- **Chave do Firebase restrita ao site: feito em 16/12** (Sites: `https://matteo-bormolini.github.io/*` e `https://plataforma-sdonline.firebaseapp.com/*`; restrições de API sem mudança). Conferido ao vivo: o site e o login funcionam; outro site é recusado. O Google avisou uso da chave para geocodificação do Google, que o site não usa (usa OpenStreetMap).

### 15/12/2026 — v0.9.8 · Pontos que faltavam para o MVP (decisões do Matteo)
- **Conferir CPF e CNPJ:** liga por último (antes de abrir ao público).
- **Master:** UID `h2c7HdR87JNyQwGqGSjvblwZYCz2` (conta principal) já fica nas regras. No banco o Master continua `tipo = adm` (certo); a marca `master: true` é gravada pelo site.
- **Caixa "Autorizo exibir" (CNPJ e Prestador) retirada:** era gravada e não mudava nada. O que aparece é o mínimo para o serviço funcionar (execução de contrato) e está escrito no cadastro e na Privacidade. Quem decide o resto são os botões (Prestador: Mostrar meus contatos e Localização · CPF: bairro). **As regras do banco garantem:** cartão com WhatsApp ou ponto no mapa é recusado com o botão desligado. Quem não quer aparecer nem com o mínimo: Excluir perfil.
- **"Compare preços do mercado" retirado** (informação falsa: a S.D não pesquisa preços fora). Agora: "Orçamentos de equipamentos e materiais". A única comparação é entre os orçamentos que os prestadores mandam.
- **Chave do Firebase:** restringir ao endereço do GitHub Pages (fixo e grátis) + firebaseapp.com. Domínio próprio só se o projeto seguir (aí é só acrescentar a linha). Login com `strict-origin` (antes `no-referrer`, que quebraria com a chave restrita).
- **Cloudflare (Worker):** grátis, liga seguindo `servidor/README.md`.
- **E-mail:** e-mail empresarial (domínio próprio) só se o projeto seguir. A caixa Gmail suporte.sdonline@gmail.com é grátis.
- **Prestadores reais:** só depois de decidir se o projeto segue.
- **Sem advogado** para os textos legais.
- **Regras do banco:** o texto completo vai no chat **só quando o Matteo pedir** (antes: a cada mudança).
- **Avisos no celular:** chave pública colada em `config.js` (o bloco já aparece nos perfis; os avisos chegam quando o Worker for ligado, previsto para 16/12).
- **Comparar orçamentos:** o Matteo entende que é de **até 4 prestadores**. Conferido em 15/12: o código hoje compara todos os orçamentos do pedido, sem limite. Decisão pendente: criar o limite ou não.

### 11/12/2026 — v0.9.7 · Segurança e confiabilidade (decisões do Matteo)
- **Master = a conta principal do Matteo** (depois ele cria uma conta só para o Master). Fica fixo nas regras pelo UID (`MASTER_UID()`); ninguém muda, suspende ou exclui o Master pelo site.
- **Hierarquia:** Cliente (cliente-cpf) · Empresa (cliente-cnpj) · Prestador · Administrador · Master. Adm só faz o que o Master liga: Contas · Excluir contas · Moderação · Comandos do site · Divulgações · Indicadores · Registro de todos.
- **Excluir conta:** adm com a permissão dada pelo Master, só conta **suspensa**, com motivo, digitando EXCLUIR e com a senha.
- **Sessão do adm/Master:** entrar de novo com a senha a cada **30 dias**. Ações críticas pedem a senha de novo (15 min). Todos ganham **Sair dos outros aparelhos**.
- **Anti-robô sem Google:** campo-isca + tempo mínimo no cadastro + limites por dia nas regras (fotos 40, contatos 30, denúncias 5, avaliações 10). App Check/reCAPTCHA **não** (o grátis para o site ao passar de 10 mil verificações/mês).
- **Registro do adm** guardado 5 anos; ninguém apaga pelo site. **Denúncias:** quem denunciou lê a própria (LGPD); prestador só denuncia avaliação do próprio perfil.
- **Selo Verificado com critério público** (Termos, item 8): CNPJ ativo conferido na hora, razão social igual à da Receita e telefone confirmado.
- Textos legais: versão **2026-12-11** (todos aceitam de novo ao entrar).

### 10/12/2026 — v0.9.6 parte 5 · Marca oficial, prova de que funciona e confiança (pedidos do Matteo)
- **O que a S.D é:** liga cliente e prestador (intermedia o **contato**). **Não faz manutenção** e **não é só de Indaiatuba** (cidade inicial; serve qualquer região). Nenhum título fala de manutenção ou de cidade.
- **Título da Home (escolha do Matteo):** "O profissional certo, perto de você." · frase: "Compare orçamentos e chame direto no WhatsApp. Grátis para quem contrata."
- **2 motivos para usar a S.D (bloco "Por que a S.D?"):** 1) só avalia quem contratou pela S.D e confirmou o serviço; 2) orçamentos lado a lado e conversa direta no WhatsApp, sem intermediário e sem pagar nada para usar. Só promete o que o site já faz (não promete vendas).
- **2 imagens oficiais:** **logo da marca** = losangos vinho com borda creme e dourada (barra, rodapé, Google, prévia do link); **ícone do app** = quadrado vinho com losangos brancos (aba do navegador, atalho no celular, futuro app). Fundo branco da logo não existe (só os losangos).
- **Avisos fora do site:** agora pelo **WhatsApp com mensagem pronta** (grátis, sem servidor) depois de "Fechei com este", do orçamento salvo e do "Concluído". **Push no celular** junto com o app instalável (PWA, Ato final parte 2): precisa de servidor grátis (ex.: Cloudflare Workers) e, no iPhone, do app instalado. A S.D continua **sem guardar o telefone do cliente**: o prestador escolhe a conversa no WhatsApp.
- **Tempo de resposta:** calculado com as datas do servidor (contato → resposta), **mediana**, mostrado na busca e no perfil só com **3 ou mais respostas**. Quem grava é o **adm** (aba Indicadores), não o prestador (não dá para inventar). Precisa das regras novas.
- **Denunciar:** botão nos lugares que o cliente mais vê (perfil do prestador, cartão da busca, orçamento, avaliações). 1 denúncia por pessoa para cada alvo; só o adm lê; apagada em 1 ano. Sem as regras novas, vai por e-mail.
- **Painel do adm (aba Indicadores):** números reais por semana, sem estimativa. Contato conta na semana em que o cliente chamou. Gráficos feitos à mão (SVG, sem biblioteca). Cores: 1 série = vinho; 2–3 séries = azul, laranja, verde-água (testadas para daltonismo).
- **Prazo do prestador para responder:** **10 dias** (`firebase/pedidos.js → REGRAS.diasParaResponder`). O anti-spam (mesmo cliente + mesmo prestador) é que é de 7 dias.
- **Cobrança:** nada é cobrado enquanto o site é versão de teste.
- **Regras do banco:** não mexidas (pedido do Matteo). Lista do que falta: `docs/regras-pendentes.md`.

### 10/12/2026 — v0.9.6 · Organização, identidade e dados legais (pedidos do Matteo)
- **Responsável (controlador):** Matteo Carrion Bormolini, Indaiatuba/SP. **Sem CPF nas páginas** (a LGPD, art. 9º, pede identificação e contato do controlador; para o site grátis, nome + cidade + e-mail bastam). Sem CNPJ por enquanto; se abrir, preencher `config.js → legal.documento` e a linha volta sozinha. Revisar com advogado antes de cobrar o Destaque (Decreto 7.962/2013 pede CPF/CNPJ de quem vende pela internet).
- **E-mail público único:** `suporte.sdonline@gmail.com` (Termos, Privacidade, denúncias e Suporte), em `config.js → legal.email`. O Gmail não aceita hífen nem "_" no nome (só letras, números e ponto). **Criar a conta ANTES de subir a v0.9.6.** O e-mail da faculdade saiu do site.
- **CPF:** o Matteo confirmou de novo (10/12) que o CPF **não** aparece nas páginas.
- **Versão dos textos:** `legal.versao` = 2026-12-10 (o responsável mudou de `[ ]` para o nome) → contas logadas aceitam de novo pelo pop-up.
- **Home em 3 segundos (objetivo da primeira impressão):** o visitante precisa responder O que é? (plataforma para encontrar prestadores de serviço) · Para que serve? (encontrar profissionais e pedir orçamentos) · Como começo? (escolhendo o serviço). Topo novo: título "Encontre prestadores de serviço perto de você" + cartões dos 9 serviços.
- **Como o visitante começa:** escolhe o serviço → entra ou cria a conta → cai na busca daquele serviço. **Continua sem ver prestadores sem conta** (regras do banco e Política de Privacidade não mudam).
- **Linguagem igual:** "Criar conta" em todo o site (saiu "Criar login"); tipos de conta com 1 linha dizendo para quem é.
- **Identidade visual ("vamos ser reconhecidos pela aparência"):** todas as páginas precisam parecer do mesmo site. Fonte **Inter dentro do site** (igual em todo aparelho). Cores bege/vinho/branco/preto mantidas. **3 cantos só** (12 px cartão · 8 px caixa interna · 8 px botão e campo). **4 tipos de botão** (normal, principal, perigo, escolhido). **Mesmo topo** em todas as páginas (título 28/24 px à esquerda). Regra de ouro: cor, canto, sombra e botão só pelos tokens do `base.css` (manual: `docs/padrao-global.md`).
- **Celular:** barra com no máximo 3 botões, nenhum ícone sem nome; tema e Sair dentro do menu.
- **Fotos padrão dos perfis** (pessoa, prédio, engrenagem) e as iniciais do adm ficam como estão (mesmo estilo vinho sobre bege).
- **Facilidade de uso comprovada (parte 4):** regras fixas — botão ≥ 44 px no celular, letra ≥ 14 px (etiquetas 12 px), erro do formulário ao sair do campo, 0 problemas no axe-core. Exceção: 2ª linha da busca em 13 px (blocos compactos, 04/12).
- **Divulgação sem custo (parte 4):** prévia do link, dados para o Google, sitemap e botões de indicação pelo WhatsApp no site. A S.D **não** se qualifica para o Perfil da Empresa no Google (só para quem atende pessoalmente); os prestadores sim. Sem ferramenta de análise (a Política diz que não há cookies de análise).
- **Hospedagem:** o GitHub Pages não permite site comercial → antes de lançar/cobrar, mudar para o Firebase Hosting (grátis, plano Spark). Fica para a Parte 2 do Ato final; regras do banco não são tocadas agora (pedido do Matteo).

### 04/12/2026 — v0.9.5 · Ajustes das páginas + site mais rápido (pedidos do Matteo)
- **Localizar prestador (computador):** grade 2 × 2 — **Filtros | Mapa** (mesma altura) · **Lista | Prestador selecionado** (mesma linha). Mapa e cartão **parados** (antes o mapa "andava" com a página); só a lista rola. Celular: Filtros → Lista → Mapa → Cartão (como antes).
- **Blocos menores** para 40+ prestadores da mesma área: nome em 1 linha (cortado com "…") e 1 linha com bairro · km · nota · "Atende sua região". A cidade some quando é a mesma do cliente.
- **Marcar/desmarcar:** 1º clique marca, 2º clique desmarca (também no ponto do mapa); **Limpar filtros** desmarca; filtro que esconde o marcado desmarca. Ao desmarcar, o mapa **volta para o ponto do cliente** (sem ponto: mostra todos).
- **Selos em ícone** no canto superior direito do bloco e do cartão: **✓ verde** (estilo Instagram, em verde) = Verificado · **P em círculo vermelho** = Destaque. Nome aparece no mouse ou no toque. "Atende sua região" continua em texto.
- **"Destaque pago" → "Destaque"** para o cliente (legenda, selo, Política de Privacidade, textos do adm). Hoje o destaque não é cobrado (marcado pelo adm). **Quando for cobrado:** o CDC (art. 36) exige que o anúncio seja fácil de reconhecer → trocar `config.js → destaque.rotulo` (ex.: "Destaque · Patrocinado"); os Termos já prometem isso.
- **Pesquisa da página inicial desligada** até existir IA/machine learning que entenda o pedido. Comando novo do adm **Pesquisa página inicial** (aba Administração → Clientes), começa **desligado**; campo `configuracoes/site.pesquisaInicio` (regras v0.9.5, área 40).
- **Sino:** botão **Apagar lidos** (com confirmação; só avisos do banco já lidos; lembretes ficam). Regras: já permitido desde a v0.8.0 (área 60).
- **Lentidão (~5 s):** medida no site publicado em 04/12. Causa: tudo em fila e muito para baixar na 1ª visita — arquivos do GitHub Pages (~20 pequenos) → Firebase (~700 KB, só começava depois do `firebase.js`) → conferência do login no Google (~0,35 s) → leituras do banco uma depois da outra → **mapa (~1 MB) só depois da lista**. Não é falha de segurança. Solução grátis: Firestore **Lite**, Firebase baixado junto com a página, mapa baixado ao abrir a busca, leituras em paralelo. Próximo passo possível (não feito): hospedagem com cache longo (Firebase Hosting ou Cloudflare Pages, grátis) — o GitHub Pages guarda os arquivos só 10 min.

### 03/12/2026 — v0.9.4 · Aba Usuários do adm (pedidos do Matteo + sugestões do Claude que ele pode tirar)
- **Separação mantida:** aba **Administração** = só comandos do site todo. Nova aba **Usuários** = tudo de cada pessoa. Tipo separado como na Administração: **Todos · Clientes (CPF/CNPJ) · Prestadores · Adm**.
- **Uma página com todas as contas:** busca, tipo, situação, letra A–Z e ordem; cada linha com **criada em** e **último acesso**. A lista só é lida quando a aba é aberta (economiza leituras).
- **Último acesso** (`usuarios.ultimoAcesso`): hora do servidor, gravada ao entrar e no máximo 1 vez por hora com a sessão aberta (`MINUTOS_ULTIMO_ACESSO`, firebase.js). Sem IP e sem páginas visitadas. Contas antigas mostram "ainda não registrado" até entrarem de novo. Política de Privacidade ganhou a linha (versão dos textos **não** mudou).
- **Desativar = Suspender** (botão **Conta ativa**): sem servidor pago, o site não desliga o login. As regras barram tudo da conta suspensa (`logado()`), menos ler o próprio perfil; a tela avisa "Conta suspensa — fale com o Suporte" e sai. Prestador some da busca e não recebe contato novo. O CPF/CNPJ continua reservado. Motivo só a administração vê. Para bloquear também o login: console (Authentication → Desativar).
- **Verificado e Destaque** por prestador: vão para o perfil **e** para o cartão público no mesmo envio; a busca e o perfil público mostram. "Mostrar destaques" (Administração) continua ligando/desligando todos. Cobrança do destaque: depois do MVP.
- **CRUD:** criar conta pelo adm **não** (cada pessoa cria a sua, com aceite e e-mail confirmado; adm novo continua pelo console). Ver (painel com os dados, nunca a senha), editar dados básicos (nomes, responsável, "Sobre" do prestador e telefone principal) e **excluir a conta inteira** (mesmo que "Excluir perfil" da pessoa; o login some na próxima tentativa de entrar).
- **Liberação de acesso:** link de nova senha (a pessoa cria a senha), apagar cadastro pendente (e-mail nunca confirmado) e liberar CPF/CNPJ reservado sem conta. CPF/CNPJ usado por outra pessoa numa conta que existe: suspender e, confirmado, excluir.
- **Contas de adm:** só leitura na aba (nem a própria); regras: adm não suspende nem exclui outro adm. Perfil Master (US47) depois do MVP.
- **Sugestões do Claude** (o Matteo pode tirar): contadores nos botões de filtro, busca por telefone/cidade, ordem por último acesso (achar contas sem uso), motivo da suspensão, "Ver cartão público" e "Escrever e-mail".
- **Custo:** cada pedido ao banco que antes não lia o perfil passa a ler 1 vez (para conferir a suspensão). Apagar fotos não ganhou essa leitura (o "Excluir perfil" apaga até 400 de uma vez).

### 02/12/2026 — v0.9.3 · Termos de Uso e Política de Privacidade (pedidos do Matteo)
- **1 documento por página:** `termos.html` = **Termos de Uso** (o antigo "Termo de responsabilidade" virou a seção 8, Limitação de responsabilidade, em destaque) · `privacidade.html` = **Política de Privacidade** (a "Política da empresa" saiu; o essencial dela já está nos 2 textos). Nomes padronizados em todo o site.
- **Identificação ainda não decidida (MVP):** responsável, CPF/CNPJ, cidade e e-mail ficam entre `[ ]`, num lugar só: `configuracoes/config.js → legal`. Sem advogado por enquanto; revisão antes da v1.0.0.
- **Aceite:** caixa obrigatória no cadastro ("Li e aceito os Termos de Uso, li a Política de Privacidade e declaro ter 18 anos ou mais") + pop-up para quem ainda não aceitou a versão atual. A Política é "li" (ciência), não "aceito": os dados não são tratados com base em consentimento genérico.
- **Versão dos textos** = `legal.versao` (data). Mudou algo importante → troca a data e avisa nos Comunicados; todos aceitam de novo.
- **Regras v0.9.3:** `aceite` só a própria conta grava (hora do servidor), ninguém apaga, o adm não muda o de outra conta. No cadastro (passo 1) é opcional nas regras, para não travar quem já tinha cadastro pendente; o pop-up cobre quem ficou sem.

### 01/12/2026 — v0.9.2 · ajustes da auditoria (pedidos do Matteo)
- **"Fechei com este" antes do orçamento: pode.** O cliente pode ter fechado direto, fora do app; no site é só uma **anotação** (o orçamento continua informativo).
- **Serviços concluídos** (perfil do prestador) sobe **sozinho** quando o cliente **confirma** o serviço (Prestados). O número fica no cartão público (`vitrine.servicosConcluidos`) e só o cliente daquele serviço soma +1, no mesmo envio da confirmação (regras área 25). Serviços confirmados antes da v0.9.2 não entram no número que o cliente vê.
- **9 arquivos antigos** saem do GitHub (não eram usados, mas ainda abriam no site): `localizar-condominios/` (4), `CONTEXTO-PARA-IA.md`, `home/sobre.html`, `politica-privacidade/responsabilidade.html`, `suporte/assistente.js`, `suporte/assistente-regras.md`.
- **Eventos de teste** ("TESTE Claude… (apagar)") ficam no banco por enquanto. Saem junto com os exemplos ilustrativos, na última versão antes do MVP.
- **Releases:** todos os títulos no padrão "vX.Y.Z — Nome" (travessão). A release da tag `v0.7.0` perde o "alpha": **v0.7.0 — Firebase ligado**. Versões sem release própria ficam anotadas em `versoes.md`. "Anterior · Próxima" de cada release aponta para a release que existe.
- **Mesma versão v0.9.2** (pedido do Matteo): ajustes da auditoria + filtro por avaliação + fotos do serviço finalizado.
- **Filtro por avaliação** (busca): "Avaliação" = Qualquer · ★ 3 ou mais · ★ 4 ou mais · ★ 4,5 ou mais. A média do prestador usa **só as avaliações deste tipo de serviço** (média por área), lidas 1 vez ao escolher o tipo. Sem avaliação na área: "Sem avaliações" e some quando há nota mínima. Nota aparece na lista e no cartão.
- **Fotos do serviço finalizado** (US54/US25): o **cliente** junta as fotos ao **confirmar** o serviço (ou depois, em Serviços realizados → "Adicionar fotos"). **Opcionais, até 6**, enquanto não houver Storage pago (mesma regra das fotos do pedido, 18/11); o interruptor `fotosServicoObrigatorias` / `FOTOS_SERVICO_OBRIGATORIAS()` passa a exigir **2**. O prestador vê as fotos no cartão do serviço em Prestados. Saem junto quando o cliente apaga o serviço ou a conta.

### 30/11/2026 — v0.9.1 · página Avaliações (sugestão do Claude; o Matteo pode mudar depois)
- **Página própria** (não é um filtro da busca). A busca ganha o **filtro por avaliação** logo depois.
- **Separada por área do serviço** (os mesmos tipos da busca), em blocos dentro de blocos: **Área → Prestador → Avaliação**. Áreas abrem e fecham; cada prestador mostra 3 e "Ver mais".
- **Filtros:** área, prestador (nome), nota, ordem (mais recentes, maior/menor nota), só com comentário, só as minhas (cliente), só sem resposta (prestador).
- **Cada conta vê uma página:** cliente = "Para avaliar" + todas; prestador = Resumo + só as que recebeu, com **Responder**; adm = todas + **Excluir** (moderação: ofensa, dado pessoal, propaganda).
- **Regras:** só quem teve o serviço **confirmado** avalia, **1 vez por serviço**; estrelas 1–5 + comentário opcional (500 letras); quem avaliou pode **editar** ou **excluir**; prestador responde 1 vez (edita ou apaga).
- **Anonimato:** a avaliação **não guarda** quem avaliou nem o orçamento, e a data é **só o mês**. A ligação avaliação ↔ serviço fica num documento **privado** do cliente (`avaliacoesFeitas`). O nome só aparece se o cliente marcar.
- **Média:** calculada na tela com as avaliações lidas (sem gravar). O campo antigo `usuarios.avaliacao` deixa de ser usado.
- **Excluir a conta** apaga as avaliações feitas (cliente) ou recebidas (prestador).
- **Onde abrir:** botão **Avaliações** na Home do cliente e do prestador; "Ver todas" no perfil do prestador; link **Avaliar** em Serviços realizados. O menu do topo continua com 5 itens.

### 30/11/2026 — v0.9.0 · busca finalizada (pedidos do Matteo)
- **Filtros da busca** (substituem os de 18/11): **nome** · **Localização** (até 5/10/20/50 km ou **Minha região**) · **Dias** (Seg a Sex / Sáb e Dom) · **Horário de atendimento** (barra com início e fim, de 00:00 a 23:59, como o filtro de preço das lojas) · **Atende emergência**. Dias e horário conferem **todas** as faixas de horário do prestador.
- **Filtro de preço da visita retirado.** O preço continua no cartão, no perfil e no aviso de cobrança.
- **Botões:** Limpar filtros · Do mais perto · Do mais longe. Sem a localização do cliente: ordem alfabética.
- **"Atende sua região"** (etiqueta + filtro): o cliente está dentro do raio de atendimento do prestador ou a cidade do perfil do cliente está nas cidades que ele atende.
- **Filtros e ordem ficam no endereço da página** (US20): voltar do perfil do prestador não perde nada. Sem botão "Voltar à busca" no perfil.
- **Página "localizar condomínios" não existe mais** e o **mapa dos clientes em Seus Serviços (US45) foi retirado**: expõe quem não precisa. O prestador nunca vê mapa de clientes.
- **Exemplos ilustrativos** (aba Divulgações) e imagens `fotos/divulgacoes/exemplo-*.webp`: apagar **na última versão antes do MVP**.
- **Versões do Ciclo 4:** v0.9.0 = busca finalizada · v0.9.1 = página Avaliações.
- Backlog sem as histórias que não serão mais usadas (US19, US21, US36, US45).

### 27/11/2026 — v0.8.7 · verificação das páginas (pedidos do Matteo)
- **Pasta renomeada:** `localizar-condominios/` → `seus-servicos/` (mesmo nome do menu).
- **Filtro por avaliação** na busca volta (retirado em 18/11): entra **logo depois da página Avaliações**, no Ciclo 4.
- **Segurança e LGPD terminam no Ciclo 5:** textos legais (Ciclo 4 ou 5), revisão final e canal de contato no Ciclo 5. O Ciclo 6 fica só com o lançamento.
- **`CONTEXTO-PARA-IA.md` retirado** do GitHub: o objetivo foi para o README principal e as regras técnicas para `docs/guia-tecnico.md`.
- **README do Firebase** só com o uso do dia a dia + o que faz e a situação; detalhes técnicos em `docs/guia-tecnico.md` (seção 13).
- **Fotos e marca:** logo e fotos padrão continuam provisórias; a logo oficial será criada depois (não impede o MVP).

### 26/11/2026 — v0.8.7 (pedidos do Matteo)
- **Quadro do prestador** sai do perfil e vai para a página **Seus Serviços** (`localizar-condominios/`), em blocos: Resumo (4 números) · Quadro · Encerrados (fechado). Celular: uma etapa aberta por vez. O perfil fica com empresa, fotos e avaliações.
- **Suporte enxuto:** 5 perguntas frequentes em sanfona, 3 dicas de segurança e prazo de resposta. Assistente fica para depois (IA, US40).
- **Rodapé:** 2 links — Termos de uso (Termos + Termo de responsabilidade) e Privacidade (Política de privacidade + Política da empresa). Páginas só com os títulos; textos no **Ciclo 4 ou 5**. Menu "Políticas" continua.
- **Sobre nós** retirado (página e menu).
- **Avisos apagados em 30 dias:** continua sem TTL do Firestore. O site apaga quando a pessoa entra. Se o banco crescer demais, o jeito de guardar será revisto.

### 19/11/2026 — Home do prestador (v0.8.2 · US46)
- Home **só informativa**: Comunicados da S.D → Agenda de eventos → Grupos e comunidades. Conceito interno "Comunidade e Networking Profissional" (só comentário no código).
- Não repete o Perfil (contatos, orçamentos, serviços e dados da empresa ficam lá).
- Eventos: **gerais** ou por **atividade** (principal ou secundária), usando a lista única de serviços (`config.js → servicos`). Sem lista nova de categorias.
- Conteúdo: coleção `divulgacoes`, **só o adm** cadastra, pelo Firebase Console (sem painel novo). Sem dados fictícios no site; prévia com dados fictícios só fora do repositório.
- Regras do banco conferem o público (área 80). Plano B pronto (`SEGMENTAR_PUBLICO()`), caso a consulta por atividade seja negada no teste real.
- Imagens: só arquivos da pasta `fotos/divulgacoes/` ou imagem em texto (links de outros sites bloqueados: rastreamento).
- Pós-MVP (não feito): divulgação paga de eventos e grupos (US64/US65), capacitação (US66), "Confirmar que vou" (US67). LGPD: organizador só recebe números agregados; textos legais com advogado antes de cobrar.

### 18/11/2026 — Ciclo 3 · fluxo "Contato registrado" (v0.8.0)
- **Fluxo trocado** (substitui o de 09/11): o cliente chama pelo WhatsApp (ou "Pedir contato") e o site **registra o contato**; o prestador responde "Fez orçamento?" (Não → Encerrados; Sim → formulário). O site **não** faz o orçamento no lugar das partes; ele é **informativo**.
- **Orçamento padrão = informativo** (valor, visita, visitas, materiais, mão de obra, funcionários, início, duração, validade, observações). Sem dependência nem cobrança.
- **Aviso de cobrança** antes do WhatsApp: visita técnica (campo novo no perfil do prestador), taxa extra das secundárias e "a S.D não participa da negociação". Repete só depois de **7 dias** (anti-spam também nos avisos).
- **Regra dos 10 dias** vale só para o prestador responder (Contatos). O cliente vê um **aviso sutil** para chamar de novo ou procurar outro. O bloco do cliente **não expira**; lembretes no 3º, 7º e 15º dia.
- Cliente: bloco **"Em orçamento — ainda não realizado"** em Serviços; **"Fechei com este"** manda os outros para Encerrados do prestador ("Cliente escolheu outro"); **"Não fechei com nenhum"**.
- Finalizar: **prestador marca concluído → cliente confirma**. Avaliação **só de quem realizou o serviço** (Ciclo 4).
- **Quadro**: Contatos · Orçado · A realizar · Prestados + Encerrados (lixeira = arquivar; apagado em 1 ano).
- **Central de avisos** (sino) no banco (coleção "avisos", apagados em 30 dias). E-mail/celular = pago (pausado).
- **Filtros**: nome, horário (1º horário + "Atende emergência"), distância, preço da visita (não cobra = R$ 0; não informado só em "Qualquer preço"). Filtro por avaliação **retirado**.
- **Fotos grátis**: compactadas no próprio banco (coleção "fotos", 1 por documento, WebP 0,80 até 1080 px; iPhone: JPEG; campo `url` reservado). AVIF e "só URL" ficam para quando houver Storage (pago). Fotos do pedido **opcionais** até pagar; depois voltam a ser obrigatórias (US13).
- **LGPD**: o registro guarda só IDs, nome de exibição (primeiro nome ou empresa), região (bairro só com autorização do CPF), serviço, datas e orçamento. Apagado em 1 ano; ao excluir a conta, apaga fotos, contatos e avisos que as regras permitem.

### 17/11/2026 — v0.7.9 (testes do Matteo com contas reais)
- **Sem dados fictícios** em nenhuma página (perfis, Home, busca, mapa, login, recuperação de senha). Modo demonstração retirado do código.
- **Regras do banco organizadas por área**, com título padrão (`Perfil_CPF: Editar`, `Cadastro_CNPJ: Criar`…). Cada tipo de conta edita só os próprios campos.
- **Aceito:** nomes com números; "Sobre" com espaços.
- **Bloqueado:** especialidade repetida (vira lista sem repetição), horário em texto livre (vira dias + horas), ano livre (lista de 1975 até o ano atual).
- **Especialidades = "Atividades secundárias"**, escolhidas da lista única de serviços (`configuracoes/config.js`). O cliente vê o aviso: podem ter taxa complementar/adicional, combinada direto com o prestador.
- **Região de atendimento:** distância + cidades escolhidas da lista oficial do IBGE (grátis, sem chave).
- **datahora:** um só componente para todo campo de data/hora (digitar, rodinhas, calendário).
- **Horário de visitas do CNPJ é opcional.**
- **Avisos do topo:** "Finalize seu cadastro" (esquerda) + "Urgente: logo" (direita, prestador); somem quando não há pendência.
- **Foto de perfil:** reduzida para 256 px no navegador e salva no próprio perfil (o Cloud Storage é pago). Fotos de trabalhos/local continuam só na tela.
- **Mapa:** endereço → ponto pelo Nominatim (OpenStreetMap, grátis; 1 pedido por segundo, só quando o endereço muda). Cliente: ponto do perfil ou GPS (com permissão, não salvo). Ponto público do prestador aproximado (~110 m). Prestador com localização desligada não aparece.
- **Vitrine:** cópia pública do prestador (coleção `vitrine`) que só clientes e o adm leem; outro prestador não lê.

### 13/11/2026 — segurança do banco (v0.7.6)
- **Cadastro em 2 passos:** preenche tudo → recebe o link → ao clicar, o perfil e a reserva do CPF/CNPJ são criados. Antes de confirmar, os dados ficam em `cadastrosPendentes` (só o dono vê) e **nenhum CPF/CNPJ fica reservado**. Substitui "E-mail não confirmado" de 11/11.
- **CPF/CNPJ conferido no servidor:** com o botão "Conferir CPF e CNPJ" ligado, as regras do banco conferem os dígitos verificadores (também o CNPJ com letras). Desligado = modo teste.
- **CPF real (existe e é da pessoa):** não há API grátis (Serpro é paga). Se alguém usar o CPF/CNPJ de outra pessoa, o dono fala com o Suporte e o adm libera a reserva.
- **CNPJ ativo conferido sem dar para pular:** precisa de código no servidor (Cloud Functions = plano pago; ou Cloudflare Worker grátis). Fica para depois do MVP. Até lá: consulta na tela + selo `verificado` só pelo adm.
- **Tipo da conta travado (opção B):** a reserva do CPF/CNPJ guarda o tipo da conta; o perfil precisa ser igual. Excluir conta apaga perfil + reserva juntos. Trocar de tipo = excluir a conta e cadastrar de novo.
- **Limite de tamanho em cada campo** (regras do banco, bloco 1 "LIMITES") e lista fechada de campos do perfil.
- **CSP** (Content-Security-Policy) em todas as páginas. Explicação: `seguranca/csp.md`.
- **E-mail já cadastrado:** o cadastro avisa que o e-mail já tem conta e indica "Esqueceu a senha?" (limite do Firebase; aceito).

### 11/11/2026 — fechamento do Ciclo 2 (v0.7.5)
- **Nada pago no MVP.** Nem plano com cartão "grátis até um limite" (Blaze). O que só funciona pagando fica **pausado** em "Pós-MVP · precisa pagar" (backlog, seção 2): cookie HttpOnly, selo automático de CNPJ, limpeza automática de contas, fotos no Storage, SMS, domínio.
- **Senha:** mínimo **6** fica (decisão do Matteo: facilidade de uso). Segunda verificação no login → pós-MVP (US60).
- **Política de senha do Firebase:** modo **Exigir**, mínimo 6, máximo 128, sem exigências de caracteres (estava desligada).
- **E-mail confirmado (padrão, substituído em 13/11 pelo cadastro em 2 passos):** sem confirmar, a pessoa entra, vê/edita o próprio perfil e pode excluir a conta. Tudo que envolve **outra pessoa** (aparecer na busca, pedir orçamento, orçar, avaliar) exige e-mail confirmado (regra do banco `emailConfirmado()`). Aviso com "Reenviar" em todas as páginas.
- **CPF:** só dígitos verificadores (não existe API pública grátis de CPF).
- **CNPJ do prestador:** consulta grátis no navegador — **CNPJá** (principal) e **CNPJ.ws** (reserva), sem chave. Só **bloqueia** CNPJ baixado/inapto/suspenso/nulo. Não achou, nome diferente ou API fora do ar → entra e fica para o adm. Guardado no perfil (`cnpjConsulta`): fonte, situação, MEI, nome da Receita, CNAEs e data. O **selo** (`verificado`) só o adm dá, pelo console (fila no site = pós-MVP).
- **Botão do adm "Conferir CPF e CNPJ"** (aba Administração): desligado = **modo teste** (aceita qualquer CPF/CNPJ com o tamanho certo). Salvo em `configuracoes/site` no banco; todos leem, só o adm muda.
- **Cadastro que parou no meio** (login sem perfil): ao tentar entrar, o login é apagado e a pessoa cria de novo; ao cadastrar de novo com o mesmo e-mail e senha, o login é reaproveitado.
- **Versão do fechamento do Ciclo 2: v0.7.5** (pedido do Matteo). Ciclo 3 continua v0.8.0.

### 11/11/2026 — servidor: Firebase (Ciclo 2 · Contas reais)
- **Servidor:** **Firebase**, plano grátis (Spark): Authentication + Firestore. Site continua no **GitHub Pages**.
- **Login do MVP: só e-mail + senha.** CPF/CNPJ continua obrigatório e **único** no cadastro, mas não serve para entrar. Volta depois (obrigatório no futuro).
- **Nova senha:** o link do e-mail abre o **pop-up do site** ("Criar nova senha"). O link vale **1 hora** (padrão do Firebase; antes: 30 min).
- **Senha:** mínimo **6** caracteres (antes 12; pedido do Matteo), máximo 128, sem obrigar misturar. Continua bloqueando senhas comuns, sequências, só números e dados pessoais. No Firebase: política "Exigir", mínimo 6, máximo 128, sem exigências de caracteres. O hash da senha é feito pelo Firebase (não é mais Argon2id próprio).
- **"Não pode ser igual à anterior":** o Firebase não confere. Fica pendente.
- **Administrador:** cria a conta pelo site (como cliente) e troca `tipo` para `adm` **pelo console** do Firebase. Ninguém vira adm pelo site.
- **E-mail não confirmado:** a pessoa entra e usa o site normalmente; aparece aviso com botão de reenviar. Pedidos (Ciclo 3) vão exigir e-mail confirmado.
- **Fotos:** continuam só na tela. Guardar fotos precisa do Cloud Storage, que exige o plano pago (Blaze). Decidir antes do Ciclo 3.
- **E-mails próprios** (avisos de pedido): ficam para o Ciclo 3 (Firebase grátis só manda e-mails de conta).
- **E-mail de recuperação:** pelo Firebase (remetente padrão do Firebase), sem precisar de domínio.
- **CNPJ do prestador (decidido em 09/11):** a S.D confere — dígitos/letras + API pública (ativo, MEI, nome e CNAE do serviço principal). O que não bater vai para aprovação manual antes do selo "Verificado".
- **Domínio (decidido em 09/11):** não compra antes do Ciclo 2. No 1º ano fica o endereço grátis; .com.br (~R$ 40/ano) só se o projeto der resultado.
- **Ciclo 1 concluído → v0.6.0.**

### 09/11/2026 — funcionamento do pedido
- **Pedido:** o cliente cria **uma solicitação** e, na página Localizar prestador, marca os prestadores que quer (depois de ver avaliações, serviços e localização). O mesmo pedido vai para todos os marcados.
- **Fotos do pedido:** **3 obrigatórias** (ângulos diferentes), **limite de 6**.
- **Contraproposta: retirada.** O contato do prestador é liberado quando ele **envia o orçamento**, com o aviso "Quer negociar preço ou material? Fale com o prestador antes de aceitar". A negociação acontece pelo WhatsApp; no site o cliente só aceita ou recusa.
- **Prazo de A orçar:** sem resposta em **10 dias**, o pedido expira e vai para **Encerrados** ("Expirou"). O prazo pode mudar após pesquisa de mercado.
- **Orçamento:** **sem preço padrão** (cada serviço tem seu preço). Todo orçamento informa se **cobra visita** e, se sim, **quanto**. Isso substitui o "informativo de cobrança" fixo.
- **Fim do serviço:** quem marca como finalizado é o **cliente**, com **2 a 6 fotos** obrigatórias e a avaliação padrão. O prestador não move para Prestados.
- **Avaliação:** só depois de finalizado. O prestador **pode responder** (não é obrigatório).
- **Mostrar meus contatos:** só no prestador, **ligado** no perfil e no cadastro. Desligado mostra aviso de que fica mais difícil o cliente falar com ele.
- **Textos legais (US28):** ficam para o fim, antes do lançamento (precisam de advogado). Saíram do Ciclo 1 e foram para o Ciclo 6.
- **Página de parceiros e ofertas:** anotada para depois do MVP (detalhes no backlog, US55).

### 09/11/2026 
- **Projeto individual com Ciclos** (não Sprints). Lista Agora · Próximo · Depois em `backlog.md`.
- **Dinheiro:** a S.D não terceiriza nem intermedeia o serviço e não mexe com o pagamento entre cliente e prestador. Cliente não paga nada. O prestador coloca um **informativo** de como cobra (fica no quadro dele e aparece ao cliente).
- **Como a S.D ganha dinheiro (depois do MVP):** anúncios no site + **destaque** do prestador por assinatura mensal, cancelável a qualquer momento, sem juros ou multa, começando em **R$ 20/mês** e subindo com o tempo. Banco para receber: decidir depois do MVP (Itaú citado).
- **Sobre nós:** fica para depois do MVP (história ainda não escrita).
- **E-mail do Suporte:** matteo.bormolini228@al.unieduk.com.br (um só para tudo, por enquanto). *(Substituído em 10/12/2026: suporte.sdonline@gmail.com, em `config.js → legal.email`.)*
- **Quadro do prestador:** nova etapa **A orçar**; no celular as etapas abrem/fecham (sanfona); nova área **Encerrados** (sem serviço), apagada 1 ano depois, com lixeira. Substitui "Arquivados após 30 dias".
- **Padrão:** todo botão de **excluir ou editar** pede confirmação ("Tem certeza?").
- **Padrão:** botões liga/desliga **cinza escuro = desligado**, **vinho = ligado**; todos cadastrados em `configuracoes/interruptores.js` e visíveis na aba Administração do Perfil do adm (v0.8.5).
- **Botão Localização** na linha das abas do perfil, à direita (CPF, CNPJ e prestador).
- **Botão Mostrar meus contatos** (padrão **ligado**) no perfil do prestador: controla WhatsApp, Ligar, telefone e e-mail na visão do cliente e na busca. Clientes CPF/CNPJ **não** têm este botão (o contato deles nunca é mostrado; quem libera contato é o prestador).
- **Home do prestador:** decidir no fim do Ciclo 3.

### 06/11/2026
- Menu: "Para clientes" → **Serviços**; "Seja um prestador" → **Seus Serviços**. Prestador nunca vê "Serviços".
- Linha "Login" saiu dos 4 perfis. Entrar com e-mail, CPF ou CNPJ (futuro: telefone). Nome completo não.
- Recuperação de acesso só em pop-ups. Senha 12+ caracteres, Argon2id no servidor. *(Substituído em 11/11/2026: mínimo 6, hash pelo Firebase.)*
- Avaliações anônimas por padrão. Horário de visitas CNPJ com dias + rodinhas.
- Selos das lojas: só arquivos oficiais.

### 05/11/2026 (Localizar prestador)
- Caixas por tipo → lista + mapa → cartão. Ordem por distância; destaque não sobe.
- Sem botões de rota. Mapa: MapLibre + OpenFreeMap.

### 03/11/2026
- Sobre nós em `home/sobre.html` (retirado em 26/11); os 4 documentos legais juntos em `politica-privacidade/` (2 páginas desde 26/11).
- Página sem conteúdo: cartão "Esta página ainda está em desenvolvimento.".

### Em aberto
| Decisão | Opções | Até |
|---|---|---|
| Onde registrar acompanhante e nº de visitas (US48) | Avaliação · Serviços realizados · fechamento do pedido | Depois |
| E-mail definitivo da S.D | Gmail próprio (sem hífen) · e-mail do domínio da S.D | Antes de divulgar |
| Ícone do app em alta resolução | Arquivo de 1024 px ou mais (o atual tem 234 px; o de 512 px foi aumentado) | Antes do app (PWA) |

## 11/12/2026 (parte 2) — v0.9.7: spam, funcionários, avisos no celular e limpeza
- **Anti-spam nas regras (não só na tela):** contato novo do mesmo cliente com o mesmo prestador no mesmo tipo de serviço só depois de 7 dias ou com o anterior encerrado (`contatosPar/{cliente}_{prestador}_{tipo}`, muda no mesmo envio do contato). O aviso "novo contato" só toca de novo em 7 dias; os outros avisos, em 60 min. "Novo clique" grava no máximo 1 vez por hora. Tipo de serviço só da lista (ou vazio).
- **Funcionários (Matteo, 11/12):** convite + login próprio ligado à conta principal (sem CPF). O dono libera por pessoa: **Contatos e orçamentos** e **Responder avaliações** (só prestador). Sempre só do dono: equipe, perfil, CNPJ, confirmar serviço, avaliar e excluir a conta. Convite vale 7 dias, limite de 10 por dia e 10 pessoas por conta (tela). Funcionário envia "Pedir contato" sem fotos.
- **Avisos no celular (Matteo, 11/12):** Cloudflare Workers grátis (aviso em ~1 min) no lugar do GitHub Actions (5–15 min) e do Firebase Blaze (pago). O aviso mostra só o tipo e o serviço (sem nome nem telefone).
- **Limpeza automática:** o TTL do Firestore exige conta de cobrança (Blaze) → descartado. A limpeza roda no mesmo Worker, 1 tarefa por hora. Logins que nunca confirmaram o e-mail são apagados em 7 dias (nunca quem tem perfil).
- **Conta de serviço** só com 3 papéis (Datastore User, FCM API Admin, Firebase Authentication Admin), guardada só no Cloudflare (Segredo).


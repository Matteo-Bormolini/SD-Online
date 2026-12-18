# Testes e segurança


## v0.9.8 parte 2 — senha, convite, WhatsApp autorizado e 4º orçamento (16/12/2026)
| Teste | Resultado |
|---|---|
| Senha: 7 recusado, 8 aceito (cadastro, convite, pop-up de senha nova); entrar com senha antiga de 6 (adm) funciona; "confirme sua senha" não exige tamanho | **6/6** + 3 no convite e no pop-up |
| Convite: aviso "e-mail sem conta na S.D"; senha comum recusada; "Esqueci a senha" manda o link para o e-mail do convite e trava 1 min; depois de trocar, "Voltar ao convite da equipe" com o código | **13/13** |
| Prestador: caixa "Autorizo mostrar meu WhatsApp" começa desmarcada; sem marcar grava `mostrar-contatos = false`, marcando grava `true`; sem o botão antigo | **8/8** |
| A partir do 4º prestador no mesmo serviço: janela com quantos já tem (e quantos responderam), link para a aba Serviços, "Voltar" cancela, "Chamar mesmo assim" segue para o aviso de cobrança e o WhatsApp; Pedir contato também; quem já está no pedido e o 3º não perguntam | **12/12** |
| Rodapé sem "Em breve"/"Baixe o app" (Home, Privacidade, Segurança, página de acesso, convite); Privacidade com a data 16/12/2026; pop-up para aceitar os Termos novos e gravar a versão 2026-12-16 | **10/10** |
| Repetidos da parte 1 (cartão "Falta 1 passo", avisos no celular, cadastros) | sem falhas novas |
| Perfil do adm: Cargo "Administrador Master" só na conta Master | **2/2** |
| **Ao vivo (site publicado, 16/12):** chave restrita → o site (Home e login com `strict-origin`) usa a chave; outro site (example.com) é recusado (403); login real da conta Master funciona; aba Segurança mostra "Administrador Master" (regras v0.9.8 publicadas com o UID) | **OK** |
| Acessibilidade (axe): convite, cadastro do prestador, janela do 4º orçamento, pop-up dos Termos | **0 problemas** |

**Não testado aqui:** e-mail de senha nova de verdade (Google) e o Worker.

## v0.9.8 — pontos que faltavam (15/12/2026)
| Teste | Resultado |
|---|---|
| Cartão "Falta 1 passo" (Chrome + banco falso): aparece logo depois do cadastro e ao entrar antes de confirmar; formulários somem; foco no aviso; "Já cliquei no link" sem o link não grava nada; "Enviar de novo" envia e trava 1 min; com o link aberto grava perfil + reserva do CPF e abre a busca; celular 375 px sem rolagem lateral, tema escuro | **18/18** |
| Cadastros: CPF com a caixa do bairro (texto novo); CNPJ e Prestador sem "Autorizo exibir"; cadastro CNPJ de verdade (passo 1) não grava mais `autorizacaoExibir` e mostra "Falta 1 passo"; Home sem "Compare preços do mercado"; login manda só o endereço do site (`strict-origin`) | **15/15** |
| Avisos no celular com a chave pública real: bloco aparece no perfil, "Ligar neste aparelho" usa a chave do `config.js` e grava o aparelho (`tokensPush`) | **5/5** |
| Acessibilidade (axe) no cartão (PC e celular escuro), nos 3 cadastros e no perfil com o bloco de avisos | **0 problemas** |

**Não testado aqui:** regras v0.9.8 no Firebase de verdade (o simulador não baixa; o Console confere ao Publicar); chave restrita ao site (só dá para testar depois de restringir); token de verdade do Google e o Worker do Cloudflare.

## v0.9.7 parte 2 — spam, funcionários, avisos no celular e limpeza (11/12/2026)
| Teste | Resultado |
|---|---|
| Chrome + banco falso (`testar2.py`): convite com senha de novo, aceite (perfil + equipe + convite apagado), funcionário vê os contatos da empresa, pausado/removido não vê, sem permissão de avaliações, anti-spam (CONTATO_RECENTE, contatosPar 30 dias, novo clique 1×/h, tipo fora da lista), funcionário da empresa cliente pede em nome da empresa, não confirma serviço, avisos no celular (liga, service worker na raiz, desliga), UID e rotinas na aba Segurança, Baixar meus dados do funcionário | **38/38** |
| Testes anteriores da v0.9.7 (`testar.py`) | **50/50** |
| Servidor (Node + Google simulado, `testar-worker.mjs`): assinatura RS256, push só para dono e funcionário ativo com contatos, sem nome no aviso, token inválido removido, cursor, limite de 50 pedidos, 60 aparelhos em várias rodadas, limpeza de 9 tarefas, logins não confirmados (protege quem tem perfil), minuto da limpeza (17; desde 18/12/2026 = minuto 05, conferido 4/4) | **13/13** |
| Acessibilidade (axe) em 7 telas novas/mudadas × tema claro e escuro | **0 problemas** |

**Não testado aqui (fazer depois de publicar):** regras reais no Firebase (o simulador não baixa); push de verdade (FCM + Cloudflare); limite de 10 ms de CPU no Cloudflare (no Node ficou em poucos ms); iPhone/Safari.

## v0.9.7 — segurança e confiabilidade (11/12/2026)

### Os 6 pontos pedidos pelo Matteo
| Ponto | Antes (v0.9.6) | Agora (v0.9.7) | Onde o banco confere |
|---|---|---|---|
| Hierarquia | 4 tipos; ninguém virava adm pelo site; sem Master | + **Master** (UID nas regras) e **7 permissões** por adm; ninguém muda o próprio tipo/permissão; Master intocável | Áreas 01b, 20 |
| Dados pessoais / LGPD | Regras por área; excluir conta | + **Baixar meus dados**; adm só lê contas com permissão; registro do adm; Privacidade atualizada (versão 2026-12-11); plano de incidente | Áreas 20, 96 · `docs/seguranca-adm.md` |
| Cadastro e login | E-mail confirmado, nova senha, bloqueio do Firebase, suspensa barrada | + **Sair dos outros aparelhos**, **encerrar sessões** (adm), **adm 30 dias**, **senha de novo** nas ações críticas, **campo-isca** + tempo mínimo no cadastro | Área 01 (`bloqueada`, `sessaoAdmOk`, `recente`) |
| Upload | Redesenho (sem EXIF), limite de tamanho | + **tipo real** (começo do arquivo) na tela E nas regras; 15 MB / 50 MP; **40 fotos por dia** | Áreas 02, 70, 06 |
| Fraudes | Avaliação só de serviço confirmado | + limites por dia (contatos 30, avaliações 10, denúncias 5); denúncia 1 por alvo; prestador não denuncia concorrente; **Sinais de fraude** (10 tipos); **Verificado com critério público** e conferência do CNPJ na hora | Áreas 06, 50, 90, 95 |
| Proteção do adm | Confirmações na tela | + **registro obrigatório** de toda ação; exclusão só de conta **suspensa** + motivo + EXCLUIR + senha; permissões individuais; Master não é excluído/suspenso | Áreas 20, 25, 30, 40, 70, 80, 90, 95, 96 |

### Testado (Chrome 158 + Firebase FALSO, sem regras)
- **50/50 verificações** (`teste/testar.py`, fora do repositório): 30 aberturas de página (4 contas × 1280/375 px) sem erro de JS nem rolagem lateral · abas por permissão (Master 6, adm comum 3) · Equipe com senha (senha errada recusada) · permissões + registro no mesmo envio · Excluir: conta ativa recusada, palavra errada recusada, conta suspensa excluída com contatos, foto, avaliação, lista privada e reserva + registros `exclusao_` e `avaliacao_` · Verificado sem critérios recusado, com critérios salvo (perfil + vitrine + registro) · Conferir CNPJ (APIs bloqueadas no teste → aviso correto) · Encerrar sessões · Comando do site pede senha e grava registro · Baixar meus dados (JSON) · Sair dos outros aparelhos (este continua; aparelho antigo vai para o login com aviso) · adm com login de 31 dias volta ao login · PDF e SVG com nome de foto recusados, PNG real aceito · cota de fotos (41ª recusada) · denúncia repetida recusada · campo-isca barra o cadastro sem chamar o servidor · site dentro de outro site fica escondido e o link abre na janela inteira.
- **Acessibilidade (axe):** 14 telas (Segurança Master e adm comum, Usuários, pop-up Verificado, perfil do cliente, página Segurança na S.D, login com aviso) × claro/escuro = **0 problemas** (1 contraste achado e corrigido).
- **CSP:** script injetado na página foi bloqueado pela CSP (prova de que código intruso não roda).
- **Regras:** conferência estática (parênteses, funções, escopo, `let`, `return`) = OK · tipo real das imagens conferido em 9 arquivos WebP reais (pequenos e grandes) contra o padrão das regras.

### NÃO testado (limite real do ambiente)
- **As regras v0.9.7 no Firebase de verdade.** O simulador oficial não baixa aqui. Fazer depois de publicar (lista abaixo).
- Limite de leituras das regras em envios grandes (o Firebase aceita 20 por envio): **excluir a própria conta com muitas avaliações** e **criar os 13 exemplos** (agora em envios de 4). Testar ao vivo.
- Firefox, Safari/iPhone reais.

### Teste com as regras reais (depois de publicar) — contas de teste
1. Master: aba Segurança diz "Administrador Master"; Equipe aparece.
2. Adm sem permissão: só Perfil e Segurança; ler `usuarios` pelo console do navegador → negado.
3. Adm com "Contas": suspender/reativar (registro aparece); tentar excluir → negado.
4. Cliente: `Sair dos outros aparelhos` → no outro navegador, a próxima ação manda para o login.
5. Cliente: tentar gravar `permissoes`, `master: true`, `tipo: "adm"` ou `registroAdm` no próprio perfil → negado.
6. Cliente: 2ª denúncia do mesmo prestador → "já denunciou"; prestador denunciando outro prestador → negado.
7. Foto: enviar `data:image/jpeg;base64,` com conteúdo de PDF pelo console → negado.
8. Adm: comando do site 20 min depois de entrar → pede senha; sem senha → negado.
9. Excluir conta (suspensa) de teste com 2 avaliações e 1 foto → tudo apagado; registro `exclusao_` existe.

## v0.9.2 — auditoria e "Serviços concluídos" (01/12/2026)
- **Site publicado (navegador do app, sem login):** Início, login, Suporte e Termos no computador e no celular (375 px): 0 rolagem lateral. 25 endereços conferidos: o site no ar é a v0.9.1 do GitHub; 9 arquivos antigos ainda abriam (apagar no GitHub).
- **Telas com conta (Chromium + banco FALSO, dados fictícios):** 5 contas (visitante, CPF, CNPJ, prestador, adm) × 2 telas (1280 e 375 px) = 32 aberturas: 0 erro de JS, 0 rolagem lateral. Mapa não carrega no computador de testes (rede bloqueada); já testado no site publicado em 27/11.
- **Serviços concluídos (8 verificações, 0 falhas):** perfil público antes = 0 · cliente confirma → orçamento "prestado" e cartão com `servicosConcluidos` 1 · perfil público = 1 · prestador abre o perfil (republica o cartão) e o número continua 1 · prestador sem cartão: a confirmação grava só o orçamento · 0 erros de JS.
- **Filtro por avaliação (12 verificações, 0 falhas):** nota "★ 4,5 (2)" e "Sem avaliações" na lista · ★ 4 ou mais e ★ 4,5 ou mais (média 4,5 entra) · "Mostrando 1 de 2" · `nota=4.5` no endereço e de volta ao recarregar · cartão "Avaliação em Elétrica" · Limpar filtros · 360 e 1920 px sem rolagem lateral · 0 erros de JS.
- **Fotos do serviço finalizado (18 verificações, 0 falhas):** janela "O serviço foi realizado?" com o campo de fotos (opcional) · 2 fotos → contato `prestado` com `fotosServico` (2) + fotos `servico` (WebP 800×600) + "Serviços concluídos" +1 no mesmo envio · Serviços realizados "Ver fotos do serviço (2)" com carrossel (computador e celular) · "Adicionar mais fotos" (vagas: 4; sem foto pede 1) → 3 fotos · prestador vê as 3 no quadro (Prestados) · texto antigo "Chega com as avaliações (próximo ciclo)" trocado · apagar o serviço apaga as 3 fotos · 0 erros de JS.
- **Varredura de novo:** 32 aberturas (5 contas × 1280/375): 0 erros, 0 rolagem lateral. "Serviços concluídos": 8/8 de novo.
- **NÃO testado:** regras do banco v0.9.2 (o emulador do Firestore continua sem download neste ambiente) → regras publicadas em 01/12; falta testar com contas reais.
- **Achados para o Ciclo 5 (análise das regras):** sem limite de contatos e fotos por conta (foto de pedido é aceita antes de o contato existir) → alguém pode lotar o 1 GiB grátis · cartão da busca: nome e WhatsApp não são conferidos com o perfil · contato: nome do prestador e serviço vêm do cliente sem conferir com o cartão · conferir no Google Cloud se a chave da API está restrita ao endereço do site.
- **Leituras:** a página Avaliações lê até 200 avaliações por abertura → cerca de 250 aberturas por dia esgotam as 50 mil leituras grátis. Serve para o lançamento pequeno; rever se crescer.

## v0.9.1 — página Avaliações (30/11/2026, Chromium + banco FALSO em memória)
- **64 verificações, 0 falhas:** áreas na ordem da busca, 1ª aberta; prestadores pela média; "Ver mais"; anônima por padrão e nome só quando autorizado; data só com o mês; avaliar (nota obrigatória, 4 estrelas = "Bom", gravado sem cliente/orçamento/data exata, avaliação + item privado no **mesmo envio**); editar (5 estrelas, anônima, "editada"); filtros (minhas, nota, área, nome, só com comentário, ordem) guardados no endereço e de volta ao recarregar; excluir (avaliação + item privado juntos; serviço volta para "Para avaliar"); `?prestador=` e `?avaliar=`; Serviços realizados com a nota ou "Avaliar"; perfil do prestador (média 4,3 e as 3 mais novas); prestador (resumo, barras, só as dele, responder, só sem resposta, apagar resposta); adm (vê todas, exclui); excluir a conta (cliente e prestador); 360/320/768/1920 px, claro e escuro.
- **Achado e corrigido:** as barras do Resumo usavam `style` no HTML, bloqueado pela regra de segurança (CSP). Agora a largura é posta pelo JavaScript.
- **Varredura:** 15 páginas × 5 contas × 2 telas = 150 aberturas: 0 erro de JS, 0 link quebrado, 0 rolagem lateral.
- **NÃO testado:** as **regras do banco v0.9.1** (o emulador do Firestore não baixa neste ambiente) → testar com contas reais depois de publicar; Firefox e Safari/iPhone reais.
- **Limite do anonimato:** com pouquíssimos clientes num mês, o prestador ainda pode adivinhar quem avaliou pelo mês e pelo comentário. O site reduz isso (sem nome, sem orçamento, sem dia), mas não elimina.

## v0.9.0 — busca finalizada (30/11/2026, Chromium + Firebase FALSO em memória)
- **36 verificações, 0 falhas:** ordem do mais perto / do mais longe (sem ponto no mapa sempre no fim); "Minha região" pelo raio e pela cidade; até 5 km; Seg a Sex / Sáb e Dom conferindo a 2ª faixa; barra de horário (18:00–23:59, pontos não se cruzam, teclado e leitor de tela); emergência; nome sem acento; Limpar filtros; filtros e ordem guardados no endereço e de volta depois de abrir o perfil; cliente sem localização (ordem alfabética, filtro e botões de ordem desligados); prestador não abre a busca; `seus-servicos/` abre.
- **Varredura:** 14 páginas × 5 contas (visitante, CPF, CNPJ, prestador, adm) × 2 telas (360 e 1280) = 140 aberturas: 0 erro de JS, 0 link quebrado, 0 rolagem lateral. Busca também em 320, 768 e 1920 px, claro e escuro.
- **NÃO testado:** contas reais no site publicado; Firefox e Safari/iPhone reais (a barra de horário usa o visual próprio de cada navegador).

## v0.8.0 — Ciclo 3 (18/11/2026, Chromium + Firebase FALSO em memória)
- **70 verificações de ponta a ponta, 0 falhas, 0 erros de JS:** filtros (nome sem acento, horário, emergência, distância, preço da visita), aviso de cobrança, WhatsApp aberto dentro do clique, registro mínimo (LGPD: primeiro nome, só cidade sem autorização, sem CPF/telefone), anti-spam de 7 dias, Pedir contato com 2 fotos, "Você fez orçamento?" (Sim/Não/Depois), formulário com validação, expiração de 10 dias, bloco "Em orçamento", "Fechei com este" (outros → não escolhido), concluir → confirmar → Serviços realizados/Prestados, aviso sutil de 10 dias, sino, visita no perfil e na vitrine, fotos de trabalho e do local salvas.
- **Varredura:** 14 páginas × 3 telas (360, 1366, 1920) × 2 temas × 2 tipos de conta = 168 aberturas: 0 erro de JS, 0 rolagem lateral, 0 bloqueio de CSP.
- **Fotos medidas (1080 px, WebP 0,80):** foto comum 57–122 KB de texto; textura muito detalhada (pior caso) 366 KB. Limite: 900.000.
- **NÃO testado:** regras do banco reais (o emulador do Firestore não baixa neste ambiente) → testar no **Playground de regras** do console e com contas reais; Safari/iPhone (JPEG no lugar de WebP); Firefox real.

## 12/11/2026 — testes automáticos no Firebase real (v0.7.5)
187 testes (57 por conta: cliente CPF, cliente CNPJ, prestador + 16 sem login/força bruta/ciclo de vida).
Contas de teste @example.com, apagadas no fim. Adm não testado. **178 passaram, 9 falharam** → corrigidos na v0.7.6:

| Falha | Correção (v0.7.6) |
|---|---|
| Servidor aceitava CPF/CNPJ com dígito errado | Dígitos conferidos nas regras do banco |
| Campo de texto sem limite (aceitou 700 KB) | `LIMITES()` + lista fechada de campos |
| Apagar só o perfil e recriar com outro tipo | Tipo guardado na reserva; perfil só sai junto com a reserva |
| Cadastro revela e-mail já usado | Aceito (limite do Firebase) |
| E-mail não confirmado criava perfil | Cadastro em 2 passos |
| Site sem CSP | CSP em todas as páginas (`seguranca/csp.md`) |

**Protegido (passou):** dados de outra conta, listar usuários/reservas, virar adm, campos protegidos, destaque, configurações, cadastro forjado, senha 6–128 no servidor, mesma mensagem no login errado, bloqueio após ~5 senhas erradas.

---

## 09/11/2026 — cópia local (v0.6.0-alpha.1)

Testes feitos numa **cópia local** do site (versão v0.6.0-alpha.1).
O site publicado **não** foi atacado: ele roda no GitHub, e atacar a estrutura de outra empresa é proibido.

**Legenda:** ✅ passou · ⚠️ risco a corrigir · ❌ não testado

---

## 1. Navegadores

Cada combinação abriu **20 páginas × 5 tipos de usuário** (visitante, CPF, CNPJ, prestador, adm) = 100 verificações:
página abre, sem erro no navegador, sem rolagem para os lados e sem link quebrado.

| Navegador | Tela cheia (1366 px) | Celular (390 px) | Observação |
|---|---|---|---|
| Google Chrome 153 | ✅ 100/100 | ✅ 100/100 | Navegador real. |
| Chromium (motor do Chrome) | ✅ 100/100 | ✅ 100/100 | |
| Microsoft Edge | ❌ | ❌ | Não deu para instalar no computador de testes (download bloqueado). Usa o mesmo motor do Chrome: risco baixo. |
| Brave | ❌ | ❌ | Mesmo caso do Edge. Atenção: o Brave bloqueia anúncios por padrão. |
| Opera GX | ❌ | ❌ | Não existe para Linux (computador de testes). Mesmo motor do Chrome. |
| Firefox | ❌ | ❌ | Download bloqueado. Motor **diferente** (Gecko): risco médio. |

**Teste manual sugerido (Edge, Brave, Opera GX e Firefox), 5 minutos cada:**
1. Entrar como Prestador → Seus Serviços: as 4 etapas aparecem; no celular (F12 → modo celular) abre uma por vez.
2. Abrir Encerrados → lixeira → aparece "Tem certeza?".
3. Desligar "Mostrar meus contatos" → Ver como cliente → botões cinza.
4. Trocar para o tema escuro e mudar de página: continua escuro.
5. Suporte → abrir e fechar uma pergunta frequente.

## 2. Logins (5 testes por tipo de conta = 20)

| Teste | Cliente CPF | Cliente CNPJ | Prestador | Adm |
|---|---|---|---|---|
| Entrar com e-mail válido | ✅ | ✅ | ✅ | ✅ |
| Entrar com CPF/CNPJ válido | ✅ | ✅ | ✅ | ✅ |
| Identificador inválido é recusado | ✅ | ✅ | ✅ | ✅ |
| Senha vazia é recusada | ✅ | ✅ | ✅ | ✅ |
| Abre o próprio perfil, é barrado no de outro tipo e Sair limpa a sessão | ✅ | ✅ | ✅ | ✅ |

Feito no Google Chrome 153. O Cliente CPF que abre o perfil de um prestador vê só a versão pública (correto).

⚠️ **Na demonstração qualquer senha entra.** Isso é esperado agora, mas o login real (Ciclo 2) precisa: conferir a senha no servidor, bloquear depois de várias tentativas erradas e desligar o modo demonstração.

## 3. Ataques testados

| Ataque | Resultado |
|---|---|
| Código malicioso pelo endereço da página (XSS em `?categoria=`, `?destino=`, `?visao=`) | ✅ Bloqueado |
| Código malicioso digitado no perfil (nome fantasia, sobre) | ✅ Bloqueado (aparece como texto) |
| Código malicioso no Suporte e no assistente | ✅ Bloqueado |
| Mandar a pessoa para um site falso depois do login (`?destino=https://...`) | ✅ Bloqueado |
| Tipo de conta inventado no navegador | ✅ Ignorado |
| Nome gigante ou com código na sessão | ✅ Sem efeito |
| **Virar adm mexendo no navegador** (sessionStorage) | ✅ Desde v0.7.0: a tela pode até mudar, mas **nenhum dado** vem — o banco confere o tipo da conta (regras) |
| **Colocar o site dentro de outro site** (iframe / clickjacking) | ⚠️ Funciona |
| Chaves ou senhas esquecidas no GitHub | ✅ Nenhuma encontrada |
| Links que abrem outra aba sem proteção | ✅ Todos com `noopener` |

## 3b. Testes do fechamento do Ciclo 2 (11/11/2026, v0.7.5)
Chromium (Playwright) + Firebase FALSO em memória (o emulador do Firestore não baixa no ambiente de testes).
- ✅ 28 verificações de ponta a ponta: cadastro CPF/CNPJ/prestador, CPF inválido, documento repetido, e-mail repetido, cadastro parado no meio (apagado no login / reaproveitado no cadastro), CNPJ ativo/baixado/nome diferente/APIs fora do ar (reserva CNPJ.ws), botão do adm (modo teste), não-adm não muda a configuração, excluir conta, aviso de e-mail em todas as páginas.
- ✅ 32 aberturas de página (16 páginas, visitante e logado): 0 erros.
- ✅ No site publicado: leitura do banco sem login negada; APIs CNPJá, CNPJ.ws e BrasilAPI respondem do navegador (CORS liberado).
- ❌ Não testado aqui: regras reais com login (testar no "Playground de regras" do console) e o projeto real com e-mail de verdade.

## 3c. Home do prestador (19/11/2026, v0.8.2)
Chromium (Playwright) + Firebase FALSO em memória que imita a área 80 das regras (o emulador oficial do Firestore não baixa no ambiente de testes).
- ✅ 58 verificações: prestador com atividade principal, só secundária e outra área; clientes CPF/CNPJ e visitante (Home igual, nada consultado); suspenso, encerrado, evento passado e outra área não aparecem; grupos com 3 tipos de rede; sem conteúdo; sem conexão + "Tentar de novo"; falha só na consulta por área (gerais continuam); e-mail não confirmado; HTML/script no título (não executa); imagem de outro site, link `javascript:`/`http:` e campos fora do modelo (CPF, telefone) descartados; pop-up (abre, Esc fecha, foco volta); teclado nas faixas; 10 telas (iPhone SE ao 4K) × tema claro/escuro sem rolagem lateral; movimento reduzido; 0 erros no console.
- ❌ Não testado aqui: **regras reais** (área 80) e os **índices** no Firebase de verdade; Safari/Samsung reais. Fazer no teste do Matteo (passo a passo no chat da entrega).

## 3d. Aba Divulgações do adm (23/11/2026, v0.8.3)
- No site real (navegador do Claude, conta de prestador do Matteo, e-mail confirmado): as 2 consultas da Home deram **permission-denied**; o sino da mesma conta leu normalmente → regras da área 80 ainda não publicadas (ou com defeito, a confirmar depois de publicar).
- Firebase FALSO (Chromium): ✅ 22 verificações com prints — aba aparece para o adm; criar 9 exemplos; validação (link http, evento sem data); salvar com imagem enviada (vira data:image); editar com confirmação; suspender/publicar; prestador (Elétrica) vê gerais + Elétrica e não vê Marcenaria; etiqueta "Exemplo ilustrativo"; apagar exemplos deixa só o real; excluir; prestador não consegue gravar; celular sem rolagem lateral; 0 erros. Home: 58/58 de novo.

## 3e. Teste real de orçamento (25/11/2026, v0.8.6 — site publicado, 7 contas logadas)
- OK: 3 orçamentos → renegociar (prestador edita) → fechar → concluído → confirmado · 4 orçamentos → fechar → editar depois de fechado · "Não fechei com nenhum" (novo contato abre pedido novo) · reabrir após "Não fiz" · pedido em aberto · anti-spam · XSS na observação escapado.
- Segurança: 24 tentativas negadas (ler dados de outros, virar adm/verificado, mudar valor do outro lado, pular etapas, contato em nome de outro, vitrine falsa, ler todas as fotos/usuários).
- Corrigido: aviso falso no sino (regra área 60 confere tipo × situação; id = orçamento_tipo) · Home do prestador sem eventos/grupos da área (consulta por atividade negada) · valor acima do limite cortado em silêncio · fotos do "Pedir contato" ficavam soltas ao apagar o contato.

## 3f. Correções de segurança no site real (26/11/2026, v0.8.7)
- Contas: adm, cliente CPF (Teste001) e prestador (Teste Empresa 09). Regras v0.8.6 publicadas.
- Aviso falso no sino: 8 tentativas negadas (cliente: escolhido, prestado, orçamento, para outra pessoa, id antigo · prestador: concluído, orçamento sem orçar, escolhido). Aviso verdadeiro chega com id `orçamento_tipo` e reenviar não duplica.
- Home do prestador: evento do adm para Elétrica aparece para a Teste Empresa 09 (Elétrica); o de Marcenaria não. Cliente não lê eventos de prestador.
- Orçamento: R$ 99.999.999.999 → "Máximo: R$ 10.000.000,00." e não salva; R$ 1.500 salva e avisa o cliente.
- Telas da v0.8.7 (banco falso): Seus Serviços (blocos, 4 etapas, "Não fiz" → Encerrados, celular uma etapa por vez, adm vê aviso, cliente é levado ao Início), perfil sem quadro (concluídos = prestados), link antigo `#servicos`, sino e Home → Seus Serviços, Suporte (5 perguntas, 3 dicas, prazo), rodapé com 2 links. 140 aberturas (5 contas × 2 larguras × 14 páginas): 0 erros e 0 rolagem lateral.

## 3g. Mapa e bloqueio do login no site publicado (27/11/2026, v0.8.7)
- Navegador do app (Chrome 156, Windows), site publicado, sem entrar em conta.
- **Mapa:** componente `componentes/mapa` carregado na página de login (mesmo CSP de Encontrar prestadores) e centrado em Indaiatuba. MapLibre 5.24.0 (jsDelivr) e mapas do OpenFreeMap carregaram em 2,7 s, sem erro; pontos Você, prestador e destaque e créditos no canto apareceram.
- **Bloqueio de tentativas:** e-mail que não existe + senha errada 5 vezes → "E-mail ou senha incorretos."; na 6ª → "Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo." Na mesma hora, outro e-mail continuou recebendo "E-mail ou senha incorretos." → o bloqueio vale por e-mail, não trava o computador inteiro. Como ele acontece também com e-mail que não existe, não serve para descobrir se uma conta existe. (Não testado com conta real, para não travar nenhuma.)
- Não medido: quanto tempo o Firebase mantém o bloqueio.

## 4. Piores cenários e como contornar

| Cenário | Risco | Como contornar | Quando |
|---|---|---|---|
| Alguém se passa por adm ou por outro usuário | Médio | ✅ Login do Firebase + regras do banco conferem o tipo em toda consulta; demonstração desligada. ⏸️ Cookie HttpOnly: pausado (precisa de servidor pago). | Feito no Ciclo 2 |
| Alguém quer dados de outras pessoas | Alto | As regras do banco só entregam o que o tipo de conta pode ver (`firebase/firestore.rules`); prestador recebe só região aproximada; nada de CPF/telefone de cliente no navegador. | Ciclos 2 e 4 |
| Prestador falso para descobrir endereço de condomínios | Alto | ✅ CNPJ consultado na Receita no cadastro (inativo não entra) + selo dado pelo adm. ✅ Prestador vê só a cidade do cliente (bairro só com autorização) e **não existe mapa de clientes** (decisão de 30/11). | Ciclos 2 e 3 |
| Robô copiando a lista de prestadores | Médio | Lista só para clientes logados (já é assim); limite de consultas por conta e por IP. | Ciclo 5 |
| Derrubar o site (muitos acessos de uma vez) | Médio | Páginas estáticas em CDN aguentam bem. No servidor: proteção grátis da Cloudflare, limite de tentativas e verificação anti-robô grátis (Cloudflare Turnstile) em login, cadastro e Suporte. | Ciclos 2 e 5 |
| Gastar a cota grátis do banco (ex.: 100 mil gravações/dia) com pedidos falsos | Médio | Limite de pedidos por conta/dia e anti-robô. Isso também protege a regra "tudo grátis". | Ciclo 5 |
| Site colocado dentro de um site falso (clickjacking) | Médio | No servidor de lançamento, cabeçalhos `X-Frame-Options: DENY` e `Content-Security-Policy: frame-ancestors 'none'`. O GitHub Pages não permite esses cabeçalhos. | Ciclo 6 |
| Biblioteca do mapa trocada no site de onde vem (jsDelivr) | Baixo | Usar `integrity` (SRI) ou guardar a biblioteca no próprio site. | Ciclo 5 |
| E-mail do Suporte público no código | Baixo | Vai receber spam. Depois do MVP: formulário que envia pelo servidor e e-mail com o domínio da S.D. O e-mail atual é de instituição de ensino e pode deixar de existir. | Ciclo 6 |
| Foto que revela onde a pessoa mora (EXIF) | Médio | Servidor apaga os dados escondidos de toda foto. | Ciclo 5 |

## 5. Riscos jurídicos (não é parecer de advogado)

**"Empresa querendo o site para ela"**
- Registrar a **marca** "S.D Serviços Digitais" no **INPI**. No Brasil, em regra, a marca é de quem registra primeiro.
- Registrar o **domínio** (.com.br) no Registro.br.
- O código está público. Sem uma licença, os direitos são seus, mas qualquer um consegue copiar na prática. Avaliar deixar o repositório **privado** antes do lançamento (o GitHub permite repositório privado grátis).

**"Processar o site"**
- Termos de uso claros: a S.D só aproxima; não intermedeia, não recebe e não garante pagamento ou serviço.
- O STF mudou em 2025 a regra do artigo 19 do Marco Civil da Internet. Pontos que afetam a S.D:
  - **anúncios e impulsionamentos pagos** passam a ter presunção de responsabilidade da plataforma. O **destaque** é um impulsionamento pago. Por isso, conferir o CNPJ de quem assina o destaque é ainda mais importante;
  - a plataforma deve ter **regras publicadas**, **canal de notificação** (denúncia) para usuários e não usuários, processo de moderação e **relatório anual de transparência**;
  - a plataforma se protege quando prova que agiu **rápido e com cuidado** ao retirar conteúdo ilícito depois de avisada.
- Avaliações e fotos são conteúdo de terceiros: ter um botão "Denunciar" e prazo de resposta.
- LGPD: política de privacidade, canal para pedidos sobre dados e plano de aviso de vazamento (já no Ciclo 5).

## 6. Impostos (não é orientação contábil)

- Cobrar o destaque e receber dinheiro de anúncios exige um **CNPJ da S.D**.
- A atividade de portal/plataforma na internet (CNAE **6319-4/00**) **não é permitida para MEI**.
- No **Simples Nacional**, serviços ficam no Anexo III (a partir de **6%**) ou no Anexo V (a partir de **15,5%**). Com o **Fator R** (folha de pagamento, incluindo pró-labore, igual ou acima de 28% do faturamento), a empresa vai para o Anexo III, que paga menos.
- Para pagar o mínimo **dentro da lei**: escolher com um contador a atividade (CNAE) e o anexo certos antes de abrir o CNPJ, e planejar o pró-labore para o Fator R.
- A reforma tributária (IBS/CBS) está em transição. Confirmar as regras com o contador na hora de abrir a empresa.

## 7. Anúncios: onde pode

Regras do Google AdSense (o serviço mais comum):
- **Não pode:** em conversas privadas e chats (o **assistente do Suporte**), em pop-ups, em páginas que redirecionam sozinhas, nem em conteúdo que o Google não consegue ver (páginas que exigem login, como perfis e o quadro).
- **Cuidado com clique sem querer:** manter espaço entre o anúncio e botões e menus. O anúncio não pode parecer item do menu.
- **Bons lugares para começar:** Home do visitante, Sobre nós e páginas de conteúdo aberto (ex.: dicas de manutenção).
- Anúncios usam **cookies**: precisa de aviso e consentimento (LGPD) antes de ligar.

## Fontes

- [Google AdSense — política de posicionamento de anúncios](https://support.google.com/adsense/answer/1346295?hl=pt)
- [Google AdSense — políticas do programa](https://support.google.com/adsense/answer/23921?hl=pt)
- [Tabelas Fiscais — CNAE 6319-4/00](https://tabelasfiscais.com.br/cnae/6319400)
- [Agilize — atividades e anexos do Simples Nacional 2026](https://agilize.com.br/artigos/atividades-anexos-simples-nacional-2026/)
- [Teletime — STF publica decisão sobre o art. 19 do Marco Civil (06/11/2025)](https://teletime.com.br/06/11/2025/stf-publica-decisao-sobre-o-art-19-do-marco-civil-da-internet/)

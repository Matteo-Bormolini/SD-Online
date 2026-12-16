/* =====================================================================
   S.D SERVIÇOS DIGITAIS — CONFIGURAÇÃO ÚNICA (configuracoes/config.js)
   Ordem dos scripts em TODA página (todos com "defer"):
     1. ../seguranca/acesso.js   → regras de quem vê o quê
     2. ../configuracoes/config.js (este arquivo)
     3. ../navbar/navbar.js  e  ../rodape/rodape.js
     4. componentes e o script da própria página
     5. ../firebase/firebase.js (ÚLTIMO, com type="module", sem defer)
   Aqui ficam: caminhos das páginas, menu, rodapé, lojas, ícones,
   categorias, lista de serviços, destaque pago, mapa, tema salvo, sessão da tela
   e funções usadas pela NavBar, pelo Rodapé e pelas páginas.

   Cada página informa no <body>:
     data-pagina="inicio"   → id do item do menu que fica destacado
     data-logado="nao|sim"  → o SERVIDOR preenche (só muda a TELA)
     data-tipo="cliente-cpf|cliente-cnpj|prestador|adm" (quando logado)
     data-raiz="../"        → caminho até a pasta SDOnline
   ATENÇÃO: esconder/mostrar na tela NÃO é segurança. O controle de
   acesso real tem de ser feito no servidor.
   ===================================================================== */
(function () {
  "use strict";

  /* ---------- 0. PROTEÇÃO CONTRA "SITE DENTRO DE OUTRO SITE" (v0.9.7) ----------
     Clickjacking: um site falso coloca a S.D escondida dentro dele (iframe) para a pessoa clicar
     sem perceber. O GitHub Pages não deixa mandar o cabeçalho que proíbe isso (frame-ancestors),
     então a página confere sozinha: se estiver dentro de outro site, ESCONDE tudo (classe sd-emoldurado
     em configuracoes/base.css) e mostra só um link para abrir a S.D na janela inteira (o navegador
     só deixa trocar a janela com o clique da pessoa). */
  let emoldurado = false;
  try { emoldurado = window.top !== window.self; } catch (_) { emoldurado = true; }
  if (emoldurado) {
    document.documentElement.classList.add("sd-emoldurado");
    document.addEventListener("DOMContentLoaded", () => {
      const aviso = document.createElement("p");
      aviso.className = "sd-emoldurado-aviso";
      const link = document.createElement("a");
      link.href = location.href; link.target = "_top"; link.rel = "noopener";
      link.textContent = "Abrir a S.D Serviços Digitais com segurança";
      aviso.append("Por segurança, a S.D não funciona dentro de outro site. ", link);
      document.body.append(aviso);
    });
  }

  /* ---------- 1. CONFIGURAÇÃO (editar aqui) ---------- */
  const CONFIG = {
    nome: "S.D Serviços Digitais",
    // v0.9.6 (parte 5): 2 imagens oficiais (escolha do Matteo, 10/12/2026). Arquivos em fotos/marca/:
    //   LOGO DA MARCA (losangos vinho com borda creme e dourada): logo.webp (barra e rodapé) ·
    //     logo-256.png (Google) · logo-oficial.png (original recortado, só para guardar) · compartilhar.jpg
    //   ÍCONE DO APP (quadrado vinho com losangos brancos): favicon.png (aba) · apple-touch-icon.png
    //     (atalho no celular) · icone-app-192.png e icone-app-512.png (para o app/PWA) · icone-app-original.png
    logo: "fotos/marca/logo.webp",
    favicon: "fotos/marca/favicon.png",
    iconeCelular: "fotos/marca/apple-touch-icon.png",

    // v0.9.6 DIVULGAÇÃO ← MUDE AQUI quando o site mudar de endereço (Firebase Hosting / domínio próprio).
    //   enderecoPublico: endereço que vai nas mensagens de indicação (WhatsApp).
    //   indicar: texto pronto de cada botão "Indicar" (a pessoa pode editar antes de enviar).
    //   Os <meta property="og:..."> das páginas públicas também têm o endereço (lista em docs/divulgacao-sem-custo.md).
    enderecoPublico: "https://matteo-bormolini.github.io/SD-Online/",
    indicar: {
      cliente:   "Conheci a S.D Serviços Digitais: lá você encontra prestadores de serviço perto de casa e pede orçamentos grátis. Veja:",
      prestador: "Agora estou na S.D Serviços Digitais! Lá você me encontra, vê minhas avaliações e pede orçamento grátis. Veja:",
      // v0.9.6: cliente convida um profissional que ainda não está na S.D (busca vazia)
      convidarPrestador: "Você presta serviço? Cadastre-se grátis na S.D Serviços Digitais e receba pedidos de clientes da sua região:"
    },

    // Login: sempre o REAL pelo Firebase (firebase/firebase.js).
    // O modo demonstração (dados fictícios) foi retirado na v0.7.9.

    // Caminhos a partir da pasta SDOnline (cada página = <pasta>/index.html)
    paginas: {
      inicio:      "home/index.html",
      login:       "login-cadastro/index.html",
      cadastro:    "login-cadastro/index.html?acao=criar-conta",
      sair:        "login-cadastro/index.html?sair=1",
      avaliacoes:  "avaliacoes/index.html",
      // Documentos legais (v0.9.3: 2 páginas, 1 documento em cada)
      politicas:   "politica-privacidade/index.html",
      termos:      "politica-privacidade/termos.html",               // Termos de Uso
      privacidade: "politica-privacidade/privacidade.html",          // Política de Privacidade
      seguranca:   "politica-privacidade/seguranca.html",            // v0.9.7: Segurança na S.D (página pública)
      localizarPrestador: "localizar-prestador/index.html",
      perfilPrestador:    "perfil-prestador/index.html",             // abre com ?visao=cliente&id=...
      seusServicos:       "seus-servicos/index.html",                // quadro do prestador (v0.8.7; pasta renomeada em 27/11)
      convite:            "convite/index.html",                      // v0.9.7: convite de funcionário (?c=código)
      perfilEquipe:       "perfil-equipe/index.html"                 // v0.9.7: perfil do funcionário
    },

    // "Meu perfil" abre a página do tipo de usuário (data-tipo no <body>)
    perfilPorTipo: {
      "adm":          "perfil-adm/index.html",
      "cliente-cpf":  "perfil-cliente-cpf/index.html",
      "cliente-cnpj": "perfil-cliente-cnpj/index.html",
      "prestador":    "perfil-prestador/index.html",
      "equipe-prestador": "perfil-equipe/index.html",          // v0.9.7: funcionários
      "equipe-cnpj":      "perfil-equipe/index.html"
    },

    // Itens da NavBar (5). requerLogin: cadeado + vai ao login até a pessoa entrar.
    // Depois do login, o item só aparece se seguranca/acesso.js permitir.
    //   "Serviços"       (id clientes)  → só clientes: buscar prestadores e pedir orçamento.
    //   "Seus Serviços"  (id prestador) → só prestador: quadro de contatos, orçamentos e serviços.
    menu: [
      { id: "inicio",    texto: "Início",        href: "home/index.html" },
      { id: "clientes",  texto: "Serviços",      href: "localizar-prestador/index.html",   requerLogin: true },
      { id: "prestador", texto: "Seus Serviços", href: "seus-servicos/index.html",         requerLogin: true },
      { id: "politicas", texto: "Políticas",     href: "politica-privacidade/index.html" },
      { id: "suporte",   texto: "Suporte",       href: "suporte/index.html" }
    ],

    // Rodapé: coluna "Navegação"
    rodapeLinks: ["clientes", "prestador", "suporte"],
    // Rodapé: documentos legais na linha de baixo (canto direito) — v0.9.3: nomes padronizados
    rodapeDocumentos: [
      { texto: "Termos de Uso",           href: "politica-privacidade/termos.html" },
      { texto: "Política de Privacidade", href: "politica-privacidade/privacidade.html" }
    ],

    // DOCUMENTOS LEGAIS (Termos de Uso e Política de Privacidade) ← MUDE AQUI
    //   versao: data da versão em vigor (AAAA-MM-DD). Ao mudar, toda conta logada vê o
    //           pop-up para aceitar de novo (firebase/firebase.js, seção 10d).
    //   politica-privacidade/politicas.js preenche as 2 páginas com estes campos.
    //   documento vazio = a linha "CPF ou CNPJ" some (v0.9.6: decidido não mostrar CPF;
    //   com CNPJ, preencher aqui, ex.: "12.345.678/0001-90").
    //   email = ÚNICO e-mail público da S.D (Termos, Privacidade, denúncias e Suporte).
    legal: {
      versao:      "2026-12-16",          // v0.9.8: o prestador autoriza mostrar o WhatsApp (antes começava ligado) · 2026-12-11: segurança
      responsavel: "Matteo Carrion Bormolini",
      documento:   "",
      cidade:      "Indaiatuba/SP",
      email:       "sd.online.suporte@gmail.com"
    },
    // v0.9.7 · AVISOS NO CELULAR (push) ← COLE AQUI a chave PÚBLICA (não é segredo):
    //   Firebase → Configurações do projeto → Cloud Messaging → Certificados push da Web → Gerar par de chaves.
    //   Vazio = o bloco "Avisos no celular" não aparece. Quem envia é servidor/cloudflare-worker.js.
    push: {
      // v0.9.8 (15/12/2026): chave pública do projeto plataforma-sdonline (não é segredo). Os avisos só chegam com o Worker ligado.
      chaveVapid: "BOP0v7va1TrZIR3xvBlQ9OSrtFeGNkzG6g68XgQCqc90Ytq7dQQiHIIZl-o8ocM21PJLBRX0SA3HUOqrPRxMRRU"
    },
    // Lojas: deixar href vazio até o app ser publicado. v0.9.8: loja sem link NÃO aparece (sem "Em breve").
    // selo = arquivo OFICIAL baixado da Apple/Google (não desenhar nem recolorir).
    // Vazio = botão de texto com ícone de celular. Depois de salvar o arquivo em
    // fotos/marca/lojas/ (ver LEIA-ME de lá), preencher: "fotos/marca/lojas/app-store.svg".
    lojas: [
      { nome: "Google Play", href: "", selo: "" },
      { nome: "App Store",   href: "", selo: "" }
    ],

    // CEP → endereço automático (grátis, sem chave). Tenta o 1º; se falhar, o 2º.
    // {cep} é trocado pelos 8 dígitos. Ver componentes/endereco/endereco.js.
    cep: {
      provedores: [
        { nome: "ViaCEP",   url: "https://viacep.com.br/ws/{cep}/json/" },
        { nome: "BrasilAPI", url: "https://brasilapi.com.br/api/cep/v1/{cep}" }
      ],
      tempoLimiteMs: 6000
    },

    // SERVIDOR (API) próprio — ainda NÃO existe (hoje é o Firebase). Quando existir, preencher "base".
    // Rotas usadas por servicos/recuperacao.js e servicos/autenticacao (futuro).
    api: {
      base: "",
      rotas: {
        entrar:            "/auth/entrar",
        solicitarLinkSenha: "/auth/recuperar-senha",          // POST { email }
        validarLinkSenha:   "/auth/recuperar-senha/validar",  // POST { token }
        redefinirSenha:     "/auth/recuperar-senha/redefinir" // POST { token, novaSenha }
      }
    },

    // DESTAQUE — a "tag" é a palavra usada no banco de dados e no HTML.
    // Dado do prestador:  tags: ["destaque"]   → HTML: data-tag="destaque"
    // O CSS (base.css, seção 7) pinta qualquer elemento com essa tag de vermelho.
    // rotulo = nome que o CLIENTE vê (v0.9.5: "Destaque", sem "pago"). Quando o destaque
    // passar a ser cobrado, a lei pede que o anúncio seja identificado (ex.: "Destaque · Patrocinado").
    destaque: { tag: "destaque", rotulo: "Destaque" },

    // TEMA: a escolha (claro/escuro) fica salva neste navegador até clicar de novo
    chaveTema: "sd-tema",

    // MAPA (grátis, sem chave): MapLibre GL + mapas do OpenFreeMap.
    // Para trocar de servidor de mapas, mude só "estilo".
    mapa: {
      script: "https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.0/dist/maplibre-gl.js",
      css:    "https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.0/dist/maplibre-gl.css",
      estilo: "https://tiles.openfreemap.org/styles/liberty",
      centroPadrao: { lat: -23.5505, lng: -46.6333 },  // São Paulo (usado se não houver localização)
      zoom: 12
    },

    // CATEGORIAS EM FOCO (manutenções + itens) — usadas na Home e em Localizar prestador.
    // Guardadas para o futuro (NÃO excluir, só ocultas): Serviços domésticos, Aulas,
    // Eventos, Beleza e bem-estar, Automóveis, Pets.
    categorias: [
      { id: "eletrica",      nome: "Elétrica",                        desc: "Tomadas, quadros e iluminação",       icone: "raio" },
      { id: "hidraulica",    nome: "Hidráulica",                      desc: "Vazamentos, canos e bombas",          icone: "gota" },
      { id: "infiltracao",   nome: "Infiltração e impermeabilização", desc: "Lajes, paredes e telhados",           icone: "telhado" },
      { id: "pintura",       nome: "Pintura",                         desc: "Interna, externa e fachadas",         icone: "pincel" },
      { id: "climatizacao",  nome: "Ar-condicionado",                 desc: "Instalação, limpeza e reparo",        icone: "floco" },
      { id: "portoes",       nome: "Portões e interfones",            desc: "Motores, fechaduras e interfonia",    icone: "portao" },
      { id: "monitoramento", nome: "Câmeras e monitoramento",         desc: "CFTV, TVs e gravadores",              icone: "camera" },
      { id: "reparos",       nome: "Reparos gerais",                  desc: "Alvenaria, marcenaria e serralheria", icone: "chave" },
      { id: "equipamentos",  nome: "Comprar equipamentos",            desc: "Orçamentos de equipamentos e materiais", icone: "carrinho" }   // v0.9.8: sem "Compare preços do mercado" (a S.D não pesquisa preços fora; só compara os orçamentos recebidos)
    ],

    // LISTA ÚNICA DE SERVIÇOS ← MUDE AQUI (prestador escolhe; a busca usa "cat")
    //   principal: true → aparece em "Área de atuação" (serviço principal)
    //   todos aparecem em "Atividades secundárias" (menos o que já é o principal)
    //   cat → tipos de serviço (ids de "categorias" acima) onde o prestador aparece na busca
    servicos: [
      { nome: "Manutenção predial (geral)",               cat: ["reparos"], principal: true },
      { nome: "Elétrica",                                 cat: ["eletrica"], principal: true },
      { nome: "Hidráulica",                               cat: ["hidraulica"], principal: true },
      { nome: "Pintura e revestimentos",                  cat: ["pintura"], principal: true },
      { nome: "Telhados, calhas e impermeabilização",     cat: ["infiltracao"], principal: true },
      { nome: "Ar-condicionado e refrigeração",           cat: ["climatizacao"], principal: true },
      { nome: "Portões, interfones e CFTV",               cat: ["portoes", "monitoramento"], principal: true },
      { nome: "Elevadores",                               cat: ["reparos"], principal: true },
      { nome: "Sistemas de incêndio",                     cat: ["reparos"], principal: true },
      { nome: "Caixa d'água, bombas e reservatórios",     cat: ["hidraulica"], principal: true },
      { nome: "Jardinagem e paisagismo",                  cat: ["reparos"], principal: true },
      { nome: "Fornecimento de equipamentos e materiais", cat: ["equipamentos"], principal: true },
      { nome: "Alvenaria e pequenas reformas",            cat: ["reparos"] },
      { nome: "Marcenaria",                               cat: ["reparos"] },
      { nome: "Serralheria",                              cat: ["reparos", "portoes"] },
      { nome: "Vidraçaria",                               cat: ["reparos"] },
      { nome: "Gesso e drywall",                          cat: ["reparos", "pintura"] },
      { nome: "Pisos e azulejos",                         cat: ["reparos"] },
      { nome: "Desentupimento",                           cat: ["hidraulica"] },
      { nome: "Caça-vazamento",                           cat: ["hidraulica", "infiltracao"] },
      { nome: "Iluminação e quadros elétricos",           cat: ["eletrica"] },
      { nome: "Câmeras e alarmes",                        cat: ["monitoramento"] },
      { nome: "Fechaduras e chaveiro",                    cat: ["portoes"] },
      { nome: "Limpeza pós-obra",                         cat: ["reparos"] },
      { nome: "Dedetização e controle de pragas",         cat: ["reparos"] },
      { nome: "Montagem de móveis",                       cat: ["reparos"] },
      { nome: "Borracharia",                              cat: ["reparos"] },
      { nome: "Outra",                                    cat: ["reparos"], principal: true }
    ],
    // Aviso mostrado ao cliente sobre as atividades secundárias ← MUDE AQUI
    avisoSecundarias: "Atividades secundárias podem ter uma taxa de serviço complementar/adicional, combinada diretamente com o prestador.",
    // Ano mais antigo em "Início das atividades" (o mais novo é sempre o ano atual)
    anoInicioMinimo: 1975
  };

  /* ---------- 1b. TEMA SALVO ----------
     Aplicado aqui (antes de montar a NavBar) para a página já abrir no tema escolhido.
     Sem armazenamento disponível (aba anônima, bloqueio), abre no claro. */
  const tema = {
    ler() {
      try { return localStorage.getItem(CONFIG.chaveTema) === "escuro" ? "escuro" : "claro"; }
      catch (_) { return "claro"; }
    },
    salvar(valor) {
      try { localStorage.setItem(CONFIG.chaveTema, valor === "escuro" ? "escuro" : "claro"); }
      catch (_) { /* navegador sem armazenamento: vale só nesta página */ }
    }
  };
  document.documentElement.setAttribute("data-tema", tema.ler());

  /* ---------- 2. ÍCONES (SVG, cor herdada) ---------- */
  const svg = (conteudo, traco = 2) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${traco}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${conteudo}</svg>`;
  const ICONES = {
    cadeado: svg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', 2.2).replace("<svg ", '<svg class="cadeado" '),
    lua:     svg('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>'),
    sol:     svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
    usuario: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
    sair:    svg('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>'),
    entrar:  svg('<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"/>'),
    menu:    svg('<path d="M4 6h16M4 12h16M4 18h16"/>', 2.2),
    fechar:  svg('<path d="M18 6 6 18M6 6l12 12"/>', 2.2),
    celular: svg('<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>'),
    bandeira: svg('<path d="M5 21V4"/><path d="M5 4h12l-2.5 4 2.5 4H5"/>'),   // v0.9.6: Denunciar
    whatsapp: svg('<path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 21l2.1-5.4A8.4 8.4 0 1 1 21 11.5Z"/>'),
    local:   svg('<path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12Z"/><circle cx="12" cy="9" r="2.5"/>')
  };

  // Ícones das categorias (traço, cor herdada) — mesmo desenho na Home e nas buscas
  const ICONES_CATEGORIA = {
    raio:     '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>',
    gota:     '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z"/>',
    telhado:  '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/>',
    pincel:   '<path d="M4 4h12v5H4z"/><path d="M16 6h3v5h-7v3"/><path d="M11 14h2v6h-2z"/>',
    floco:    '<path d="M12 2v20M3.5 7l17 10M20.5 7l-17 10"/><path d="m9 4 3 2 3-2M9 20l3-2 3 2"/>',
    portao:   '<path d="M3 21V8l9-5 9 5v13"/><path d="M7 21V11h10v10M10 11v10M14 11v10"/>',
    camera:   '<path d="M3 7h12l5-3v10l-5-3H3z"/><path d="M7 11v5M5 20h8"/>',
    chave:    '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.2L3 17.8V21h3.2l6.3-6.3a4 4 0 0 0 5.2-5.4l-2.6 2.6-2.8-2.8 2.4-2.8Z"/>',
    carrinho: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.5 12h11.5l2-8H6.2"/>'
  };
  const iconeCategoria = (nome) => svg(ICONES_CATEGORIA[nome] || "");

  /* ---------- 3. SESSÃO DA TELA ----------
     Guarda só { tipo, nome } (e o uid no modo Firebase). NUNCA guarda senha.
     - Firebase: chave "sd-sessao", gravada por firebase/firebase.js depois do
       login (nesta aba, ou no navegador se marcar "Continuar conectado").
     Serve só para a NavBar e o menu. Quem protege os dados é o banco. */
  const CHAVE_SESSAO = "sd-sessao";
  const acesso = window.SD_ACESSO;
  const lerDe = (area) => { try { return JSON.parse(area.getItem(CHAVE_SESSAO) || "null"); } catch (_) { return null; } };
  const sessao = {
    ler() {
      const s = lerDe(sessionStorage) || lerDe(localStorage);
      return s && acesso && acesso.perfilValido(s.tipo) && s.tipo !== "visitante" ? s : null;
    },
    sair() {
      [sessionStorage, localStorage].forEach((a) => { try { a.removeItem(CHAVE_SESSAO); } catch (_) { /* sem armazenamento */ } });
    }
  };

  // "?sair=1" encerra a sessão ANTES de montar a NavBar (assim ela já aparece deslogada)
  if (new URLSearchParams(location.search).get("sair") === "1") sessao.sair();

  // Aplica a sessão da tela no <body> (quem grava é o firebase.js depois do login)
  (function aplicarSessao() {
    const s = sessao.ler();
    if (!s || !document.body) return;
    document.body.dataset.logado = "sim";
    document.body.dataset.tipo = s.tipo;
    if (s.nome) document.body.dataset.nome = s.nome;
  })();

  /* ---------- 3b. PROTEÇÃO DAS PÁGINAS (na TELA) ----------
     A página diz no <body> qual regra de seguranca/acesso.js ela usa:
       data-recurso="perfil-adm"                        → regra da página
       data-recurso-publico="perfil-prestador-publico"  → (opcional) versão pública
     Sem permissão: visitante vai para o login; quem já entrou vai para o início.
     Os DADOS de verdade são protegidos pelas regras do banco (firebase/firestore.rules). */
  (function protegerPagina() {
    const b = document.body;
    if (!b || !acesso || !b.dataset.recurso) return;
    const s = sessao.ler();
    const tipo = s ? s.tipo : "visitante";
    if (acesso.pode(tipo, b.dataset.recurso)) return;
    const publico = b.dataset.recursoPublico;
    if (publico && acesso.pode(tipo, publico)) {
      b.dataset.visao = "cliente";                       // abre só a versão pública
      const url = new URL(location.href);
      if (url.searchParams.get("visao") !== "cliente") {
        url.searchParams.set("visao", "cliente");
        location.replace(url.href);
      }
      return;
    }
    const destino = tipo === "visitante"
      ? `${CONFIG.paginas.login}?destino=${encodeURIComponent(b.dataset.recurso)}`
      : CONFIG.paginas.inicio;
    location.replace((b.dataset.raiz || "") + destino);
  })();

  /* ---------- 4. ESTADO DA PÁGINA (lido do <body>) ---------- */
  const corpo = () => document.body || document.createElement("body");
  const raiz = () => corpo().dataset.raiz || "";
  const logado = () => corpo().dataset.logado === "sim";
  const paginaAtual = () => corpo().dataset.pagina || "";
  const tipoUsuario = () => (logado() ? corpo().dataset.tipo || "" : "visitante");
  // Aberto pelo app (?plataforma=app) ou instalado (standalone) → esconde "Baixe o app"
  const ehApp = () =>
    new URLSearchParams(location.search).get("plataforma") === "app" ||
    (typeof window.matchMedia === "function" && window.matchMedia("(display-mode: standalone)").matches);

  /* ---------- 5. FUNÇÕES DE APOIO ---------- */
  // Escapa texto antes de colocar no HTML (evita injeção)
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // Iniciais do nome (2 letras) para avatar sem foto
  const iniciais = (nome) => String(nome || "").split(/\s+/).filter((p) => /[A-Za-zÀ-ú]/.test(p)).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
  // Monta o caminho a partir da raiz do site (links externos e data:/blob: ficam iguais)
  const caminho = (rel) => (/^(https?:|mailto:|tel:|data:|blob:|#)/i.test(rel) ? rel : raiz() + rel);

  const urlPagina = (nome) => caminho(CONFIG.paginas[nome] || CONFIG.paginas.inicio);
  const urlPerfil = () => caminho(CONFIG.perfilPorTipo[tipoUsuario()] || CONFIG.perfilPorTipo["cliente-cpf"]);
  // Pode ver o recurso? (usa seguranca/acesso.js; sem o arquivo, mostra tudo)
  const pode = (recurso) => (acesso ? acesso.pode(tipoUsuario(), recurso) : true);

  // Item bloqueado → login com destino; liberado → página real
  function hrefItem(item) {
    if (item.requerLogin && !logado()) {
      return `${urlPagina("login")}?destino=${encodeURIComponent(item.id)}`;
    }
    return caminho(item.href);
  }
  // Itens que aparecem: visitante vê todos (os bloqueados com cadeado);
  // logado vê só os permitidos para o seu tipo (ex.: prestador não vê "Serviços").
  const itemVisivel = (item) => !logado() || pode(item.id);

  // <a> de um item do menu (usado na NavBar e no Rodapé)
  function linkMenu(item, marcarAtual) {
    const bloqueado = item.requerLogin && !logado();
    const atual = marcarAtual && item.id === paginaAtual() ? ' aria-current="page"' : "";
    const extra = bloqueado ? ` aria-label="${esc(item.texto)} (requer login)" title="Disponível após entrar na conta"` : "";
    return `<a href="${esc(hrefItem(item))}"${atual}${extra}>${bloqueado ? ICONES.cadeado : ""}<span>${esc(item.texto)}</span></a>`;
  }

  // Destaque: o item tem a tag "destaque"? (ex.: { tags: ["destaque"] })
  const ehDestaque = (item) => !!item && Array.isArray(item.tags) && item.tags.includes(CONFIG.destaque.tag);

  // Serviços → tipos de serviço (ids das categorias) onde o prestador aparece na busca
  function categoriasDe(principal, secundarias) {
    const nomes = [principal, ...(secundarias || [])].filter(Boolean);
    const ids = new Set();
    nomes.forEach((n) => { const s = CONFIG.servicos.find((x) => x.nome === n); if (s) s.cat.forEach((c) => ids.add(c)); });
    return [...ids];
  }

  // Ícone da aba do navegador e do atalho no celular (se a página não tiver um)
  if (document.head) {
    if (!document.querySelector('link[rel~="icon"]')) {
      const icone = document.createElement("link");
      icone.rel = "icon"; icone.type = "image/png"; icone.sizes = "48x48";
      icone.href = caminho(CONFIG.favicon);
      document.head.appendChild(icone);
    }
    if (!document.querySelector('link[rel="apple-touch-icon"]')) {
      const atalho = document.createElement("link");
      atalho.rel = "apple-touch-icon"; atalho.href = caminho(CONFIG.iconeCelular);
      document.head.appendChild(atalho);
    }
  }

  // v0.9.6: logo oficial em <img> (barra e rodapé). alt vazio: o link em volta já tem o nome da S.D.
  // Tamanho real do arquivo 113 × 160 (o CSS define a altura na tela).
  const logoHtml = () =>
    `<img class="marca-logo" src="${caminho(CONFIG.logo)}" alt="" width="113" height="160" decoding="async">`;

  /* ---------- 5a. TEMPO DE RESPOSTA (v0.9.6) ----------
     Horas → texto curto. Usado na busca, no perfil público e na comparação de orçamentos.
     Na busca e no perfil só aparece com pelo menos "minimo" respostas (poucos contatos enganam). */
  const RESPOSTA_MINIMO = 3;
  function tempoResposta(horas) {
    if (horas === null || horas === undefined || !isFinite(horas)) return "—";
    if (horas < 1) return "menos de 1 hora";
    if (horas < 24) { const h = Math.round(horas); return `${h} ${h === 1 ? "hora" : "horas"}`; }
    const d = Math.round(horas / 24); return `${d} ${d === 1 ? "dia" : "dias"}`;
  }
  // vitrine.resposta = { horas, total } (gravado pelo adm na aba Indicadores) → frase ou "" (poucos dados)
  const textoResposta = (r) => (r && Number(r.total) >= RESPOSTA_MINIMO && isFinite(r.horas)
    ? `Costuma responder em ${tempoResposta(Number(r.horas))}` : "");

  /* ---------- 5b. INDICAR A S.D (v0.9.6) ----------
     Link do WhatsApp com a mensagem pronta (o WhatsApp abre e a pessoa escolhe para quem enviar).
     Grátis, sem cadastro em outro serviço e sem guardar nada. publico = "cliente" | "prestador". */
  function linkIndicar(publico) {
    const texto = (CONFIG.indicar[publico] || CONFIG.indicar.cliente) + " " + CONFIG.enderecoPublico;
    return "https://wa.me/?text=" + encodeURIComponent(texto);
  }

  /* ---------- 6. EXPORTA PARA navbar.js, rodape.js e páginas ---------- */
  window.SD = Object.freeze({
    config: CONFIG, icones: ICONES, sessao, tema, iconeCategoria, ehDestaque, categoriasDe, logoHtml,
    tempoResposta, textoResposta, RESPOSTA_MINIMO,
    iconesCategoria: Object.freeze({ ...ICONES_CATEGORIA }),
    esc, iniciais, caminho, urlPagina, urlPerfil, hrefItem, linkMenu, itemVisivel, pode,
    logado, paginaAtual, tipoUsuario, ehApp, linkIndicar
  });
})();

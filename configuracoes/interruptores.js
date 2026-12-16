/* =====================================================================
   S.D — LISTA ÚNICA DOS BOTÕES LIGA/DESLIGA (configuracoes/interruptores.js)
   PADRÃO DO SITE (09/11/2026):
     - TODO botão liga/desliga do site está cadastrado AQUI.
     - Desligado = cinza escuro · Ligado = vinho (cor do site).
     - Para ver a lista: Perfil do adm → aba Administração (v0.8.5; a página interruptores/ foi apagada).
   Para mudar o PADRÃO de um botão (como ele começa numa conta nova),
   troque "padrao: true/false" abaixo. O servidor usará esta mesma lista.

   Campos:
     nome     → texto que aparece ao lado do botão
     oQueFaz  → explicação simples (aparece na aba Administração do adm)
     ligado   → o que acontece quando está LIGADO
     desligado→ o que acontece quando está DESLIGADO
     padrao   → true = começa ligado · false = começa desligado
     quem     → tipos de conta que têm este botão
     onde     → em que página/lugar ele fica
     situacao → "ativo" (já na tela) ou "planejado" (ainda não criado)
     avisoDesligado → (opcional) aviso que aparece embaixo do botão quando ele está DESLIGADO
     avisoDesligadoPorTipo → (opcional) o mesmo, só para um tipo de conta: { prestador: "texto" }
   BOTÕES DE COMANDO (v0.8.5) — valem para o SITE TODO, só o adm muda (Perfil do adm → aba Administração):
     comando  → true = botão de comando do site (ligado = faz a regra · desligado = pula a etapa)
     campo    → nome do campo salvo no banco (configuracoes/site) ← igual a firebase/firestore.rules área 40
     grupo    → onde aparece na aba Administração: "todos" | "clientes" | "prestadores"
   Para criar um comando novo: copie um bloco com comando: true, troque id/nome/campo/grupo e
   acrescente o campo na área 40 das regras do banco.
   BOTÕES DE CADA PESSOA (v0.9.4: conta-ativa, verificado, destaque) — só na aba Usuários do adm;
   salvos por firebase/usuarios-adm.js (não usam o evento "sd:interruptor").
   ===================================================================== */
(function () {
  "use strict";

  const LISTA = {
    "localizacao": {
      nome: "Localização",
      oQueFaz: "Usa o endereço do cadastro para calcular distâncias e mostrar no mapa.",
      ligado: "Prestador aparece no mapa e na lista por proximidade. Cliente vê os prestadores do mais perto ao mais longe.",
      desligado: "Prestador continua na lista, mas sem ponto no mapa e sem distância (vai para o fim da lista). Cliente vê a lista em ordem alfabética.",
      // v0.8.4: aviso só para o prestador (cliente com ela desligada só perde a ordem por distância)
      avisoDesligadoPorTipo: { prestador: "Com a Localização desligada, você continua na busca, mas sem ponto no mapa e sem distância: fica no fim da lista e some quando o cliente filtra por distância." },
      padrao: true,
      quem: ["cliente-cpf", "cliente-cnpj", "prestador"],
      onde: "Meu perfil — linha das abas, à direita",
      situacao: "ativo"
    },
    "mostrar-contatos": {
      nome: "Mostrar meus contatos",
      oQueFaz: "Mostra o telefone principal (botões WhatsApp e Ligar) aos clientes com conta, no cartão da busca e no perfil do prestador. O e-mail nunca aparece. (Clientes CPF/CNPJ não têm este botão: o contato deles nunca aparece; quem libera contato é o prestador.)",
      ligado: "Quem entra no seu perfil vê os contatos (prestador: botões WhatsApp e Ligar funcionam, também na busca).",
      desligado: "Contatos escondidos. Eles só são liberados depois do orçamento, quando você autorizar.",
      padrao: true,
      quem: ["prestador"],
      // v0.9.8: no cadastro virou a caixa "Autorizo mostrar meu WhatsApp" (desmarcada = desligado). Contas antigas sem o campo: ligado.
      onde: "Cadastro do Prestador (caixa \"Autorizo mostrar meu WhatsApp\") e Meu perfil (Prestador) — linha das abas, à direita",
      situacao: "ativo",
      avisoDesligado: "Com os contatos escondidos, fica mais difícil o cliente falar com você antes do orçamento. Muitos clientes preferem prestadores que mostram o contato."
    },
    "compartilhar-dados-cpf": {
      nome: "Mostrar meus dados aos prestadores",
      oQueFaz: "Mostra também o seu bairro ao prestador que você chamar (o primeiro nome e a cidade vão sempre).",
      ligado: "Prestador vê primeiro nome, bairro e cidade.",
      desligado: "Prestador vê só primeiro nome e cidade.",
      padrao: false,
      quem: ["cliente-cpf"],
      onde: "Meu perfil (Cliente CPF) — bloco Privacidade",
      situacao: "ativo"
    },
    "tema-escuro": {
      nome: "Tema escuro",
      oQueFaz: "Troca as cores do site para o modo escuro. A escolha fica salva entre as páginas.",
      ligado: "Site escuro.",
      desligado: "Site claro (padrão).",
      padrao: false,
      quem: ["visitante", "cliente-cpf", "cliente-cnpj", "prestador", "adm"],
      onde: "Barra do menu (ícone de lua/sol)",
      situacao: "ativo"
    },
    "conferir-documentos": {
      nome: "Conferir CPF e CNPJ",
      oQueFaz: "No cadastro, confere os dígitos do CPF/CNPJ e consulta o CNPJ do prestador na Receita Federal (API pública). Vale para o SITE TODO.",
      ligado: "Só aceita CPF/CNPJ válido; prestador com CNPJ baixado, inapto ou suspenso não se cadastra.",
      desligado: "MODO TESTE: aceita qualquer CPF/CNPJ com o tamanho certo, sem consultar a Receita.",
      padrao: true,
      quem: ["adm"],
      onde: "Perfil do adm — aba Administração",
      situacao: "ativo",
      comando: true, campo: "conferirDocumentos", grupo: "todos",
      avisoDesligado: "Modo teste ligado: CPF e CNPJ não estão sendo conferidos. Ligue de novo antes de abrir o site ao público."
    },
    // v0.8.5: comando do site — mostra ou esconde TODOS os destaques
    "mostrar-destaques": {
      nome: "Mostrar destaques",
      oQueFaz: "Mostra os prestadores marcados como destaque pelos administradores (contorno vermelho e etiqueta). Vale para o SITE TODO.",
      ligado: "Prestadores em destaque aparecem com contorno vermelho e o selo P (\"Destaque\").",
      desligado: "Nenhum destaque aparece: todos os prestadores aparecem normais.",
      padrao: true,
      quem: ["adm"],
      onde: "Perfil do adm — aba Administração",
      situacao: "ativo",
      comando: true, campo: "mostrarDestaques", grupo: "clientes"
    },
    // v0.9.5: comando do site — caixa de pesquisa da Home dos clientes (DESLIGADA até existir IA/machine learning)
    "pesquisa-inicio": {
      nome: "Pesquisa página inicial",
      oQueFaz: "Mostra a caixa de pesquisa na página inicial dos clientes. Hoje a pesquisa leva sempre para a mesma página (não entende o pedido): fica desligada até existir uma pesquisa inteligente. Vale para o SITE TODO.",
      ligado: "A caixa de pesquisa aparece na página inicial dos clientes.",
      desligado: "Sem caixa de pesquisa: o cliente escolhe o tipo de serviço nas caixas da página inicial.",
      padrao: false,
      quem: ["adm"],
      onde: "Perfil do adm — aba Administração",
      situacao: "ativo",
      comando: true, campo: "pesquisaInicio", grupo: "clientes"
    },
    "destaque": {
      nome: "Destaque",
      oQueFaz: "Marca o prestador como destaque (contorno vermelho e etiqueta). Assinatura mensal, cancelável.",
      ligado: "Prestador aparece com contorno vermelho e o selo P (\"Destaque\") na busca.",
      desligado: "Prestador aparece normal.",
      padrao: false,
      quem: ["adm"],
      onde: "Perfil do adm → aba Usuários → Gerenciar (cada prestador). O comando \"Mostrar destaques\" liga/desliga todos.",
      situacao: "ativo"                                   // v0.9.4 (antes: planejado, US44)
    },
    // v0.9.4: botões de CADA PESSOA, só na aba Usuários do adm (não são comandos do site todo)
    "conta-ativa": {
      nome: "Conta ativa",
      oQueFaz: "Liga e desliga a conta de um cliente ou prestador. Contas de adm não aparecem com este botão.",
      ligado: "A conta funciona normalmente.",
      desligado: "Conta SUSPENSA: ao entrar, a pessoa só vê o aviso para falar com o Suporte; não lê nem grava nada e o prestador some da busca. O CPF/CNPJ continua reservado.",
      padrao: true,
      quem: ["adm"],
      onde: "Perfil do adm → aba Usuários → Gerenciar (cada conta)",
      situacao: "ativo"
    },
    "verificado": {
      nome: "Verificado",
      oQueFaz: "Selo de prestador conferido pela S.D (CNPJ/MEI ativo e dados conferidos pelo adm).",
      ligado: "Selo ✓ verde (\"Verificado\") na busca e etiqueta no perfil público do prestador.",
      desligado: "Sem etiqueta.",
      padrao: false,
      quem: ["adm"],
      onde: "Perfil do adm → aba Usuários → Gerenciar (cada prestador)",
      situacao: "ativo"
    }
  };

  /* ---------- Memória da DEMONSTRAÇÃO ----------
     Guarda a escolha só nesta aba (sessionStorage) para outras páginas
     lerem (ex.: Localizar prestador lê "localizacao").
     Na versão final quem guarda é o servidor. */
  const CHAVE = "sd-interruptores-demo";
  const lerTudo = () => { try { return JSON.parse(sessionStorage.getItem(CHAVE) || "{}"); } catch (_) { return {}; } };

  function ler(id) {
    const salvo = lerTudo()[id];
    if (typeof salvo === "boolean") return salvo;
    return LISTA[id] ? LISTA[id].padrao : false;
  }
  function gravar(id, ligado) {
    const tudo = lerTudo();
    tudo[id] = !!ligado;
    try { sessionStorage.setItem(CHAVE, JSON.stringify(tudo)); } catch (_) { /* sem armazenamento: só vale nesta tela */ }
  }

  window.SD_INTERRUPTORES = Object.freeze({ LISTA, ler, gravar });
})();

/* ---------- LIGAR OS BOTÕES DA PÁGINA ----------
   Qualquer página pode ter um botão assim (o resto é montado aqui):
     <button type="button" class="interruptor" data-interruptor="localizacao"></button>
   SD_INTERRUPTORES_LIGAR(raiz) liga todos dentro de "raiz" (padrão: a página).
   A cada troca dispara o evento "sd:interruptor" { id, ligado } no document. */
(function () {
  "use strict";
  const R = window.SD_INTERRUPTORES;
  if (!R) return;

  function montar(botao) {
    const id = botao.dataset.interruptor;
    const item = R.LISTA[id];
    if (!item) { console.error("[S.D] interruptor sem cadastro em configuracoes/interruptores.js:", id); return; }
    botao.type = "button";
    botao.setAttribute("role", "switch");
    botao.title = item.oQueFaz;
    if (!botao.querySelector(".interruptor-trilho")) {
      botao.innerHTML =
        '<span class="interruptor-trilho" aria-hidden="true"><span class="interruptor-bola"></span></span>' +
        '<span class="interruptor-texto"></span><span class="interruptor-estado" aria-hidden="true"></span>';
      botao.querySelector(".interruptor-texto").textContent = item.nome;
    }
    // Aviso que aparece embaixo do botão quando ele está desligado (se o cadastro tiver)
    let aviso = null;
    const textoAviso = (item.avisoDesligadoPorTipo && item.avisoDesligadoPorTipo[document.body.dataset.tipo]) || item.avisoDesligado;
    if (textoAviso) {
      aviso = document.createElement("p");
      aviso.className = "mensagem atencao interruptor-aviso";
      aviso.setAttribute("role", "status");
      aviso.textContent = textoAviso;
      botao.insertAdjacentElement("afterend", aviso);
    }
    const pintar = (ligado) => {
      botao.setAttribute("aria-checked", String(ligado));
      botao.querySelector(".interruptor-estado").textContent = ligado ? "Ligado" : "Desligado";
      if (aviso) aviso.hidden = ligado;
    };
    pintar(R.ler(id));
    botao.addEventListener("click", () => {
      const ligado = botao.getAttribute("aria-checked") !== "true";
      pintar(ligado);
      R.gravar(id, ligado);
      document.dispatchEvent(new CustomEvent("sd:interruptor", { detail: { id, ligado, item } }));
    });
  }

  window.SD_INTERRUPTORES_LIGAR = (raiz = document) =>
    raiz.querySelectorAll("button.interruptor[data-interruptor]").forEach(montar);
})();

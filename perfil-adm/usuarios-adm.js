/* =====================================================================
   S.D — ABA "USUÁRIOS" DO ADM (perfil-adm/usuarios-adm.js) · v0.9.4
   Todas as contas numa página só, separadas como na aba Administração:
   Tipo = Todos · Clientes (CPF / CNPJ) · Prestadores · Adm.
     • Filtros: busca (nome, e-mail, CPF/CNPJ, telefone, cidade), tipo, situação
       (ativas, suspensas, esperando e-mail, CPF/CNPJ sem conta), letra A–Z e ordem.
     • Cada linha: nome, tipo, e-mail, cidade, criada em e último acesso.
     • "Gerenciar": botões (Conta ativa, Verificado, Destaque), dados e ações
       (editar, link de nova senha, e-mail, cartão público, excluir; apagar
       cadastro pendente; liberar CPF/CNPJ).
   A aba Administração continua SÓ com os comandos do site todo (separação de 24/11/2026).
   Banco: só por firebase/usuarios-adm.js (window.SDUsuariosAdm). Regras v0.9.4 conferem tudo.
   Padrão do site: excluir, suspender, reativar, editar e liberar pedem confirmação.
   A lista só é lida quando a aba é aberta (economiza leituras do plano grátis).
   v0.9.7: cada botão só aparece para quem tem a PERMISSÃO (o banco confere de novo);
   excluir só conta SUSPENSA, com motivo, palavra EXCLUIR e senha; Verificado pede a
   conferência do CNPJ e do telefone; "Encerrar sessões" derruba o login em todos os aparelhos.
   ===================================================================== */
(function () {
  "use strict";
  const SD = window.SD, U = window.SDUtil;
  const raiz = document.getElementById("adm-usuarios");
  if (!raiz || !SD) return;

  /* ---------- 1. TEXTOS E OPÇÕES ← MUDE AQUI ---------- */
  const TIPO_NOME = { "cliente-cpf": "Cliente CPF", "cliente-cnpj": "Cliente CNPJ", prestador: "Prestador", adm: "Administrador" };
  const GRUPOS = { todos: "Todos", clientes: "Clientes", prestadores: "Prestadores", adm: "Adm" };   // mesma separação da aba Administração
  const SUB_CLIENTES = { ambos: "CPF e CNPJ", cpf: "Só CPF", cnpj: "Só CNPJ" };
  const SITUACOES = { todas: "Todas", ativas: "Ativas", suspensas: "Suspensas", pendentes: "Esperando e-mail", reservas: "CPF/CNPJ sem conta" };
  const ORDENS = { nome: "Nome (A–Z)", novos: "Mais novos primeiro", "acesso-recente": "Último acesso: mais recente", "acesso-antigo": "Último acesso: mais antigo" };
  const ROTULOS = {
    nome: "Nome completo", razaoSocial: "Razão social", nomeFantasia: "Nome fantasia",
    responsavelNome: "Responsável", responsavelCargo: "Cargo do responsável", sobre: "Sobre a empresa (aparece no cartão da busca)"
  };
  const POR_PAGINA = 50;                                  // linhas por vez ("Mostrar mais")
  const LETRAS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ#".split("");
  const TEXTO_SUSPENDER = "A pessoa continua conseguindo entrar, mas só vê o aviso \"Conta suspensa — fale com o Suporte\": não lê nem grava nada, e o prestador some da busca. O CPF/CNPJ continua reservado. Dá para reativar depois.";
  const TEXTO_EXCLUIR = "Apaga o perfil, os contatos e orçamentos, os avisos, as fotos, as avaliações, o cartão público e a reserva do CPF/CNPJ. Não dá para desfazer. O login some na próxima vez que a pessoa tentar entrar. Para impedir um novo cadastro com o mesmo CPF/CNPJ, deixe a conta só suspensa.";
  const TEXTO_SESSOES = "A pessoa sai da conta em TODOS os aparelhos (celular, computador) e precisa entrar de novo com a senha. Use quando houver suspeita de conta invadida ou aparelho perdido.";
  // v0.9.7 · Critérios PÚBLICOS do selo Verificado (os mesmos dos Termos de Uso, item 8) ← MUDE AQUI junto com os Termos
  const CRITERIOS_VERIFICADO = [
    ["cnpj", "CNPJ ATIVO na Receita Federal, conferido agora pelo botão \"Conferir CNPJ na Receita\""],
    ["nome", "A razão social da conta é a mesma da Receita"],
    ["telefone", "Telefone principal confirmado pela equipe (ligação ou WhatsApp)"]
  ];

  const ICONES = {
    excluir: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/></svg>',
    editar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>'
  };

  const esc = SD.esc;
  const $ = (s) => raiz.querySelector(s);
  const confirmar = (o) => (window.SDConfirmar ? window.SDConfirmar(o) : Promise.resolve(window.confirm(o.titulo)));
  const mostrar = (alvo, tipo, texto) => { if (alvo) U.mostrarMensagem(alvo, tipo, texto); };
  const atualizarAltura = () => { if (window.SDPerfil && window.SDPerfil.atualizarAltura) window.SDPerfil.atualizarAltura(); };

  /* ---------- 2. ESTADO ---------- */
  let modulo = null, dados = null, entradas = [], carregou = false, carregando = false;
  const filtro = { grupo: "todos", sub: "ambos", situacao: "todas", letra: "", busca: "", ordem: "nome" };
  let limite = POR_PAGINA;
  const abertos = new Set();                              // painéis "Gerenciar" abertos (chave da linha)

  /* ---------- 3. APOIO ---------- */
  const semAcento = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const ms = (t) => (t && typeof t.toMillis === "function" ? t.toMillis() : t instanceof Date ? t.getTime() : 0);
  function dataHora(t, comHora = true) {
    const n = ms(t);
    if (!n) return "";
    const d = new Date(n);
    const data = d.toLocaleDateString("pt-BR");
    return comHora ? `${data} às ${d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}` : data;
  }
  function nomeDe(u) {
    if (u.tipo === "cliente-cpf" || u.tipo === "adm") return u.nome || "";
    return u.nomeFantasia || u.razaoSocial || u.responsavelNome || u.nome || "";
  }
  function documentoTexto(chaveOuTipo, documento) {
    const d = String(documento || "");
    if (!d) return "";
    return /^cpf|cliente-cpf/.test(String(chaveOuTipo || "")) ? U.formatarCpf(d) : U.formatarCnpj(d);
  }
  const destaqueDe = (u) => !!(u.interruptores && u.interruptores.destaque === true);
  const idSeguro = (t) => String(t).replace(/[^A-Za-z0-9_-]/g, "-");
  const textoErro = (e) => (e && e.code === "permission-denied"
    ? "Permissão negada pelo banco. Confira se as regras v0.9.7 foram publicadas, se o Master deu a permissão a esta conta e, em ações críticas, confirme a senha de novo."
    : modulo ? modulo.mensagem(e) : String((e && e.message) || e));
  // v0.9.7: permissões desta conta (firebase/registro-adm.js) — a tela só esconde; o banco confere
  const R = () => window.SDRegistroAdm;
  const pode = (p) => !!(R() && R().pode(p));

  function esperarModulo() {
    return new Promise((ok, falha) => {
      if (window.SDUsuariosAdm) return ok(window.SDUsuariosAdm);
      const t = setTimeout(() => falha(new Error("O módulo de usuários não carregou. Recarregue a página.")), 15000);
      document.addEventListener("sd:usuarios-adm-pronto", () => { clearTimeout(t); ok(window.SDUsuariosAdm); }, { once: true });
    });
  }

  /* ---------- 4. TELA FIXA (busca, filtros, lista) ---------- */
  function montarTela() {
    raiz.innerHTML = `
      <div class="us-topo">
        <div class="campo us-campo-busca">
          <label for="us-busca">Buscar por nome, e-mail, CPF/CNPJ, telefone ou cidade</label>
          <input type="search" id="us-busca" placeholder="Digite para buscar" autocomplete="off" maxlength="80">
        </div>
        <div class="campo us-campo-ordem">
          <label for="us-ordem">Ordem</label>
          <select id="us-ordem">${Object.entries(ORDENS).map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join("")}</select>
        </div>
        <button type="button" class="btn btn-pequeno" id="us-atualizar">Atualizar lista</button>
      </div>
      <div class="us-filtros">
        <div class="us-grupo-filtro" role="group" aria-labelledby="us-rot-tipo"><span class="us-rotulo" id="us-rot-tipo">Tipo</span><div class="us-chips" id="us-chips-tipo"></div></div>
        <div class="us-grupo-filtro" id="us-linha-sub" role="group" aria-labelledby="us-rot-sub" hidden><span class="us-rotulo" id="us-rot-sub">Clientes</span><div class="us-chips" id="us-chips-sub"></div></div>
        <div class="us-grupo-filtro" role="group" aria-labelledby="us-rot-sit"><span class="us-rotulo" id="us-rot-sit">Situação</span><div class="us-chips" id="us-chips-sit"></div></div>
        <div class="us-grupo-filtro" role="group" aria-labelledby="us-rot-letra"><span class="us-rotulo" id="us-rot-letra">Letra</span><div class="us-letras" id="us-letras"></div></div>
      </div>
      <div class="us-resumo-linha">
        <p class="us-resumo" id="us-resumo" role="status" aria-live="polite"></p>
        <button type="button" class="us-link" id="us-limpar">Limpar filtros</button>
      </div>
      <div class="mensagem" id="us-msg" role="status" aria-live="polite"></div>
      <ul class="us-lista" id="us-lista" aria-label="Contas"><li class="us-vazio">A lista é carregada quando você abre esta aba.</li></ul>
      <div class="us-mais"><button type="button" class="btn" id="us-mais" hidden>Mostrar mais</button></div>`;
  }

  /* ---------- 5. DADOS → LINHAS (contas + esperando e-mail + CPF/CNPJ sem conta) ---------- */
  function montarEntradas() {
    const lista = [];
    dados.usuarios.forEach((u) => {
      const nome = nomeDe(u) || "(sem nome)";
      lista.push({
        chave: "u:" + u.uid, kind: "conta", tipo: u.tipo, nome, dado: u,
        suspensa: u.suspenso === true, eu: u.uid === dados.eu, criado: ms(u.criadoEm), acesso: ms(u.ultimoAcesso),
        busca: semAcento([nome, u.nome, u.razaoSocial, u.nomeFantasia, u.responsavelNome, u.email, u.bairro, u.cidade, u.uf, u.documento].join(" ")),
        digitos: [u.documento, ...(u.telefones || []).map((t) => t.numero)].join(" ")
      });
    });
    dados.pendentes.forEach((p) => {
      const nome = nomeDe(p) || p.email || "(sem nome)";
      lista.push({
        chave: "p:" + p.uid, kind: "pendente", tipo: p.tipo, nome, dado: p, criado: ms(p.criadoEm), acesso: 0,
        busca: semAcento([nome, p.razaoSocial, p.responsavelNome, p.email, p.cidade, p.documento].join(" ")),
        digitos: [p.documento, ...(p.telefones || []).map((t) => t.numero)].join(" ")
      });
    });
    dados.reservas.forEach((r) => {
      const numero = r.chave.replace(/^(cpf|cnpj)-/, "");
      lista.push({
        chave: "r:" + r.chave, kind: "reserva", tipo: r.tipo, nome: documentoTexto(r.chave, numero) || r.chave, dado: r,
        criado: ms(r.criadoEm), acesso: 0, busca: semAcento(r.chave), digitos: numero
      });
    });
    lista.forEach((e) => {
      const l = semAcento(e.nome).charAt(0).toUpperCase();
      e.letra = /[A-Z]/.test(l) ? l : "#";
    });
    entradas = lista;
  }

  /* ---------- 6. FILTROS E ORDEM ---------- */
  function passaGrupo(e) {
    switch (filtro.grupo) {
      case "prestadores": return e.tipo === "prestador";
      case "adm": return e.tipo === "adm";
      case "clientes":
        if (filtro.sub === "cpf") return e.tipo === "cliente-cpf";
        if (filtro.sub === "cnpj") return e.tipo === "cliente-cnpj";
        return e.tipo === "cliente-cpf" || e.tipo === "cliente-cnpj";
      default: return true;
    }
  }
  function passaSituacao(e, s = filtro.situacao) {
    switch (s) {
      case "ativas": return e.kind === "conta" && !e.suspensa;
      case "suspensas": return e.kind === "conta" && e.suspensa;
      case "pendentes": return e.kind === "pendente";
      case "reservas": return e.kind === "reserva";
      default: return e.kind !== "reserva";               // "Todas" = contas + esperando e-mail
    }
  }
  function passaBusca(e) {
    const b = semAcento(filtro.busca.trim());
    if (!b) return true;
    const dig = b.replace(/\D/g, "");
    return e.busca.includes(b) || (dig.length >= 3 && e.digitos.includes(dig));
  }
  function ordenar(lista) {
    const porNome = (a, b) => a.nome.localeCompare(b.nome, "pt-BR", { sensitivity: "base" });
    const f = {
      nome: porNome,
      novos: (a, b) => b.criado - a.criado || porNome(a, b),
      "acesso-recente": (a, b) => b.acesso - a.acesso || porNome(a, b),
      "acesso-antigo": (a, b) => a.acesso - b.acesso || porNome(a, b)      // sem acesso registrado vem primeiro
    }[filtro.ordem] || porNome;
    return lista.slice().sort(f);
  }

  /* ---------- 7. DESENHAR ---------- */
  function chip(alvo, valor, rotulo, qtd, ativo) {
    return `<button type="button" class="btn btn-pequeno us-chip" data-filtro="${alvo}" data-valor="${valor}" aria-pressed="${ativo}">${esc(rotulo)} <span class="us-qtd">${qtd}</span></button>`;
  }
  function desenharFiltros(baseSemLetra) {
    const comSit = entradas.filter((e) => passaSituacao(e) && passaBusca(e));
    const nGrupo = (g) => comSit.filter((e) => (g === "todos" ? true : g === "clientes" ? /^cliente-/.test(e.tipo) : g === "prestadores" ? e.tipo === "prestador" : e.tipo === "adm")).length;
    $("#us-chips-tipo").innerHTML = Object.entries(GRUPOS).map(([v, t]) => chip("grupo", v, t, nGrupo(v), filtro.grupo === v)).join("");
    const linhaSub = $("#us-linha-sub");
    linhaSub.hidden = filtro.grupo !== "clientes";
    if (!linhaSub.hidden) {
      const nSub = (s) => comSit.filter((e) => (s === "cpf" ? e.tipo === "cliente-cpf" : s === "cnpj" ? e.tipo === "cliente-cnpj" : /^cliente-/.test(e.tipo))).length;
      $("#us-chips-sub").innerHTML = Object.entries(SUB_CLIENTES).map(([v, t]) => chip("sub", v, t, nSub(v), filtro.sub === v)).join("");
    }
    const comGrupo = entradas.filter((e) => passaGrupo(e) && passaBusca(e));
    $("#us-chips-sit").innerHTML = Object.entries(SITUACOES).map(([v, t]) => chip("situacao", v, t, comGrupo.filter((e) => passaSituacao(e, v)).length, filtro.situacao === v)).join("");
    // Letras: só ficam ativas as que têm alguém com os outros filtros
    const tem = new Set(baseSemLetra.map((e) => e.letra));
    $("#us-letras").innerHTML =
      `<button type="button" class="btn btn-pequeno us-letra us-letra-todas" data-filtro="letra" data-valor="" aria-pressed="${!filtro.letra}">Todas</button>` +
      LETRAS.map((l) => {
        const vazio = !tem.has(l) && filtro.letra !== l;
        const nome = l === "#" ? "Números e outros" : `Letra ${l}`;
        return `<button type="button" class="btn btn-pequeno us-letra" data-filtro="letra" data-valor="${l}" aria-pressed="${filtro.letra === l}" aria-label="${nome}"${vazio ? " disabled" : ""}>${l}</button>`;
      }).join("");
  }

  function etiquetas(e) {
    const t = [`<span class="us-tag">${esc(TIPO_NOME[e.tipo] || "Tipo desconhecido")}</span>`];
    if (e.kind === "pendente") t.push('<span class="us-tag us-tag-pendente">Esperando e-mail</span>');
    if (e.kind === "reserva") t.push('<span class="us-tag us-tag-reserva">Sem conta</span>');
    if (e.kind === "conta") {
      const u = e.dado;
      if (e.suspensa) t.push('<span class="us-tag us-tag-suspensa">Suspensa</span>');
      if (u.verificado === true) t.push('<span class="us-tag us-tag-verificado">Verificado</span>');
      if (destaqueDe(u)) t.push('<span class="us-tag us-tag-destaque">Destaque</span>');
      if (e.eu) t.push('<span class="us-tag us-tag-voce">Você</span>');
    }
    return t.join(" ");
  }
  function linhaInfo(e) {
    const d = e.dado;
    if (e.kind === "reserva") return "Reservado para uma conta que não existe mais";
    return [d.email, [d.cidade, d.uf].filter(Boolean).join("/")].filter(Boolean).join(" · ");
  }
  function linhaDatas(e) {
    if (e.kind === "pendente") return `Cadastro iniciado em ${dataHora(e.dado.criadoEm, false) || "—"} · ainda não confirmou o e-mail`;
    if (e.kind === "reserva") return `Reservado em ${dataHora(e.dado.criadoEm, false) || "—"}`;
    const acesso = dataHora(e.dado.ultimoAcesso);
    return `Criada em ${dataHora(e.dado.criadoEm, false) || "—"} · Último acesso: ${acesso || "ainda não registrado"}`;
  }
  function avatar(e) {
    const foto = e.kind === "conta" && typeof e.dado.foto === "string" && e.dado.foto.startsWith("data:image/") ? e.dado.foto : "";
    return foto ? `<img class="us-avatar" src="${esc(foto)}" alt="" width="44" height="44" loading="lazy">`
      : `<span class="us-avatar" aria-hidden="true">${esc(SD.iniciais(e.nome) || "?")}</span>`;
  }

  function htmlItem(e) {
    const aberto = abertos.has(e.chave);
    const id = "us-p-" + idSeguro(e.chave);
    return `<li class="us-item${e.suspensa ? " us-item-suspensa" : ""}" data-chave="${esc(e.chave)}">
      <div class="us-cabeca">
        ${avatar(e)}
        <div class="us-texto">
          <p class="us-nome"><strong>${esc(e.nome)}</strong> ${etiquetas(e)}</p>
          <p class="us-linha">${esc(linhaInfo(e))}</p>
          <p class="us-linha us-datas">${esc(linhaDatas(e))}</p>
        </div>
        <button type="button" class="btn btn-pequeno us-gerenciar" aria-expanded="${aberto}" aria-controls="${id}">Gerenciar<span class="visualmente-oculto"> ${esc(e.nome)}</span></button>
      </div>
      <div class="us-painel" id="${id}"${aberto ? "" : " hidden"}>${aberto ? htmlPainel(e) : ""}</div>
    </li>`;
  }

  /* ---------- 8. PAINEL "GERENCIAR" ---------- */
  function interruptor(acao, idLista, ligado) {
    const item = (window.SD_INTERRUPTORES && window.SD_INTERRUPTORES.LISTA[idLista]) || { nome: acao, oQueFaz: "" };
    return `<button type="button" class="interruptor" role="switch" aria-checked="${ligado}" data-acao="${acao}" title="${esc(item.oQueFaz)}">
      <span class="interruptor-trilho" aria-hidden="true"><span class="interruptor-bola"></span></span>
      <span class="interruptor-texto">${esc(item.nome)}</span><span class="interruptor-estado" aria-hidden="true">${ligado ? "Ligado" : "Desligado"}</span></button>`;
  }
  const botao = (acao, texto, extra = "") => `<button type="button" class="btn btn-pequeno ${extra}" data-acao="${acao}">${esc(texto)}</button>`;
  function lista(linhas) {
    const itens = linhas.filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== "");
    return `<dl class="us-dados">${itens.map(([r, v]) => `<div><dt>${esc(r)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`;
  }
  function telefoneTexto(lista) {
    const t = Array.isArray(lista) ? lista : [];
    const p = t.find((x) => x.principal) || t[0];
    if (!p || !p.numero) return "";
    const outros = t.length - 1;
    return U.formatarTelefone(p.numero) + (outros > 0 ? ` (+${outros} ${outros === 1 ? "secundário" : "secundários"})` : "");
  }
  function enderecoTexto(d) {
    const rua = [d.endereco, d.numero].filter(Boolean).join(", ");
    return [rua, d.complemento, d.bairro, [d.cidade, d.uf].filter(Boolean).join("/"), d.cep ? "CEP " + U.formatarCep(d.cep) : ""].filter(Boolean).join(" · ");
  }
  function consultaTexto(c) {
    if (!c) return "";
    return [c.situacao || c.resultado, c.mei ? "MEI" : "", c.nomeReceita, c.consultadoEm ? "consultado em " + String(c.consultadoEm).slice(0, 10).split("-").reverse().join("/") : ""].filter(Boolean).join(" · ");
  }
  function aceiteTexto(a) {
    if (!a || !a.versao) return "Ainda não aceitou a versão em vigor";
    return `Versão de ${String(a.versao).split("-").reverse().join("/")}${a.em ? " · aceito em " + dataHora(a.em) : ""}`;
  }
  const urlCartao = (uid) => `${SD.urlPagina("perfilPrestador")}?visao=cliente&id=${encodeURIComponent(uid)}`;

  function htmlPainel(e) {
    // data-msg-item (e não uma classe): SDUtil.mostrarMensagem troca as classes da caixa
    const msg = '<div class="mensagem us-msg-item" data-msg-item role="status" aria-live="polite"></div>';
    if (e.kind === "pendente") return painelPendente(e) + msg;
    if (e.kind === "reserva") return painelReserva(e) + msg;
    const u = e.dado;
    const podeMudar = !e.eu && u.tipo !== "adm" && pode("contas");
    const podeExcluir = !e.eu && u.tipo !== "adm" && pode("excluir");
    let topo;
    if (podeMudar) {
      const prest = u.tipo === "prestador";
      topo = `<div class="us-bloco"><h4>Botões</h4><div class="us-botoes">
          ${interruptor("ativa", "conta-ativa", !e.suspensa)}
          ${prest ? interruptor("verificado", "verificado", u.verificado === true) + interruptor("destaque", "destaque", destaqueDe(u)) : ""}
        </div>
        ${e.suspensa ? `<p class="mensagem atencao us-aviso-suspensa">Suspensa${u.suspensoEm ? " em " + esc(dataHora(u.suspensoEm)) : ""}. Motivo: ${esc(u.suspensoMotivo || "não informado")}.</p>` : ""}
        ${prest ? '<p class="nota">Verificado e Destaque aparecem na busca e no perfil público. O comando "Mostrar destaques" (aba Administração) liga ou desliga todos os destaques.</p>' : ""}
      </div>`;
    } else {
      topo = `<p class="nota us-nota-topo">${e.eu ? "Esta é a sua conta: use a aba Perfil."
        : u.tipo === "adm" ? "Conta de administrador: só leitura aqui. Permissões, sessões e suspensão de adms: aba Segurança → Equipe (só o Master)."
        : "Só leitura: falta a permissão \"Contas\" (o Master libera na aba Segurança → Equipe)."}</p>`;
    }
    const dadosConta = lista([
      ["Tipo de conta", TIPO_NOME[u.tipo]],
      ["Nome", u.nome], ["Razão social", u.razaoSocial], ["Nome fantasia", u.nomeFantasia],
      ["Responsável", [u.responsavelNome, u.responsavelCargo].filter(Boolean).join(" — ")],
      ["Tipo de local", u.tipoEstabelecimento], ["Área de atuação", u.areaAtuacao],
      ["E-mail", u.email],
      [String(u.documentoChave || "").startsWith("cpf") ? "CPF" : "CNPJ", documentoTexto(u.documentoChave, u.documento)],
      ["WhatsApp/Telefone", telefoneTexto(u.telefones)],
      ["Endereço", enderecoTexto(u)],
      ["Consulta do CNPJ", consultaTexto(u.cnpjConsulta)],
      ["Sobre", u.sobre],
      ["Aceite dos Termos", aceiteTexto(u.aceite)],
      ["Criada em", dataHora(u.criadoEm)], ["Atualizada em", dataHora(u.atualizadoEm)],
      ["Último acesso", dataHora(u.ultimoAcesso) || "Ainda não registrado (conta sem entrar desde a v0.9.4)"],
      ["Código da conta (uid)", u.uid]
    ]);
    const acoes = [
      podeMudar ? botao("editar", "Editar dados") : "",
      podeMudar && u.email ? botao("senha", "Enviar link de nova senha") : "",
      podeMudar ? botao("sessoes", "Encerrar sessões") : "",
      podeMudar && ["prestador", "cliente-cnpj"].includes(u.tipo) && u.documento ? botao("cnpj", "Conferir CNPJ na Receita") : "",
      u.email ? `<a class="btn btn-pequeno" href="mailto:${esc(u.email)}">Escrever e-mail</a>` : "",
      u.tipo === "prestador" ? `<a class="btn btn-pequeno" href="${esc(urlCartao(u.uid))}" target="_blank" rel="noopener">Ver cartão público<span class="visualmente-oculto"> (abre em outra aba)</span></a>` : "",
      podeExcluir ? botao("excluir", "Excluir conta", "btn-perigo") : ""
    ].join("");
    // v0.9.7: proteção contra exclusão indevida — só conta suspensa
    const notaExcluir = podeExcluir && !e.suspensa ? '<p class="nota">Para excluir, suspenda a conta antes (proteção contra exclusão por engano).</p>' : "";
    return `${topo}
      <div class="us-bloco"><h4>Dados</h4>${dadosConta}</div>
      <div class="us-bloco"><h4>Ações</h4><div class="us-acoes">${acoes}</div>${notaExcluir}<div class="us-cnpj" data-cnpj-resultado hidden></div></div>${msg}`;
  }
  function painelPendente(e) {
    const p = e.dado;
    return `<div class="us-bloco"><h4>Dados</h4>${lista([
        ["Tipo de conta", TIPO_NOME[p.tipo]], ["Nome", p.nome], ["Razão social", p.razaoSocial], ["Responsável", p.responsavelNome],
        ["E-mail", p.email], [p.tipo === "cliente-cpf" ? "CPF" : "CNPJ", documentoTexto(p.tipo, p.documento)],
        ["WhatsApp/Telefone", telefoneTexto(p.telefones)], ["Cidade", [p.cidade, p.uf].filter(Boolean).join("/")],
        ["Cadastro iniciado em", dataHora(p.criadoEm)], ["Código do login (uid)", p.uid]
      ])}</div>
      <p class="nota">Ainda não confirmou o e-mail: o perfil e a reserva do CPF/CNPJ ainda não existem. Apagar libera o e-mail; na próxima tentativa de entrar, o login antigo também é apagado e a pessoa pode se cadastrar de novo.</p>
      <div class="us-bloco"><h4>Ações</h4><div class="us-acoes">
        ${pode("contas") ? botao("apagar-pendente", "Apagar cadastro pendente", "btn-perigo") : ""}
        ${p.email ? `<a class="btn btn-pequeno" href="mailto:${esc(p.email)}">Escrever e-mail</a>` : ""}
      </div></div>`;
  }
  function painelReserva(e) {
    const r = e.dado;
    return `<div class="us-bloco"><h4>Dados</h4>${lista([
        [r.chave.startsWith("cpf") ? "CPF" : "CNPJ", e.nome], ["Reservado para o tipo", TIPO_NOME[r.tipo]],
        ["Reservado em", dataHora(r.criadoEm)], ["Conta que não existe mais (uid)", r.uid]
      ])}</div>
      <p class="nota">Ninguém usa este CPF/CNPJ: a conta foi apagada pelo console ou o cadastro parou no meio. Liberar deixa a pessoa se cadastrar de novo com ele. CPF/CNPJ usado por OUTRA pessoa numa conta que existe: suspenda essa conta e, confirmado o uso indevido, exclua (a reserva sai junto).</p>
      <div class="us-bloco"><h4>Ações</h4><div class="us-acoes">${pode("contas") ? botao("liberar", "Liberar CPF/CNPJ", "btn-perigo") : '<p class="nota">Falta a permissão "Contas".</p>'}</div></div>`;
  }

  /* ---------- 9. LISTA ---------- */
  function renderizar(foco) {
    if (!dados) return;
    const base = entradas.filter((e) => passaGrupo(e) && passaSituacao(e) && passaBusca(e));
    const filtrados = ordenar(filtro.letra ? base.filter((e) => e.letra === filtro.letra) : base);
    desenharFiltros(base);
    const visiveis = filtrados.slice(0, limite);
    const ul = $("#us-lista");
    ul.removeAttribute("aria-busy");
    ul.innerHTML = visiveis.length ? visiveis.map(htmlItem).join("")
      : '<li class="us-vazio">Ninguém encontrado com esses filtros.</li>';
    const total = entradas.filter((e) => e.kind !== "reserva").length;
    $("#us-resumo").textContent = `${filtrados.length} ${filtrados.length === 1 ? "resultado" : "resultados"}` +
      (visiveis.length < filtrados.length ? ` (mostrando ${visiveis.length})` : "") + ` · ${total} no total (contas + esperando e-mail)`;
    const mais = $("#us-mais");
    mais.hidden = visiveis.length >= filtrados.length;
    mais.textContent = `Mostrar mais ${Math.min(POR_PAGINA, filtrados.length - visiveis.length)}`;
    $("#us-limpar").hidden = !filtroAtivo();
    if (foco) {
      const li = [...ul.querySelectorAll(".us-item")].find((x) => x.dataset.chave === foco.chave);
      const alvo = li && (foco.acao ? li.querySelector(`[data-acao="${foco.acao}"]`) : li.querySelector(".us-gerenciar"));
      if (alvo) alvo.focus();
    }
    atualizarAltura();
  }
  const filtroAtivo = () => filtro.grupo !== "todos" || filtro.situacao !== "todas" || !!filtro.letra || !!filtro.busca.trim();

  async function carregar() {
    if (carregando) return;
    carregando = true;
    const ul = $("#us-lista"), botaoAtualizar = $("#us-atualizar");
    ul.setAttribute("aria-busy", "true");
    if (!dados) ul.innerHTML = '<li class="us-vazio">Carregando contas…</li>';
    botaoAtualizar.disabled = true;
    try {
      if (!modulo) modulo = await esperarModulo();
      if (R()) await R().papel();
      dados = await modulo.listar();
      carregou = true;
      montarEntradas();
      renderizar();
      U.limparMensagem($("#us-msg"));
    } catch (e) {
      ul.removeAttribute("aria-busy");
      if (!dados) ul.innerHTML = "";
      mostrar($("#us-msg"), "erro", textoErro(e));
      atualizarAltura();
    } finally {
      carregando = false;
      botaoAtualizar.disabled = false;
    }
  }

  /* ---------- 10. POP-UP COM FORMULÁRIO (suspender e editar) ----------
     aoConfirmar(valores) salva; se der erro, o pop-up continua aberto com a mensagem. */
  function dialogo({ id, titulo, texto, corpo, sim, icone = "editar", aoConfirmar }) {
    let d = document.getElementById(id);
    if (!d) {
      d = document.createElement("dialog");
      d.className = "modal modal-largo us-dialogo";
      d.id = id;
      d.setAttribute("aria-labelledby", id + "-titulo");
      document.body.append(d);
      U.ligarPopup(d);
    }
    d.innerHTML = `<div class="modal-icone${icone === "editar" ? " modal-icone-editar" : ""}" aria-hidden="true">${ICONES[icone]}</div>
      <h2 id="${id}-titulo">${esc(titulo)}</h2>${texto ? `<p>${esc(texto)}</p>` : ""}
      <form class="us-form" novalidate>${corpo}
        <div class="mensagem" role="alert"></div>
        <div class="modal-acoes"><button type="button" class="btn" data-resposta="nao">Cancelar</button><button type="submit" class="btn">${esc(sim)}</button></div>
      </form>`;
    return new Promise((ok) => {
      const form = d.querySelector("form"), msg = form.querySelector(".mensagem"), enviar = form.querySelector('[type="submit"]');
      let feito = false;
      d.querySelector('[data-resposta="nao"]').addEventListener("click", () => d.close());
      form.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const valores = Object.fromEntries(new FormData(form).entries());
        const parar = U.carregando(enviar, "Salvando…");
        try { await aoConfirmar(valores); feito = true; d.close(); }
        catch (e) { parar(); U.mostrarMensagem(msg, "erro", textoErro(e)); }
      });
      d.addEventListener("close", () => ok(feito), { once: true });
      if (d.abrir) d.abrir(); else d.showModal();
      const primeiro = form.querySelector("input, textarea");
      (primeiro || d.querySelector('[data-resposta="nao"]')).focus();
    });
  }

  /* ---------- 11. AÇÕES ---------- */
  function avisar(chave, tipo, texto) {
    const li = [...raiz.querySelectorAll(".us-item")].find((x) => x.dataset.chave === chave);
    const alvo = (li && li.querySelector("[data-msg-item]")) || $("#us-msg");
    mostrar(alvo, tipo, texto);
    atualizarAltura();
  }
  // Depois de salvar: monta as linhas de novo, mantém o painel aberto e o foco no mesmo botão
  function depois(e, tipo, texto, acao) {
    montarEntradas();
    renderizar({ chave: e.chave, acao });
    avisar(e.chave, tipo, texto);
  }
  function pintar(b, ligado) {
    b.setAttribute("aria-checked", String(ligado));
    b.querySelector(".interruptor-estado").textContent = ligado ? "Ligado" : "Desligado";
  }

  async function trocarAtiva(b, e) {
    const u = e.dado;
    if (!e.suspensa) {
      const ok = await dialogo({
        id: "us-dlg-suspender", icone: "excluir", titulo: `Suspender a conta de ${e.nome}?`, texto: TEXTO_SUSPENDER, sim: "Sim, suspender",
        corpo: `<div class="campo"><label for="us-motivo">Motivo (só a administração vê)</label>
          <textarea id="us-motivo" name="motivo" rows="3" maxlength="${modulo.LIMITES.motivo}" aria-describedby="us-motivo-dica"></textarea>
          <span class="nota" id="us-motivo-dica">Opcional, até ${modulo.LIMITES.motivo} caracteres. Ex.: denúncia de perfil falso em análise.</span></div>`,
        aoConfirmar: async (v) => {
          const motivo = String(v.motivo || "").trim().slice(0, modulo.LIMITES.motivo);
          await modulo.suspender(u.uid, motivo);
          Object.assign(u, { suspenso: true, suspensoEm: new Date(), suspensoMotivo: motivo });
        }
      });
      if (ok) depois(e, "sucesso", "Conta suspensa. Ao entrar, a pessoa só vê o aviso para falar com o Suporte.", "ativa");
      return;
    }
    const ok = await confirmar({
      titulo: `Reativar a conta de ${e.nome}?`, tipo: "editar", sim: "Sim, reativar",
      texto: "A pessoa volta a usar o site normalmente" + (u.tipo === "prestador" ? " e volta a aparecer na busca." : ".")
    });
    if (!ok) return;
    b.disabled = true;
    try {
      await modulo.reativar(u.uid);
      u.suspenso = false; delete u.suspensoEm; delete u.suspensoMotivo;
      depois(e, "sucesso", "Conta reativada.", "ativa");
    } catch (err) { b.disabled = false; avisar(e.chave, "erro", "Não foi possível reativar: " + textoErro(err)); }
  }

  // v0.9.7: ligar o Verificado pede os critérios públicos (todos marcados) · fica no registro
  async function criteriosVerificado(e) {
    let detalhe = "";
    const corpo = `<fieldset class="us-criterios"><legend>Confirme os critérios do selo (os mesmos dos Termos de Uso)</legend>
        ${CRITERIOS_VERIFICADO.map(([id, t]) => `<div class="campo campo-check"><input type="checkbox" id="us-crit-${id}" name="${id}" value="sim"><label for="us-crit-${id}">${esc(t)}</label></div>`).join("")}
      </fieldset>
      <p class="nota">Ainda não conferiu o CNPJ? Cancele, clique em "Conferir CNPJ na Receita" e volte.</p>`;
    const ok = await dialogo({
      id: "us-dlg-verificado", titulo: `Dar o selo Verificado a ${e.nome}?`, sim: "Sim, dar o selo",
      texto: "O selo aparece na busca e no perfil público. Só marque o que você conferiu de verdade.",
      corpo,
      aoConfirmar: async (v) => {
        const faltam = CRITERIOS_VERIFICADO.filter(([id]) => v[id] !== "sim");
        if (faltam.length) throw new Error("Marque todos os critérios. Falta: " + faltam.map(([, t]) => t).join("; ") + ".");
        detalhe = "Critérios conferidos: " + CRITERIOS_VERIFICADO.map(([, t]) => t).join(" · ");
      }
    });
    return ok ? detalhe : null;
  }

  async function trocarMarca(b, e, campo) {
    const u = e.dado, ligar = b.getAttribute("aria-checked") !== "true";
    const nome = campo === "verificado" ? "Verificado" : "Destaque";
    let detalhe = "";
    if (campo === "verificado" && ligar) {
      detalhe = await criteriosVerificado(e);
      if (detalhe === null) { b.focus(); return; }
    }
    pintar(b, ligar);
    b.disabled = true;
    avisar(e.chave, "info", "Salvando…");
    try {
      await modulo.marcar(u.uid, campo, ligar, detalhe);
      if (campo === "verificado") u.verificado = ligar;
      else u.interruptores = { ...(u.interruptores || {}), destaque: ligar };
      depois(e, "sucesso", `Salvo: "${nome}" ${ligar ? "ligado" : "desligado"}.`, campo);
    } catch (err) {
      pintar(b, !ligar);
      b.disabled = false;
      avisar(e.chave, "erro", "Não foi possível salvar (o botão voltou como estava): " + textoErro(err));
    }
  }

  async function editarConta(e) {
    const u = e.dado;
    const campos = modulo.CAMPOS_EDITAVEIS[u.tipo] || [];
    const principal = ((u.telefones || []).find((t) => t.principal) || {}).numero || "";
    const corpo = `<div class="form-grade us-form-grade">
        ${campos.map((c) => {
          const max = modulo.LIMITES[c];
          const valor = esc(u[c] || "");
          return c === "sobre"
            ? `<div class="campo largura-total"><label for="us-ed-${c}">${esc(ROTULOS[c])}</label><textarea id="us-ed-${c}" name="${c}" rows="4" maxlength="${max}">${valor}</textarea></div>`
            : `<div class="campo"><label for="us-ed-${c}">${esc(ROTULOS[c])}</label><input type="text" id="us-ed-${c}" name="${c}" maxlength="${max}" value="${valor}"></div>`;
        }).join("")}
        <div class="campo"><label for="us-ed-telefone">WhatsApp/Telefone principal</label>
          <input type="tel" id="us-ed-telefone" name="telefone" inputmode="numeric" maxlength="15" value="${esc(U.formatarTelefone(principal))}"></div>
      </div>
      ${u.tipo === "prestador" ? '<p class="nota">O cartão da busca muda quando o prestador abrir o próprio perfil.</p>' : ""}`;
    const ok = await dialogo({
      id: "us-dlg-editar", titulo: `Editar dados de ${e.nome}`, texto: "Corrija só o necessário. E-mail, CPF/CNPJ e senha só a própria pessoa muda.",
      corpo, sim: "Salvar alteração",
      aoConfirmar: async (v) => {
        const r = await modulo.editar(u.uid, v);
        Object.assign(u, r.campos);
        e.semMudanca = !r.mudou;
      }
    });
    if (ok) depois(e, e.semMudanca ? "info" : "sucesso", e.semMudanca ? "Nada mudou." : "Dados salvos.", "editar");
  }

  async function linkSenha(b, e) {
    const email = e.dado.email;
    const ok = await confirmar({
      titulo: "Enviar link de nova senha?", tipo: "editar", sim: "Sim, enviar",
      texto: `O link vai para ${email}. A própria pessoa cria a senha nova (o adm nunca vê). O link vale 1 hora.`
    });
    if (!ok) return;
    const parar = U.carregando(b, "Enviando…");
    try {
      await modulo.enviarLinkSenha(email, { uid: e.dado.uid, nome: e.nome });
      parar();
      avisar(e.chave, "sucesso", `Link enviado para ${email}. Se não chegar, peça para olhar o spam.`);
    } catch (err) { parar(); avisar(e.chave, "erro", "Não foi possível enviar: " + textoErro(err)); }
  }

  async function excluir(b, e) {
    if (!e.suspensa) { avisar(e.chave, "atencao", modulo.mensagem({ code: "NAO_SUSPENSA" })); return; }
    let pedido = null;
    const ok = await dialogo({
      id: "us-dlg-excluir", icone: "excluir", titulo: `Excluir a conta de ${e.nome}?`, texto: TEXTO_EXCLUIR, sim: "Excluir conta",
      corpo: `<div class="campo"><label for="us-ex-motivo">Motivo (obrigatório, fica no registro de ações)</label>
          <textarea id="us-ex-motivo" name="motivo" rows="3" maxlength="300" required></textarea></div>
        <div class="campo"><label for="us-ex-palavra">Digite ${esc(modulo.PALAVRA_EXCLUIR)} para confirmar</label>
          <input type="text" id="us-ex-palavra" name="palavra" autocomplete="off" autocapitalize="characters" spellcheck="false" required></div>
        <p class="nota">Depois disso o site pede a sua senha (proteção do painel).</p>`,
      aoConfirmar: async (v) => {
        if (String(v.motivo || "").trim().length < 5) throw new Error(modulo.mensagem({ code: "MOTIVO" }));
        if (String(v.palavra || "").trim() !== modulo.PALAVRA_EXCLUIR) throw new Error(modulo.mensagem({ code: "PALAVRA" }));
        pedido = { motivo: String(v.motivo).trim(), palavra: String(v.palavra).trim() };
      }
    });
    if (!ok || !pedido) return;
    const parar = U.carregando(b, "Excluindo…");
    try {
      const r = await modulo.excluirConta(e.dado.uid, pedido);
      dados.usuarios = dados.usuarios.filter((x) => x.uid !== e.dado.uid);
      abertos.delete(e.chave);
      montarEntradas();
      renderizar();
      mostrar($("#us-msg"), "sucesso", `Conta de ${e.nome} excluída (${r.contatos} contatos, ${r.fotos} fotos e ${r.avaliacoes} avaliações apagados).`);
      $("#us-msg").scrollIntoView({ block: "nearest" });
    } catch (err) { parar(); avisar(e.chave, "erro", "Não foi possível excluir tudo: " + textoErro(err) + " Tente de novo: o que já saiu não volta."); }
  }

  // v0.9.7: encerra o login da pessoa em todos os aparelhos
  async function encerrarSessoes(b, e) {
    const ok = await confirmar({ titulo: `Encerrar as sessões de ${e.nome}?`, texto: TEXTO_SESSOES, sim: "Sim, encerrar", tipo: "editar" });
    if (!ok) return;
    const parar = U.carregando(b, "Encerrando…");
    try {
      await modulo.encerrarSessoes(e.dado.uid);
      parar();
      avisar(e.chave, "sucesso", "Sessões encerradas. Na próxima ação, a pessoa vai precisar entrar de novo com a senha.");
    } catch (err) { parar(); avisar(e.chave, "erro", "Não foi possível encerrar: " + textoErro(err)); }
  }
  // v0.9.7: conferir o CNPJ AGORA na Receita (base do selo Verificado) · o resultado fica no registro
  async function conferirCnpj(b, e) {
    const li = [...raiz.querySelectorAll(".us-item")].find((x) => x.dataset.chave === e.chave);
    const caixa = li && li.querySelector("[data-cnpj-resultado]");
    const parar = U.carregando(b, "Consultando…");
    try {
      const r = await modulo.conferirCnpj(e.dado.uid);
      parar();
      const TEXTO = { ok: "CNPJ ATIVO e o nome confere", divergente: "CNPJ ativo, mas o nome NÃO confere", inativo: "CNPJ NÃO está ativo",
        "nao-encontrado": "CNPJ não encontrado na Receita", "sem-resposta": "As consultas públicas não responderam agora. Tente em 1 minuto." };
      const tipo = r.resultado === "ok" ? "sucesso" : r.resultado === "sem-resposta" ? "atencao" : "erro";
      if (caixa) {
        caixa.hidden = false;
        caixa.innerHTML = `<p class="mensagem ${tipo}"><strong>${esc(TEXTO[r.resultado] || r.resultado)}</strong></p>
          <dl class="us-dados">${[["Situação na Receita", r.situacao], ["Nome na Receita", r.nomeReceita], ["Razão social na conta", r.razaoSocialConta],
            ["MEI", r.mei ? "Sim" : "Não"], ["Fonte", r.fonte], ["Consultado em", new Date().toLocaleString("pt-BR")]]
            .filter(([, v]) => v).map(([t, v]) => `<div><dt>${esc(t)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`;
      }
      atualizarAltura();
    } catch (err) { parar(); avisar(e.chave, "erro", "Não foi possível consultar: " + textoErro(err)); }
  }

  async function apagarPendente(b, e) {
    const ok = await confirmar({
      titulo: "Apagar este cadastro pendente?", sim: "Sim, apagar", tipo: "excluir",
      texto: `O cadastro de ${e.dado.email || e.nome} nunca confirmou o e-mail. Apagar libera o e-mail para um cadastro novo.`
    });
    if (!ok) return;
    const parar = U.carregando(b, "Apagando…");
    try {
      await modulo.apagarPendente(e.dado.uid, e.dado.criadoEm, e.dado.email || "");
      dados.pendentes = dados.pendentes.filter((x) => x.uid !== e.dado.uid);
      abertos.delete(e.chave);
      montarEntradas();
      renderizar();
      mostrar($("#us-msg"), "sucesso", "Cadastro pendente apagado.");
    } catch (err) { parar(); avisar(e.chave, "erro", "Não foi possível apagar: " + textoErro(err)); }
  }

  async function liberar(b, e) {
    const ok = await confirmar({
      titulo: `Liberar o ${e.dado.chave.startsWith("cpf") ? "CPF" : "CNPJ"} ${e.nome}?`, sim: "Sim, liberar", tipo: "excluir",
      texto: "A reserva sai e o documento pode ser usado num cadastro novo. Confira antes se a conta antiga não existe mais."
    });
    if (!ok) return;
    const parar = U.carregando(b, "Liberando…");
    try {
      await modulo.liberarReserva(e.dado.chave);
      dados.reservas = dados.reservas.filter((x) => x.chave !== e.dado.chave);
      abertos.delete(e.chave);
      montarEntradas();
      renderizar();
      mostrar($("#us-msg"), "sucesso", `${e.nome} liberado para um cadastro novo.`);
    } catch (err) { parar(); avisar(e.chave, "erro", "Não foi possível liberar: " + textoErro(err)); }
  }

  /* ---------- 12. EVENTOS ---------- */
  function ligar() {
    let espera;
    $("#us-busca").addEventListener("input", (ev) => {
      clearTimeout(espera);
      espera = setTimeout(() => { filtro.busca = ev.target.value; limite = POR_PAGINA; renderizar(); }, 200);
    });
    $("#us-ordem").addEventListener("change", (ev) => { filtro.ordem = ev.target.value; renderizar(); });
    $("#us-atualizar").addEventListener("click", carregar);
    $("#us-mais").addEventListener("click", () => {
      const antes = limite;
      limite += POR_PAGINA;
      renderizar();
      const proximo = raiz.querySelectorAll(".us-item")[antes];
      if (proximo) proximo.querySelector(".us-gerenciar").focus();
    });
    $("#us-limpar").addEventListener("click", () => {
      Object.assign(filtro, { grupo: "todos", sub: "ambos", situacao: "todas", letra: "", busca: "" });
      $("#us-busca").value = "";
      limite = POR_PAGINA;
      renderizar();
      $("#us-busca").focus();
    });

    raiz.addEventListener("click", (ev) => {
      // Filtros (tipo, clientes, situação, letra)
      const f = ev.target.closest("[data-filtro]");
      if (f && raiz.contains(f) && !f.disabled) {
        const alvo = f.dataset.filtro, valor = f.dataset.valor;
        if (alvo === "grupo") { filtro.grupo = valor; if (valor !== "clientes") filtro.sub = "ambos"; }
        else if (alvo === "letra") filtro.letra = filtro.letra === valor ? "" : valor;
        else filtro[alvo] = valor;
        limite = POR_PAGINA;
        renderizar();
        const igual = raiz.querySelector(`[data-filtro="${alvo}"][data-valor="${CSS.escape(valor)}"]`);
        if (igual) igual.focus();
        return;
      }
      const li = ev.target.closest(".us-item");
      if (!li) return;
      const e = entradas.find((x) => x.chave === li.dataset.chave);
      if (!e) return;
      // Abrir/fechar "Gerenciar"
      const g = ev.target.closest(".us-gerenciar");
      if (g) {
        const painel = li.querySelector(".us-painel");
        const abrir = g.getAttribute("aria-expanded") !== "true";
        g.setAttribute("aria-expanded", String(abrir));
        if (abrir) { abertos.add(e.chave); painel.innerHTML = htmlPainel(e); painel.hidden = false; }
        else { abertos.delete(e.chave); painel.hidden = true; painel.innerHTML = ""; }
        atualizarAltura();
        return;
      }
      const b = ev.target.closest("button[data-acao]");
      if (!b || b.disabled) return;
      const acao = b.dataset.acao;
      if (acao === "ativa") trocarAtiva(b, e);
      else if (acao === "verificado" || acao === "destaque") trocarMarca(b, e, acao);
      else if (acao === "editar") editarConta(e);
      else if (acao === "senha") linkSenha(b, e);
      else if (acao === "sessoes") encerrarSessoes(b, e);
      else if (acao === "cnpj") conferirCnpj(b, e);
      else if (acao === "excluir") excluir(b, e);
      else if (acao === "apagar-pendente") apagarPendente(b, e);
      else if (acao === "liberar") liberar(b, e);
    });
    // Máscara do telefone no pop-up de edição
    document.addEventListener("input", (ev) => {
      if (ev.target && ev.target.id === "us-ed-telefone") ev.target.value = U.formatarTelefone(ev.target.value);
    });
  }

  /* ---------- 13. INÍCIO: lê a lista só quando a aba é aberta ----------
     Espera o deslize da aba terminar: a lista mudando a altura no meio do deslize
     deixava o painel torto no celular. Depois confere se o painel ficou alinhado. */
  function depoisDoDeslize() {
    return new Promise((ok) => {
      const t = document.getElementById("perfil-trilho");
      if (!t) return ok();
      let feito = false;
      const fim = () => { if (feito) return; feito = true; t.removeEventListener("scrollend", fim); ok(); };
      t.addEventListener("scrollend", fim);
      setTimeout(fim, 600);                              // navegador sem "scrollend" (ex.: Safari antigo)
    });
  }
  function realinhar() {
    const t = document.getElementById("perfil-trilho"), painel = document.getElementById("painel-usuarios");
    const aba = document.getElementById("aba-usuarios");
    if (!t || !painel || !aba || aba.getAttribute("aria-selected") !== "true") return;
    const alvo = [...t.children].indexOf(painel) * t.clientWidth;
    if (Math.abs(t.scrollLeft - alvo) > 2) t.scrollTo({ left: alvo, behavior: "auto" });
  }
  function iniciar() {
    if (!SD.logado() || SD.tipoUsuario() !== "adm") return;
    montarTela();
    ligar();
    const aba = document.getElementById("aba-usuarios");
    const abrir = async () => {
      if (carregou || carregando || !aba || aba.getAttribute("aria-selected") !== "true") return;
      await depoisDoDeslize();
      await carregar();
      realinhar();
    };
    if (aba) new MutationObserver(abrir).observe(aba, { attributes: true, attributeFilter: ["aria-selected"] });
    abrir();
    atualizarAltura();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();

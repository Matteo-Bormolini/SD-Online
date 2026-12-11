/* =====================================================================
   S.D — AVALIAÇÕES (avaliacoes/avaliacoes.js) · v0.9.1
   Página em blocos, separada por ÁREA DO SERVIÇO (os mesmos tipos da busca):
     Área → Prestador → Avaliação  (blocos dentro de blocos)
   Cada tipo de conta vê uma página diferente:
     - Cliente CPF/CNPJ: "Para avaliar" (serviços confirmados sem avaliação) + todas as
       avaliações por área. As dele aparecem marcadas ("Sua avaliação") e podem ser
       editadas ou excluídas.
     - Prestador: Resumo (média e quantas de cada nota) + as avaliações QUE ELE RECEBEU,
       por área, com "Responder". Não vê as dos concorrentes.
     - Adm: todas as avaliações + "Excluir" (moderação).
   Filtros (na tela, sem novas leituras): área, prestador, nota, ordem, só com comentário,
   só as minhas (cliente) e só sem resposta (prestador). Ficam no endereço da página.
   Dados: firebase/avaliacoes.js (window.SDAvaliacoesDados) e, para o cliente,
   os serviços confirmados de firebase/pedidos.js (window.SDPedidosDados).
   ===================================================================== */
(function () {
  "use strict";
  if (!window.SD || !window.SDUtil) { console.error("[S.D] avaliacoes.js: carregue configuracoes/config.js e componentes/utilidades antes."); return; }
  const SD = window.SD, U = window.SDUtil, C = SD.config, esc = SD.esc;
  const $ = (s, r = document) => r.querySelector(s);

  /* ---------- 1. CONFIGURAÇÃO ← MUDE AQUI ---------- */
  const CONFIG = {
    porPrestador: 3,              // avaliações à mostra em cada prestador (o resto em "Ver mais")
    areasAbertas: 1,              // quantas áreas começam abertas (com filtro de área: a escolhida)
    textosNota: { 1: "Péssimo", 2: "Ruim", 3: "Regular", 4: "Bom", 5: "Ótimo" },
    subtitulo: {
      cliente: "Avaliações de quem já realizou um serviço com o prestador. Só avalia quem teve o serviço confirmado.",
      prestador: "O que os clientes disseram sobre o seu serviço. Você não vê quem avaliou, a não ser que o cliente mostre o nome.",
      adm: "Todas as avaliações. Exclua só em caso de ofensa, dado pessoal ou propaganda."
    }
  };
  const ESTRELA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';
  const SETA = '<svg class="av-seta" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';

  /* ---------- 2. ESPERA OS MÓDULOS (carregados pelo firebase.js) ---------- */
  function esperar(nome, evento, ms = 12000) {
    if (window[nome]) return Promise.resolve(window[nome]);
    return new Promise((ok) => {
      const t = setTimeout(() => ok(window[nome] || null), ms);
      document.addEventListener(evento, () => { clearTimeout(t); ok(window[nome] || null); }, { once: true });
    });
  }

  /* ---------- 3. ESTADO ---------- */
  const estado = {
    papel: "",               // cliente | prestador | adm
    lista: [],               // avaliações carregadas (as do cliente com .minha = true)
    pendentes: [],           // cliente: serviços "prestado" ainda sem avaliação
    nomes: {},               // idDoOrçamento → nome do cliente (para "Mostrar meu nome")
    prestador: null,         // filtro vindo do perfil: { uid, nome }
    abertas: null,           // áreas abertas (Set) — null = ainda não definido
    expandidos: new Set(),   // prestadores com "Ver mais" aberto
    avaliar: ""              // ?avaliar=idDoOrçamento → abre o formulário desse serviço
  };
  let D = null;              // window.SDAvaliacoesDados

  /* ---------- 4. TEXTOS E APOIO ---------- */
  const nomeArea = (id) => { const c = C.categorias.find((x) => x.id === id); return c ? c.nome : "Outros serviços"; };
  const iconeArea = (id) => { const c = C.categorias.find((x) => x.id === id); return c ? SD.iconeCategoria(c.icone) : ""; };
  const ordemArea = (id) => { const i = C.categorias.findIndex((x) => x.id === id); return i < 0 ? 99 : i; };
  const semAcento = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  const media = (n) => Number(n).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  function mesTexto(m) {
    const [a, mes] = String(m || "").split("-").map(Number);
    if (!a || !mes) return "";
    return new Date(Date.UTC(a, mes - 1, 15)).toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });
  }
  // "Elétrica" ou "Elétrica · Troca de quadro" (sem repetir quando o serviço tem o nome da área)
  const servicoDiferente = (a) => a.servico && semAcento(a.servico) !== semAcento(nomeArea(a.categoria));
  const textoServico = (a) => nomeArea(a.categoria) + (servicoDiferente(a) ? ` · ${a.servico}` : "");
  const estrelasHtml = (n, classe = "") =>
    `<span class="estrelas ${classe}" role="img" aria-label="${media(n)} de 5 estrelas">${U.estrelasSVG(n)}</span>`;
  function mensagem(tipo, texto) {
    const m = $("#msg-geral");
    if (!texto) { U.limparMensagem(m); return; }
    U.mostrarMensagem(m, tipo, texto);
  }
  function erroTexto(e) {
    const codigo = e && e.code;
    if (codigo === "JA_AVALIADO") return "Este serviço já foi avaliado.";
    if (codigo === "NAO_PRESTADO") return "Só dá para avaliar um serviço que você confirmou como realizado.";
    if (codigo === "permission-denied") return "O banco recusou. Recarregue a página e tente de novo; se continuar, fale com o Suporte.";
    return D ? D.mensagemErro(e) : "Não foi possível concluir agora.";
  }
  function estadoTela(texto) {
    const e = $("#av-estado");
    e.textContent = texto;
    e.hidden = !texto;
    $("#av-blocos").hidden = !!texto;
  }

  /* ---------- 5. FILTROS (na tela, sem novas leituras do banco) ---------- */
  const f = {
    form: () => $("#av-filtros"), area: () => $("#f-area"), nome: () => $("#f-nome"), nota: () => $("#f-nota"),
    ordem: () => $("#f-ordem"), comentario: () => $("#f-comentario"), minhas: () => $("#f-minhas"), semResposta: () => $("#f-sem-resposta")
  };
  function passa(a) {
    if (f.area().value && a.categoria !== f.area().value) return false;
    if (estado.prestador && a.prestadorUid !== estado.prestador.uid) return false;
    const nome = semAcento(f.nome().value);
    if (nome && !semAcento(a.prestadorNome).includes(nome)) return false;
    const n = f.nota().value;
    if (n === "5" && a.estrelas !== 5) return false;
    if (n === "4+" && a.estrelas < 4) return false;
    if (n === "3+" && a.estrelas < 3) return false;
    if (n === "2-" && a.estrelas > 2) return false;
    if (f.comentario().checked && !a.comentario) return false;
    if (estado.papel === "cliente" && f.minhas().checked && !a.minha) return false;
    if (estado.papel === "prestador" && f.semResposta().checked && a.resposta) return false;
    return true;
  }
  function ordenar(lista) {
    const o = f.ordem().value;
    const recentes = (a, b) => String(b.mes).localeCompare(String(a.mes));
    return lista.slice().sort(o === "maior" ? (a, b) => b.estrelas - a.estrelas || recentes(a, b)
      : o === "menor" ? (a, b) => a.estrelas - b.estrelas || recentes(a, b) : recentes);
  }
  const filtrosAtivos = () => [f.area().value, f.nome().value.trim(), f.nota().value, f.ordem().value !== "recentes",
    f.comentario().checked, f.minhas().checked, f.semResposta().checked, !!estado.prestador].filter(Boolean).length;

  // Guarda os filtros no endereço (voltar para a página mantém tudo). Espera um pouco (limite do Safari).
  let esperaUrl = null;
  function salvarNaUrl() {
    clearTimeout(esperaUrl);
    esperaUrl = setTimeout(() => {
      const url = new URL(location.href);
      ["area", "nome", "nota", "ordem", "comentario", "minhas", "semResposta", "prestador", "avaliar"].forEach((k) => url.searchParams.delete(k));
      const v = {
        area: f.area().value, nome: f.nome().value.trim(), nota: f.nota().value,
        ordem: f.ordem().value === "recentes" ? "" : f.ordem().value,
        comentario: f.comentario().checked ? "1" : "", minhas: f.minhas().checked ? "1" : "",
        semResposta: f.semResposta().checked ? "1" : "", prestador: estado.prestador ? estado.prestador.uid : ""
      };
      Object.entries(v).forEach(([k, x]) => { if (x) url.searchParams.set(k, x); });
      if (url.href !== location.href) history.replaceState(null, "", url.href);
    }, 300);
  }
  function lerUrl() {
    const p = new URLSearchParams(location.search);
    const escolher = (campo, valor) => { if ([...campo.options].some((o) => o.value === valor)) campo.value = valor; };
    escolher(f.area(), p.get("area") || "");
    escolher(f.nota(), p.get("nota") || "");
    escolher(f.ordem(), p.get("ordem") || "recentes");
    f.nome().value = (p.get("nome") || "").slice(0, 60);
    f.comentario().checked = p.get("comentario") === "1";
    f.minhas().checked = p.get("minhas") === "1";
    f.semResposta().checked = p.get("semResposta") === "1";
    const uid = p.get("prestador");
    estado.prestador = uid && /^[A-Za-z0-9]{1,40}$/.test(uid) ? { uid, nome: "" } : null;
    estado.avaliar = p.get("avaliar") || "";
  }

  function aplicar() {
    const visiveis = ordenar(estado.lista.filter(passa));
    const ativos = filtrosAtivos();
    $("#f-limpar").disabled = !ativos;
    $("#av-contagem").textContent = estado.lista.length
      ? (ativos ? `Mostrando ${visiveis.length} de ${plural(estado.lista.length, "avaliação", "avaliações")}.` : plural(estado.lista.length, "avaliação", "avaliações") + ".")
      : "";
    // Filtro vindo do perfil de um prestador
    const caixa = $("#filtro-prestador");
    caixa.hidden = !estado.prestador;
    if (estado.prestador) {
      const achado = estado.lista.find((a) => a.prestadorUid === estado.prestador.uid);
      estado.prestador.nome = estado.prestador.nome || (achado ? achado.prestadorNome : "este prestador");
      $("#filtro-prestador-nome").textContent = estado.prestador.nome;
    }
    renderizarAreas(visiveis);
    salvarNaUrl();
  }

  function iniciarFiltros() {
    // Áreas: a mesma lista da busca (configuracoes/config.js → categorias)
    f.area().insertAdjacentHTML("beforeend", C.categorias.map((c) => `<option value="${esc(c.id)}">${esc(c.nome)}</option>`).join(""));
    let espera = null;
    f.nome().addEventListener("input", () => { clearTimeout(espera); espera = setTimeout(aplicar, 200); });
    [f.area(), f.nota(), f.ordem(), f.comentario(), f.minhas(), f.semResposta()].forEach((c) => c.addEventListener("change", () => {
      if (c === f.area() && c.value && estado.abertas) estado.abertas.add(c.value);   // área escolhida abre
      aplicar();
    }));
    f.form().addEventListener("submit", (e) => { e.preventDefault(); aplicar(); });
    f.form().addEventListener("reset", () => setTimeout(() => { estado.prestador = null; aplicar(); }, 0));
    $("#filtro-prestador-limpar").addEventListener("click", () => { estado.prestador = null; aplicar(); });
  }

  /* ---------- 6. BLOCO "PARA AVALIAR" (cliente) ---------- */
  function renderizarPendentes() {
    const bloco = $("#bloco-para-avaliar");
    const lista = $("#lista-para-avaliar");
    bloco.hidden = !estado.pendentes.length;
    $("#para-total").textContent = estado.pendentes.length ? plural(estado.pendentes.length, "serviço", "serviços") : "";
    lista.innerHTML = estado.pendentes.map((o) => `
      <li class="av-pendente" data-orcamento="${esc(o.id)}">
        <div class="av-pendente-topo">
          <span class="av-pendente-icone" aria-hidden="true">${iconeArea(o.categoria)}</span>
          <div class="av-pendente-texto">
            <strong>${esc(o.prestadorNome || "Prestador")}</strong>
            <span>${esc(textoServico(o))}${o.quando ? ` · realizado em ${esc(o.quando)}` : ""}</span>
          </div>
          <button type="button" class="btn btn-pequeno btn-principal" data-acao="avaliar" aria-expanded="false">Avaliar</button>
        </div>
        <div class="av-form-lugar"></div>
      </li>`).join("");
  }

  /* ---------- 7. BLOCO "RESUMO" (prestador) ---------- */
  function renderizarResumo() {
    const r = D.resumo(estado.lista);
    const semResposta = estado.lista.filter((a) => !a.resposta).length;
    $("#bloco-resumo").hidden = false;
    $("#resumo-total").textContent = plural(r.total, "avaliação", "avaliações");
    const maior = Math.max(1, ...r.porNota.map((x) => x.qtd));
    $("#av-resumo").innerHTML = r.total ? `
      <div class="av-resumo-media">
        <strong class="av-resumo-numero">${media(r.media)}</strong>
        ${estrelasHtml(r.media, "av-estrelas-grandes")}
        <span class="nota">${plural(r.total, "avaliação", "avaliações")}${semResposta ? ` · ${plural(semResposta, "sem resposta", "sem resposta")}` : ""}</span>
      </div>
      <ul class="av-barras" aria-label="Quantas avaliações de cada nota">
        ${r.porNota.map((x) => `<li><span class="av-barra-rotulo">${x.nota} ${x.nota === 1 ? "estrela" : "estrelas"}</span>
          <span class="av-barra" aria-hidden="true"><span data-largura="${Math.round((x.qtd / maior) * 100)}"></span></span>
          <span class="av-barra-qtd">${x.qtd}</span></li>`).join("")}
      </ul>`
      : '<p class="nota av-resumo-vazio">Você ainda não recebeu avaliações. Elas chegam depois que o cliente confirma o serviço como realizado.</p>';
    // Largura das barras pelo JavaScript (a regra de segurança CSP bloqueia "style" escrito no HTML)
    $("#av-resumo").querySelectorAll("[data-largura]").forEach((b) => { b.style.width = b.dataset.largura + "%"; });
  }

  /* ---------- 8. BLOCOS POR ÁREA → PRESTADOR → AVALIAÇÃO ---------- */
  function acoesHtml(a) {
    if (estado.papel === "cliente" && a.minha) {
      return `<button type="button" class="btn btn-pequeno" data-acao="editar">Editar</button>
              <button type="button" class="btn btn-pequeno" data-acao="excluir">Excluir</button>`;
    }
    if (estado.papel === "prestador") {
      return a.resposta
        ? `<button type="button" class="btn btn-pequeno" data-acao="responder">Editar resposta</button>
           <button type="button" class="btn btn-pequeno" data-acao="apagar-resposta">Apagar resposta</button>`
        : '<button type="button" class="btn btn-pequeno btn-principal" data-acao="responder">Responder</button>';
    }
    if (estado.papel === "adm") return '<button type="button" class="btn btn-pequeno" data-acao="moderar">Excluir</button>';
    return "";
  }
  // v0.9.6: Denunciar avaliação (cliente que não é o autor e o prestador avaliado). O adm resolve em Indicadores.
  const BANDEIRA = (SD.icones && SD.icones.bandeira) || "";
  const denunciarHtml = (a) => (window.SDDenunciar && estado.papel !== "adm" && !a.minha
    ? `<button type="button" class="btn btn-pequeno btn-denunciar" data-acao="denunciar" aria-label="Denunciar esta avaliação">${BANDEIRA}<span>Denunciar</span></button>` : "");
  function itemHtml(a, mostrarServico = true) {
    const acoes = acoesHtml(a) + denunciarHtml(a);
    return `<li><article class="av-item${a.minha ? " av-item-minha" : ""}" data-id="${esc(a.id)}">
      <div class="av-item-topo">
        <span class="av-item-nota">${estrelasHtml(a.estrelas)}<span class="av-nota-texto">${esc(CONFIG.textosNota[a.estrelas] || "")}</span></span>
        <time class="av-mes" datetime="${esc(a.mes)}">${esc(mesTexto(a.mes))}</time>
      </div>
      ${a.minha ? '<span class="av-tag-minha">Sua avaliação</span>' : ""}
      ${mostrarServico && servicoDiferente(a) ? `<p class="av-servico">Serviço: ${esc(a.servico)}</p>` : ""}
      ${a.comentario ? `<p class="av-comentario">${esc(a.comentario)}</p>` : '<p class="av-comentario av-sem-texto">Sem comentário.</p>'}
      <p class="av-autor">${a.autor ? esc(a.autor) : "Avaliação anônima"}${a.editado ? " · editada" : ""}</p>
      ${a.resposta ? `<div class="av-resposta"><strong>Resposta do prestador</strong><p>${esc(a.resposta)}</p></div>` : ""}
      ${acoes ? `<div class="av-acoes">${acoes}</div>` : ""}
      <div class="av-form-lugar"></div>
    </article></li>`;
  }
  function prestadorHtml(uid, lista) {
    const r = D.resumo(lista);
    const nome = lista[0].prestadorNome || "Prestador";
    const aberto = estado.expandidos.has(uid);
    const mostrar = aberto ? lista : lista.slice(0, CONFIG.porPrestador);
    const resto = lista.length - CONFIG.porPrestador;
    const perfil = `${SD.urlPagina("perfilPrestador")}?visao=cliente&id=${encodeURIComponent(uid)}`;
    return `<section class="av-prestador" data-prestador="${esc(uid)}" aria-label="${esc(nome)}">
      <header class="av-prestador-topo">
        <h4 class="av-prestador-nome"><a class="link" href="${esc(perfil)}">${esc(nome)}</a></h4>
        <span class="av-prestador-media">${estrelasHtml(r.media)}<strong>${media(r.media)}</strong>
          <span class="nota">(${plural(r.total, "avaliação", "avaliações")})</span></span>
      </header>
      <ol class="av-itens">${mostrar.map((a) => itemHtml(a)).join("")}</ol>
      ${resto > 0 ? `<button type="button" class="link-botao av-ver-mais" data-acao="ver-mais" aria-expanded="${aberto}">
        ${aberto ? "Ver menos" : `Ver mais ${plural(resto, "avaliação", "avaliações")}`}</button>` : ""}
    </section>`;
  }

  function renderizarAreas(visiveis) {
    const alvo = $("#av-areas");
    // Agrupa por área (na ordem da lista de tipos de serviço)
    const porArea = new Map();
    visiveis.forEach((a) => { if (!porArea.has(a.categoria)) porArea.set(a.categoria, []); porArea.get(a.categoria).push(a); });
    const areas = [...porArea.keys()].sort((a, b) => ordemArea(a) - ordemArea(b));
    // Áreas abertas: a 1ª vez, as primeiras; depois, o que a pessoa abriu/fechou
    if (!estado.abertas) estado.abertas = new Set(f.area().value ? [f.area().value] : areas.slice(0, CONFIG.areasAbertas));

    alvo.innerHTML = areas.map((id) => {
      const lista = porArea.get(id);
      const r = D.resumo(lista);
      let corpo, sub;
      if (estado.papel === "prestador") {
        sub = plural(r.total, "avaliação", "avaliações");
        corpo = `<ol class="av-itens av-itens-soltos">${lista.map((a) => itemHtml(a)).join("")}</ol>`;
      } else {
        // Prestadores da área: melhor média primeiro (empate: mais avaliações)
        const porPrestador = new Map();
        lista.forEach((a) => { if (!porPrestador.has(a.prestadorUid)) porPrestador.set(a.prestadorUid, []); porPrestador.get(a.prestadorUid).push(a); });
        const grupos = [...porPrestador.entries()].sort(([, x], [, y]) => {
          const rx = D.resumo(x), ry = D.resumo(y);
          return ry.media - rx.media || ry.total - rx.total;
        });
        sub = `${plural(grupos.length, "prestador", "prestadores")} · ${plural(r.total, "avaliação", "avaliações")}`;
        corpo = `<div class="av-prestadores">${grupos.map(([uid, l]) => prestadorHtml(uid, l)).join("")}</div>`;
      }
      return `<details class="av-area" data-area="${esc(id)}"${estado.abertas.has(id) ? " open" : ""}>
        <summary class="av-area-topo">
          <span class="av-area-icone" aria-hidden="true">${iconeArea(id)}</span>
          <span class="av-area-titulo"><h3>${esc(nomeArea(id))}</h3><span class="av-area-sub">${esc(sub)}</span></span>
          <span class="av-area-media">${estrelasHtml(r.media)}<strong>${media(r.media)}</strong></span>
          ${SETA}
        </summary>
        <div class="av-area-corpo">${corpo}</div>
      </details>`;
    }).join("");

    // Lembra o que a pessoa abriu/fechou
    alvo.querySelectorAll(".av-area").forEach((d) => d.addEventListener("toggle", () => {
      d.open ? estado.abertas.add(d.dataset.area) : estado.abertas.delete(d.dataset.area);
    }));
    const vazio = $("#av-vazio");
    vazio.hidden = visiveis.length > 0;
    vazio.innerHTML = estado.lista.length
      ? 'Nenhuma avaliação com esses filtros. <button type="button" class="link-botao" data-acao="limpar">Limpar filtros</button>'
      : textoSemAvaliacoes();
  }
  // v0.9.6: tela vazia com SAÍDA (o que fazer agora)
  function textoSemAvaliacoes() {
    const acao = (texto, href, extra = "") => `<div class="tela-vazia-acoes"><a class="btn btn-principal" href="${esc(href)}"${extra}>${esc(texto)}</a></div>`;
    if (estado.papel === "prestador") {
      return `<strong>Você ainda não recebeu avaliações.</strong> Elas chegam depois que o cliente confirma o serviço como realizado. Divulgue seu perfil para seus clientes.
        ${SD.linkIndicar ? acao("Divulgar meu trabalho no WhatsApp", SD.linkIndicar("prestador"), ' target="_blank" rel="noopener noreferrer"') : ""}`;
    }
    if (estado.papel === "cliente") {
      return `<strong>Ainda não há avaliações.</strong> Depois que um serviço for confirmado como realizado, quem contratou pode avaliar.
        ${acao("Procurar prestador", SD.urlPagina("localizarPrestador"))}`;
    }
    return "Ainda não há avaliações no site.";
  }

  /* ---------- 9. FORMULÁRIO DA AVALIAÇÃO (avaliar e editar) ---------- */
  let contadorForm = 0;
  function formAvaliacao(lugar, { valor = {}, nome = "", textoEnviar = "Enviar avaliação", aoEnviar, aoCancelar }) {
    const base = "av-form-" + (++contadorForm);
    const max = D.LIMITES.comentario;
    lugar.innerHTML = `
      <form class="av-form" novalidate>
        <fieldset class="av-escolha">
          <legend>Sua nota <span class="obrigatorio" aria-hidden="true">*</span></legend>
          <div class="av-escolha-estrelas">
            ${[1, 2, 3, 4, 5].map((n) => `<input type="radio" class="visualmente-oculto" name="${base}-nota" id="${base}-n${n}" value="${n}"${valor.estrelas === n ? " checked" : ""} required>
              <label for="${base}-n${n}" title="${n} — ${CONFIG.textosNota[n]}">${ESTRELA}<span class="visualmente-oculto">${plural(n, "estrela", "estrelas")} (${CONFIG.textosNota[n]})</span></label>`).join("")}
            <span class="av-escolha-texto" aria-hidden="true"></span>
          </div>
        </fieldset>
        <div class="campo">
          <label for="${base}-texto">Comentário <span class="nota">(opcional)</span></label>
          <textarea id="${base}-texto" rows="3" maxlength="${max}" placeholder="Como foi o serviço? Pontualidade, qualidade, limpeza, preço combinado…" aria-describedby="${base}-cont">${esc(valor.comentario || "")}</textarea>
          <span class="nota av-contador" id="${base}-cont"></span>
        </div>
        <label class="av-marcar">
          <input type="checkbox" id="${base}-nome"${valor.autor ? " checked" : ""}${nome ? "" : " disabled"}>
          ${nome ? `Mostrar meu nome: <strong>${esc(nome)}</strong>` : "Mostrar meu nome (não disponível: o serviço já foi apagado do histórico)"}
        </label>
        <p class="nota av-form-nota">Sem marcar, a avaliação é anônima. Não escreva telefone, endereço ou outros dados pessoais.</p>
        <p class="campo-erro" role="alert"></p>
        <div class="av-form-botoes">
          <button type="submit" class="btn btn-principal">${esc(textoEnviar)}</button>
          <button type="button" class="btn" data-cancelar>Cancelar</button>
        </div>
      </form>`;
    const form = $("form", lugar), texto = $("textarea", form), cont = $(".av-contador", form), erro = $(".campo-erro", form);
    const caixa = $(".av-escolha-estrelas", form), legenda = $(".av-escolha-texto", form);
    const escolhida = () => { const r = $('input[type="radio"]:checked', form); return r ? Number(r.value) : 0; };
    // Estrelas acesas até a escolhida (ou até a que está sob o mouse)
    const acender = (n) => {
      caixa.querySelectorAll("label").forEach((l, i) => l.classList.toggle("acesa", i < n));
      legenda.textContent = n ? CONFIG.textosNota[n] : "Escolha de 1 a 5 estrelas";
    };
    caixa.addEventListener("change", () => { erro.textContent = ""; acender(escolhida()); });
    caixa.querySelectorAll("label").forEach((l, i) => {
      l.addEventListener("mouseenter", () => acender(i + 1));
      l.addEventListener("mouseleave", () => acender(escolhida()));
    });
    const contar = () => { cont.textContent = `${texto.value.length}/${max}`; };
    texto.addEventListener("input", contar);
    contar();
    acender(escolhida());
    $("[data-cancelar]", form).addEventListener("click", () => { lugar.innerHTML = ""; if (aoCancelar) aoCancelar(); });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const estrelas = escolhida();
      if (!estrelas) { erro.textContent = "Escolha a nota (de 1 a 5 estrelas)."; $('input[type="radio"]', form).focus(); return; }
      const botao = $('button[type="submit"]', form);
      botao.disabled = true; botao.setAttribute("aria-busy", "true");
      try {
        await aoEnviar({ estrelas, comentario: texto.value, mostrarNome: $(`#${base}-nome`).checked, nome });
      } catch (err) {
        erro.textContent = "Não foi salvo: " + erroTexto(err);
        botao.disabled = false; botao.removeAttribute("aria-busy");
      }
    });
    (escolhida() ? texto : $('input[type="radio"]', form)).focus();
  }

  /* ---------- 10. RESPOSTA DO PRESTADOR ---------- */
  function formResposta(lugar, a) {
    const base = "av-resp-" + (++contadorForm);
    const max = D.LIMITES.resposta;
    lugar.innerHTML = `
      <form class="av-form" novalidate>
        <div class="campo">
          <label for="${base}">Sua resposta <span class="nota">(aparece para todos os clientes)</span></label>
          <textarea id="${base}" rows="3" maxlength="${max}" aria-describedby="${base}-cont" placeholder="Agradeça ou explique com educação. Não escreva dados do cliente.">${esc(a.resposta || "")}</textarea>
          <span class="nota av-contador" id="${base}-cont"></span>
        </div>
        <p class="campo-erro" role="alert"></p>
        <div class="av-form-botoes">
          <button type="submit" class="btn btn-principal">Salvar resposta</button>
          <button type="button" class="btn" data-cancelar>Cancelar</button>
        </div>
      </form>`;
    const form = $("form", lugar), texto = $("textarea", form), cont = $(".av-contador", form), erro = $(".campo-erro", form);
    const contar = () => { cont.textContent = `${texto.value.length}/${max}`; };
    texto.addEventListener("input", contar); contar();
    $("[data-cancelar]", form).addEventListener("click", () => { lugar.innerHTML = ""; });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (texto.value.trim().length < 2) { erro.textContent = "Escreva a resposta (ou use Cancelar)."; texto.focus(); return; }
      const botao = $('button[type="submit"]', form);
      botao.disabled = true;
      try {
        a.resposta = await D.responder(a.id, texto.value);
        mensagem("sucesso", "Resposta salva.");
        renderizarTudo();
      } catch (err) { erro.textContent = "Não foi salva: " + erroTexto(err); botao.disabled = false; }
    });
    texto.focus();
  }

  /* ---------- 11. CLIQUES (um só "ouvinte" para a página) ---------- */
  const achar = (id) => estado.lista.find((x) => x.id === id);
  async function aoClicar(e) {
    const botao = e.target.closest("[data-acao]");
    if (!botao) return;
    const acao = botao.dataset.acao;
    const item = botao.closest(".av-item");
    const a = item ? achar(item.dataset.id) : null;
    mensagem("", "");

    if (acao === "limpar") { f.form().reset(); return; }
    if (acao === "ver-mais") {
      const uid = botao.closest(".av-prestador").dataset.prestador;
      estado.expandidos.has(uid) ? estado.expandidos.delete(uid) : estado.expandidos.add(uid);
      aplicar();
      return;
    }
    // Cliente: avaliar um serviço confirmado
    if (acao === "avaliar") {
      const li = botao.closest(".av-pendente");
      abrirAvaliar(li);
      return;
    }
    if (!a) return;
    if (acao === "denunciar") {                     // v0.9.6
      window.SDDenunciar.abrir({ alvoTipo: "avaliacao", alvoId: a.id, alvoNome: `Avaliação de ${a.prestadorNome || "prestador"} (${mesTexto(a.mes)})` });
      return;
    }
    const lugar = $(".av-form-lugar", item);
    if (acao === "editar") {
      formAvaliacao(lugar, {
        valor: a, textoEnviar: "Salvar alterações",
        // Nome do orçamento; se o orçamento já foi apagado (1 ano), o nome que já está na avaliação
        nome: estado.nomes[a.orcamentoId] || a.autor || "",
        aoEnviar: async (v) => {
          Object.assign(a, await D.editar(a.id, v));
          mensagem("sucesso", "Avaliação alterada.");
          renderizarTudo();
        }
      });
    } else if (acao === "excluir") {
      const ok = await window.SDConfirmar({ tipo: "excluir", titulo: "Excluir sua avaliação?",
        texto: `A avaliação de "${a.prestadorNome}" será apagada para sempre. Depois, você pode avaliar esse serviço de novo.`, sim: "Sim, excluir" });
      if (!ok) return;
      try {
        await D.excluir(a.id);
        estado.lista = estado.lista.filter((x) => x.id !== a.id);
        await recalcularPendentes();
        mensagem("sucesso", "Avaliação excluída.");
        renderizarTudo();
      } catch (err) { mensagem("erro", "Não foi excluída: " + erroTexto(err)); }
    } else if (acao === "responder") {
      formResposta(lugar, a);
    } else if (acao === "apagar-resposta") {
      const ok = await window.SDConfirmar({ tipo: "excluir", titulo: "Apagar sua resposta?", texto: "A resposta some para todos os clientes.", sim: "Sim, apagar" });
      if (!ok) return;
      try { a.resposta = await D.responder(a.id, ""); mensagem("sucesso", "Resposta apagada."); renderizarTudo(); }
      catch (err) { mensagem("erro", "Não foi apagada: " + erroTexto(err)); }
    } else if (acao === "moderar") {
      const ok = await window.SDConfirmar({ tipo: "excluir", titulo: "Excluir esta avaliação?",
        texto: `Avaliação de "${a.prestadorNome}" (${a.estrelas} de 5). Use só em caso de ofensa, dado pessoal ou propaganda. Não dá para desfazer.`, sim: "Sim, excluir" });
      if (!ok) return;
      try {
        await D.excluirComoAdm(a.id, { nome: a.prestadorNome || "" });   // v0.9.7: fica no registro do adm
        estado.lista = estado.lista.filter((x) => x.id !== a.id);
        mensagem("sucesso", "Avaliação excluída.");
        renderizarTudo();
      } catch (err) { mensagem("erro", "Não foi excluída: " + erroTexto(err)); }
    }
  }
  function abrirAvaliar(li) {
    if (!li) return;
    const o = estado.pendentes.find((x) => x.id === li.dataset.orcamento);
    if (!o) return;
    const botao = $('[data-acao="avaliar"]', li);
    botao.setAttribute("aria-expanded", "true");
    botao.hidden = true;
    formAvaliacao($(".av-form-lugar", li), {
      nome: o.clienteNome || "",
      aoCancelar: () => { botao.hidden = false; botao.setAttribute("aria-expanded", "false"); botao.focus(); },
      aoEnviar: async (v) => {
        const nova = await D.avaliar(o, v);
        estado.lista.unshift({ ...nova, minha: true });
        estado.nomes[o.id] = o.clienteNome || "";
        estado.pendentes = estado.pendentes.filter((x) => x.id !== o.id);
        if (estado.abertas) estado.abertas.add(nova.categoria);
        mensagem("sucesso", "Obrigado! Sua avaliação foi publicada.");
        renderizarTudo();
      }
    });
  }

  /* ---------- 12. CARREGAR (cada tipo de conta lê só o que pode) ---------- */
  async function recalcularPendentes() {
    const P = window.SDPedidosDados;
    if (estado.papel !== "cliente" || !P || estado.funcionario) { estado.pendentes = []; return; }
    const ja = await D.porOrcamento();
    const prestados = P.lista().filter((o) => o.situacao === "prestado");
    prestados.forEach((o) => { estado.nomes[o.id] = o.clienteNome || ""; });
    estado.pendentes = prestados.filter((o) => !ja[o.id]).map((o) => {
      const ms = P.ms(o.prestadoEm) || P.ms(o.atualizadoEm);
      return { ...o, quando: ms ? U.formatarData(new Date(ms).toISOString().slice(0, 10)) : "" };
    });
  }
  async function carregar() {
    if (estado.papel === "prestador") {
      estado.lista = await D.recebidas();
      return;
    }
    if (estado.papel === "adm") {
      estado.lista = await D.todas();
      return;
    }
    // v0.9.7: funcionário de empresa cliente só lê (quem avalia é o dono da conta)
    if (estado.funcionario) { estado.lista = await D.todas(); return; }
    // Cliente: todas (as mais novas) + as dele (marcadas) + serviços para avaliar
    const P = await esperar("SDPedidosDados", "sd:pedidos-pronto");
    const [todas, minhas] = await Promise.all([D.todas(), D.minhas(), P ? P.carregar().catch(() => []) : []]);
    const ids = new Set(minhas.map((a) => a.id));
    estado.lista = [...minhas.map((a) => ({ ...a, minha: true })), ...todas.filter((a) => !ids.has(a.id))];
    await recalcularPendentes();
  }

  function renderizarTudo() {
    if (estado.papel === "cliente") renderizarPendentes();
    if (estado.papel === "prestador") renderizarResumo();
    aplicar();
  }

  /* ---------- 13. INÍCIO ---------- */
  document.addEventListener("DOMContentLoaded", async () => {
    const tipo = SD.tipoUsuario();
    // v0.9.7: funcionário do prestador responde (se liberado); funcionário de empresa cliente só lê (não avalia)
    estado.funcionario = tipo === "equipe-prestador" || tipo === "equipe-cnpj";
    estado.papel = (tipo === "prestador" || tipo === "equipe-prestador") ? "prestador" : tipo === "adm" ? "adm"
      : (tipo.startsWith("cliente") || tipo === "equipe-cnpj") ? "cliente" : "";
    if (!estado.papel) return;                                     // visitante: acesso.js já levou ao login
    $("#av-subtitulo").textContent = CONFIG.subtitulo[estado.papel];
    // Campos de cada tipo de conta
    $("#campo-nome").hidden = estado.papel === "prestador";        // prestador: só as dele
    f.form().classList.toggle("av-sem-nome", estado.papel === "prestador");
    $("#marcar-minhas").hidden = estado.papel !== "cliente" || estado.funcionario;
    $("#marcar-sem-resposta").hidden = estado.papel !== "prestador";
    $("#av-t-areas").textContent = estado.papel === "prestador" ? "Suas avaliações por área" : "Avaliações por área";
    iniciarFiltros();
    lerUrl();
    document.querySelector("main").addEventListener("click", aoClicar);

    D = await esperar("SDAvaliacoesDados", "sd:avaliacoes-pronto");
    if (!D) { estadoTela("Não foi possível carregar as avaliações agora. Confira a internet e recarregue a página."); return; }
    try { await carregar(); }
    catch (e) { estadoTela("Não foi possível carregar as avaliações: " + erroTexto(e)); return; }
    estadoTela("");
    renderizarTudo();

    // Veio do perfil ("Serviços realizados" → Avaliar): abre o formulário do serviço
    if (estado.avaliar) {
      const li = document.querySelector(`.av-pendente[data-orcamento="${CSS.escape(estado.avaliar)}"]`);
      if (li) { li.scrollIntoView({ block: "center" }); abrirAvaliar(li); }
      estado.avaliar = "";
    }
  });

  // Gancho só para testes automatizados
  window.__SDAvaliacoes = { get estado() { return estado; } };
})();

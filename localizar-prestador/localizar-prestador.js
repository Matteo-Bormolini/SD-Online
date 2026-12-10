/* =====================================================================
   S.D — LOCALIZAR PRESTADOR / menu "Serviços" (localizar-prestador/localizar-prestador.js)
   1. O cliente escolhe um tipo de serviço (caixas, mesma lista da Home).
   2. Abre a lista de prestadores (do mais perto ao mais longe) e o mapa.
   3. Ao escolher um prestador: o mapa mostra a empresa e, abaixo do mapa,
      aparece o cartão (logo, nome, WhatsApp ou "Pedir contato", serviços, visita, "Ver perfil").
   Regras aprovadas (05/11/2026):
     - Destaque pago (tag "destaque"): contorno vermelho e etiqueta, mas
       NÃO muda a posição na lista (ordem só por distância).
     - Prestador com localização desativada no perfil (v0.8.4): continua na lista,
       no fim e sem distância; não aparece no mapa.
     - Cliente com localização desativada: lista em ordem alfabética,
       sem distância, com aviso para ativar no perfil.
     - WhatsApp só aparece se o prestador deixar "Mostrar meus contatos"
       ligado; se não, botão "Pedir contato" (v0.8.0).
     - Sem botões de rota (Maps/Waze): o mapa basta.
   DADOS REAIS (v0.7.9, sem fictícios): a lista vem da VITRINE dos prestadores
   (firebase.js → listarPrestadores). O ponto do cliente vem do PERFIL (endereço)
   ou, se ele tocar em "Usar minha localização atual", do GPS do aparelho
   (pede permissão; o GPS NÃO é salvo em lugar nenhum). A distância é em linha reta.
   O ponto público do prestador é aproximado (~110 m), protegendo quem trabalha em casa.
   v0.8.0 (Ciclo 3):
     - FILTROS na tela, sem novas leituras do banco (refeitos na v0.9.0, ver abaixo).
     - WhatsApp passa pelo AVISO DE COBRANÇA e registra o contato (componentes/pedidos).
     - Prestador sem contatos à mostra: botão "Pedir contato".
   v0.9.0 (página finalizada, 30/11/2026):
     - FILTROS: nome · Localização (até X km ou "Atende minha região") · Dias (semana /
       fim de semana) · Horário de atendimento (barra início–fim, 00:00 a 23:59) ·
       Atende emergência. Dias e horário conferem TODAS as faixas do prestador.
       Filtro de preço da visita RETIRADO (o preço continua no cartão e no aviso).
     - Botões: Limpar filtros · Do mais perto · Do mais longe.
     - "Atende sua região": você está dentro do raio de atendimento do prestador
       ou a sua cidade (do perfil) está nas cidades que ele atende.
     - Filtros e ordem ficam no endereço da página (US20): voltar do perfil não perde nada.
   v0.9.2: filtro por AVALIAÇÃO (nota mínima). A média de cada prestador usa SÓ as
     avaliações deste tipo de serviço (firebase/avaliacoes.js → daArea), lidas 1 vez ao
     escolher o tipo. Nota na lista e no cartão; sem avaliação = "Sem avaliações".
   v0.9.5 (ajustes do Matteo, 04/12/2026):
     - Tela em grade: Filtros | Mapa (mesma altura) · Lista | Prestador selecionado (mesma linha).
       No computador, mapa e cartão ficam parados; só a lista rola. Blocos menores (40+ prestadores).
     - Clicar no prestador MARCA; clicar de novo DESMARCA (ou "Limpar filtros"). Ao desmarcar,
       o mapa volta para o seu ponto.
     - Selos em ícone no canto do bloco: ✓ verde = Verificado · P vermelho = Destaque
       (o nome aparece ao passar o mouse ou ao tocar). O cliente vê "Destaque" (sem "pago").
     - Mais rápido: o mapa começa a baixar junto com a página (antes, só depois da lista).
   ===================================================================== */
(function () {
  "use strict";
  if (!window.SD) { console.error("[S.D] localizar-prestador.js: carregue configuracoes/config.js antes."); return; }
  const SD = window.SD;
  const C = SD.config;
  const esc = SD.esc;

  /* ---------- 1. CONFIGURAÇÃO (fácil de ajustar) ---------- */
  const CONFIG = {
    maxServicosCartao: 3,                        // mostra 3 serviços e "+N" para o resto
    mensagemWhatsApp: "Olá! Encontrei sua empresa na S.D Serviços Digitais e gostaria de falar sobre um serviço.",
    larguraComputador: "(min-width: 62rem)"      // a partir daqui, lista e mapa ficam lado a lado
  };

  /* ---------- 2. CONEXÃO (firebase/firebase.js) ---------- */
  const firebase = () => (window.SDFirebase ? Promise.resolve(window.SDFirebase) : new Promise((ok) => {
    const t = setTimeout(() => ok(window.SDFirebase), 8000);
    document.addEventListener("sd:firebase-pronto", () => { clearTimeout(t); ok(window.SDFirebase); }, { once: true });
  }));

  /* ---------- 3. DISTÂNCIA (linha reta, em km) ----------
     Fórmula de Haversine (calculada no aparelho do cliente). */
  function distanciaKm(a, b) {
    const rad = (g) => (g * Math.PI) / 180;
    const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 6371 * 2 * Math.asin(Math.sqrt(h));
  }
  const semAcento = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const km = (n) => `${Number(n).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} km`;

  /* ---------- 4. DADOS REAIS ----------
     Cliente: ponto do perfil, se a Localização estiver ligada no perfil. */
  async function lerCliente() {
    const F = await firebase();
    const eu = F && F.meusDados ? await F.meusDados().catch(() => null) : null;
    const ligada = !(eu && eu.interruptores && eu.interruptores.localizacao === false);
    if (!eu || !ligada) return { localizacaoAtiva: false, motivo: "desligada" };
    if (!eu.local) return { localizacaoAtiva: false, motivo: "sem-ponto" };
    return { localizacaoAtiva: true, lat: eu.local.lat, lng: eu.local.lng, origem: "perfil", cidade: eu.cidade || "", uf: eu.uf || "" };
  }

  // v0.9.5: leitura antecipada — ao abrir a página já com um tipo no endereço, a lista começa a
  // ser lida JUNTO com o perfil do cliente (antes: só depois). Usada 1 vez.
  let leituraAntecipada = null;
  function anteciparLeitura(categoria) {
    leituraAntecipada = { categoria, promessa: firebase().then((F) => (F && F.listarPrestadores ? F.listarPrestadores(categoria) : [])) };
    leituraAntecipada.promessa.catch(() => {});          // o erro é tratado quando a lista for usada
  }
  function lerVitrines(F, categoria) {
    if (leituraAntecipada && leituraAntecipada.categoria === categoria) {
      const p = leituraAntecipada.promessa;
      leituraAntecipada = null;
      return p;
    }
    return F && F.listarPrestadores ? F.listarPrestadores(categoria) : Promise.resolve([]);
  }

  async function buscarPrestadores(categoria, cliente) {
    const F = await firebase();
    let vitrine = [];
    try { vitrine = await lerVitrines(F, categoria); }
    catch (e) { console.warn("[S.D] Lista de prestadores:", e.code || e); throw e; }
    const comLocal = cliente.localizacaoAtiva;
    // v0.8.4 (decisão 23/11): Localização desligada = continua na LISTA, mas sem ponto no mapa e sem distância
    const lista = vitrine
      .filter((p) => p.nome)
      .map((p) => ({ ...p, semPonto: !(p.localizacao && typeof p.lat === "number" && typeof p.lng === "number") }))
      .map((p) => ({
        id: p.id, nome: p.nome, logo: p.foto || null, semPonto: p.semPonto,
        servicos: [p.areaAtuacao, ...(p.especialidades || [])].filter(Boolean),
        secundarias: (p.especialidades || []).length > 0,
        bairro: [p.bairro, p.cidade].filter(Boolean).join(", "),
        bairroNome: p.bairro || "", cidade: p.cidade || "",                     // v0.9.5: lista mais curta
        lat: p.semPonto ? null : p.lat, lng: p.semPonto ? null : p.lng,
        tags: Array.isArray(p.tags) ? p.tags : [],                              // destaque (firebase.js tira se o comando "Mostrar destaques" estiver desligado)
        whatsapp: p.whatsapp || null,                                           // só vem de quem liberou
        distancia: comLocal && !p.semPonto ? distanciaKm(cliente, p) : null,
        // Filtros (v0.9.0): emergência + TODAS as faixas de horário (até 3)
        emergencia: !!p.emergencia,
        faixas: p.horarioAtendimento && Array.isArray(p.horarioAtendimento.faixas) ? p.horarioAtendimento.faixas.filter((f) => f && Array.isArray(f.dias)) : [],
        // Aviso de cobrança e cartão (o filtro de preço foi retirado na v0.9.0)
        cobraVisita: typeof p.cobraVisita === "boolean" ? p.cobraVisita : undefined,
        valorVisita: Number(p.valorVisita) || 0,
        // Região que o prestador atende (perfil dele): raio em km + cidades do estado dele
        raioKm: Number(p.raioKm) || 0,
        resposta: p.resposta || null,                                           // v0.9.6: tempo de resposta (gravado pelo adm)
        cidades: Array.isArray(p.cidadesAtendidas) ? p.cidadesAtendidas.map(semAcento) : [],
        uf: p.uf || ""
      }))
      .map((p) => ({ ...p, atendeRegiao: atendeRegiao(p, cliente) }));
    return lista;
  }

  /* ---------- 4a. AVALIAÇÃO POR ÁREA (v0.9.2) ----------
     Lê as avaliações do tipo de serviço e devolve prestadorUid → { media, total }.
     Sem o módulo ou sem permissão: null (o filtro fica desligado e a lista continua). */
  const avaliacoesDados = () => (window.SDAvaliacoesDados ? Promise.resolve(window.SDAvaliacoesDados) : new Promise((ok) => {
    const t = setTimeout(() => ok(window.SDAvaliacoesDados || null), 8000);
    document.addEventListener("sd:avaliacoes-pronto", () => { clearTimeout(t); ok(window.SDAvaliacoesDados); }, { once: true });
  }));
  async function lerNotas(categoria) {
    try {
      const A = await avaliacoesDados();
      if (!A || !A.daArea) return null;
      const porPrestador = new Map();
      (await A.daArea(categoria)).forEach((a) => porPrestador.set(a.prestadorUid, [...(porPrestador.get(a.prestadorUid) || []), a]));
      return new Map([...porPrestador].map(([uid, lista]) => [uid, A.resumo(lista)]));
    } catch (e) { console.warn("[S.D] Avaliações da área:", e.code || e); return null; }
  }
  const numeroNota = (n) => Number(n).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  /* ---------- 4b. "ATENDE SUA REGIÃO" (v0.9.0) ----------
     Sim quando: você está dentro do raio de atendimento do prestador (km, do endereço dele)
     OU a sua cidade (endereço do perfil) está nas "cidades atendidas" dele (mesmo estado).
     Com a localização desligada: não dá para saber (null). Com o GPS: vale só o raio. */
  function atendeRegiao(p, cliente) {
    if (!cliente.localizacaoAtiva) return null;
    const pelaDistancia = p.distancia != null && p.raioKm > 0 && p.distancia <= p.raioKm;
    const pelaCidade = cliente.origem === "perfil" && !!cliente.cidade && p.uf === cliente.uf
      && p.cidades.includes(semAcento(cliente.cidade));
    return pelaDistancia || pelaCidade;
  }

  /* ---------- 4c. ORDEM DA LISTA ----------
     Com localização: do mais perto (padrão) ou do mais longe. Sem: ordem alfabética.
     Destaque NÃO muda a ordem. Sem ponto no mapa: sempre no FIM (ordem alfabética). */
  const alfabetica = (a, b) => a.nome.localeCompare(b.nome, "pt-BR");
  function ordenar(lista, comLocal, ordem) {
    const sinal = ordem === "longe" ? -1 : 1;
    return lista.slice().sort(comLocal
      ? (a, b) => (a.semPonto - b.semPonto) || (a.semPonto ? alfabetica(a, b) : sinal * (a.distancia - b.distancia))
      : alfabetica);
  }

  /* ---------- 5. ESTADO DA PÁGINA ---------- */
  const el = {
    setores: document.getElementById("setores"),
    resultados: document.getElementById("resultados"),
    titulo: document.getElementById("resultados-titulo"),
    dica: document.getElementById("resultados-dica"),
    lista: document.getElementById("lista-prestadores"),
    vazia: document.getElementById("lista-vazia"),
    vaziaTexto: document.getElementById("lista-vazia-texto"),        // v0.9.6
    vaziaSaidas: document.getElementById("lista-vazia-saidas"),
    vaziaOutros: document.getElementById("lista-vazia-outros"),
    mapa: document.getElementById("mapa"),
    mapaAviso: document.getElementById("mapa-aviso"),
    colunaMapa: document.querySelector(".coluna-mapa"),
    cartao: document.getElementById("cartao-prestador"),
    aviso: document.getElementById("aviso-localizacao"),
    avisoTexto: document.getElementById("aviso-localizacao-texto"),
    linkAtivar: document.getElementById("link-ativar-localizacao"),
    gps: document.getElementById("btn-gps"),
    gpsMsg: document.getElementById("msg-gps")
  };
  const TEXTO_LISTA_VAZIA = el.vaziaTexto.textContent;
  // v0.9.6: lista vazia → serviços parecidos (botões que trocam o tipo) ← MUDE AQUI
  const PARECIDOS = {
    eletrica: ["reparos", "portoes", "monitoramento"], hidraulica: ["infiltracao", "reparos"], infiltracao: ["hidraulica", "pintura", "reparos"],
    pintura: ["infiltracao", "reparos"], climatizacao: ["eletrica", "reparos"], portoes: ["eletrica", "monitoramento"],
    monitoramento: ["eletrica", "portoes"], reparos: ["pintura", "eletrica", "hidraulica"], equipamentos: ["monitoramento", "climatizacao"]
  };
  function saidasListaVazia(id) {
    const outros = (PARECIDOS[id] || []).map((c) => C.categorias.find((x) => x.id === c)).filter(Boolean);
    el.vaziaOutros.innerHTML = outros.map((c) => `<li><button type="button" class="btn btn-pequeno" data-parecido="${esc(c.id)}">${esc(c.nome)}</button></li>`).join("")
      + `<li><button type="button" class="btn btn-pequeno" data-parecido="">Ver todos os tipos</button></li>`;
    const convidar = document.getElementById("lista-vazia-convidar");
    if (convidar && SD.linkIndicar) convidar.href = SD.linkIndicar("convidarPrestador");
  }
  el.vaziaOutros.addEventListener("click", (e) => {
    const b = e.target.closest("[data-parecido]");
    if (!b) return;
    if (b.dataset.parecido) escolherCategoria(b.dataset.parecido, { rolar: true });
    else { recolherSetores(false); el.setores.scrollIntoView({ behavior: suave(), block: "start" }); }
  });
  const estado = { cliente: { localizacaoAtiva: false }, categoria: null, lista: [], visiveis: [], selecionado: null, ordem: "perto", mapa: null, mapaPromessa: null, comNotas: false };

  /* ---------- 5b. FILTROS (v0.9.0) ← MUDE AQUI as opções no index.html ---------- */
  const filtro = {
    form: document.getElementById("filtros"),
    nome: document.getElementById("filtro-nome"),
    local: document.getElementById("filtro-local"),
    dias: document.getElementById("filtro-dias"),
    horas: null,                                            // barra início–fim (SDDataHora.faixaHoras)
    emergencia: document.getElementById("filtro-emergencia"),
    nota: document.getElementById("filtro-nota"),            // v0.9.2: nota mínima (avaliação na área)
    limpar: document.getElementById("filtro-limpar"),
    limpar2: document.getElementById("filtro-limpar-2"),
    ordem: [...document.querySelectorAll(".filtro-ordem [data-ordem]")],
    dica: document.getElementById("filtro-dica"),
    vazia: document.getElementById("lista-filtrada-vazia")
  };
  const DIAS_FILTRO = { semana: [1, 2, 3, 4, 5], fimdesemana: [0, 6] };   // 0 = domingo (componentes/datahora)
  const horasLigadas = () => !!(filtro.horas && filtro.horas.ativo);

  // Dias + horário: precisa de UMA faixa do prestador que tenha o dia pedido E cruze o horário pedido.
  // Cruza = o prestador atende em algum momento entre o início e o fim escolhidos.
  function passaHorario(p) {
    const dias = DIAS_FILTRO[filtro.dias.value] || null;
    const horas = horasLigadas() ? filtro.horas.valor : null;
    if (!dias && !horas) return true;
    return p.faixas.some((f) =>
      (!dias || f.dias.some((d) => dias.includes(d))) &&
      (!horas || (f.inicio < horas.ate && f.fim > horas.de)));       // "HH:MM" compara como texto
  }
  function passaFiltros(p) {
    const nome = semAcento(filtro.nome.value);
    if (nome && !semAcento(p.nome).includes(nome)) return false;
    const local = filtro.local.value;
    if (local === "regiao" && !p.atendeRegiao) return false;
    if (local && local !== "regiao" && (p.distancia == null || p.distancia > Number(local))) return false;  // sem ponto: distância desconhecida
    if (!passaHorario(p)) return false;                                   // sem horário informado: some com Dias/Horário
    if (filtro.emergencia.checked && !p.emergencia) return false;
    const nota = Number(filtro.nota.value) || 0;                          // sem avaliação na área: some com nota mínima
    if (nota && !(p.totalAval > 0 && p.media >= nota)) return false;
    return true;
  }
  const filtrosAtivos = () => [filtro.nome.value.trim(), filtro.local.value, filtro.dias.value, horasLigadas(), filtro.emergencia.checked, filtro.nota.value].filter(Boolean).length;

  function aplicarFiltros() {
    estado.visiveis = ordenar(estado.lista.filter(passaFiltros), estado.cliente.localizacaoAtiva, estado.ordem);
    const ativos = filtrosAtivos();
    filtro.limpar.disabled = !ativos;
    filtro.dica.textContent = ativos ? `Mostrando ${estado.visiveis.length} de ${estado.lista.length}.` : "";
    filtro.vazia.hidden = !(ativos && estado.lista.length && !estado.visiveis.length);
    el.dica.textContent = textoOrdem();
    // O filtro escondeu o prestador marcado? Desmarca (cartão vazio e o mapa volta para o seu ponto)
    const saiu = !!estado.selecionado && !estado.visiveis.some((p) => p.id === estado.selecionado);
    if (saiu) { estado.selecionado = null; renderizarCartao(null); }
    renderizarLista();
    if (estado.mapa) {
      estado.mapa.definirPontos(pontosDoMapa(),
        { aoClicar: aoClicarNoMapa });
      if (estado.selecionado) estado.mapa.selecionar(estado.selecionado);
      else if (saiu) estado.mapa.desmarcar();
    }
    salvarNaUrl();
  }

  // Frase acima da lista: qual é a ordem
  function textoOrdem() {
    const c = estado.cliente;
    if (!c.localizacaoAtiva) return "Em ordem alfabética (sem a sua localização). Toque em um prestador para ver no mapa.";
    const de = c.origem === "gps" ? "da sua localização atual" : "do endereço do seu perfil";
    return `${estado.ordem === "longe" ? "Do mais longe ao mais perto" : "Do mais perto ao mais longe"} (${de}). Toque em um prestador para ver no mapa.`;
  }
  // Botões "Do mais perto" / "Do mais longe"
  function definirOrdem(ordem) {
    estado.ordem = ordem === "longe" ? "longe" : "perto";
    filtro.ordem.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.ordem === estado.ordem)));
  }
  function limparFiltros() {
    filtro.form.reset();                                   // nome, localização, dias e emergência
    if (filtro.horas) filtro.horas.limpar();               // barra volta para 00:00–23:59
  }

  function iniciarFiltros() {
    // Barra de horário (componente datahora). Sem o componente, o resto continua funcionando.
    if (window.SDDataHora && window.SDDataHora.faixaHoras) {
      filtro.horas = window.SDDataHora.faixaHoras(document.getElementById("filtro-horas"), { id: "filtro-horas", aoMudar: aplicarFiltros });
    } else document.querySelector(".filtro-horas").hidden = true;
    let espera = null;
    filtro.nome.addEventListener("input", () => { clearTimeout(espera); espera = setTimeout(aplicarFiltros, 200); });
    [filtro.local, filtro.dias, filtro.emergencia, filtro.nota].forEach((c) => c.addEventListener("change", aplicarFiltros));
    filtro.form.addEventListener("submit", (e) => { e.preventDefault(); aplicarFiltros(); });
    // v0.9.5: "Limpar filtros" também desmarca o prestador (mapa volta para o seu ponto)
    filtro.form.addEventListener("reset", () => setTimeout(() => { if (filtro.horas) filtro.horas.limpar(); desmarcar(); aplicarFiltros(); }, 0));
    filtro.limpar2.addEventListener("click", () => { limparFiltros(); desmarcar(); aplicarFiltros(); filtro.nome.focus(); });
    filtro.ordem.forEach((b) => b.addEventListener("click", () => { definirOrdem(b.dataset.ordem); aplicarFiltros(); }));
  }
  // Sem a localização do cliente: sem distância, sem "atende minha região" e sem ordem por distância
  function atualizarFiltroLocal() {
    const sem = !estado.cliente.localizacaoAtiva;
    filtro.local.disabled = sem;
    if (sem) filtro.local.value = "";
    filtro.local.title = sem ? "Ative a localização no perfil ou use a localização atual" : "";
    filtro.ordem.forEach((b) => {
      b.disabled = sem;
      b.title = sem ? "Sem a sua localização a lista fica em ordem alfabética" : "";
    });
  }
  const suave = () => (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");

  // Guarda a escolha no endereço da página (ao voltar do perfil, tudo continua igual) — US20.
  // Espera um pouco antes de gravar (o Safari limita quantas vezes o endereço pode mudar seguidas).
  const PARAMETROS = ["categoria", "prestador", "nome", "local", "dias", "de", "ate", "emergencia", "nota", "ordem"];
  let esperaUrl = null;
  function salvarNaUrl() {
    clearTimeout(esperaUrl);
    esperaUrl = setTimeout(() => {
      const url = new URL(location.href);
      PARAMETROS.forEach((k) => url.searchParams.delete(k));
      const horas = horasLigadas() ? filtro.horas.valor : null;
      const valores = {
        categoria: estado.categoria, prestador: estado.selecionado,
        nome: filtro.nome.value.trim(), local: filtro.local.value, dias: filtro.dias.value,
        de: horas && horas.de, ate: horas && horas.ate,
        emergencia: filtro.emergencia.checked ? "1" : "", nota: filtro.nota.value, ordem: estado.ordem === "longe" ? "longe" : ""
      };
      Object.entries(valores).forEach(([k, v]) => { if (v) url.searchParams.set(k, v); });
      if (url.href !== location.href) history.replaceState(null, "", url.href);
    }, 300);
  }
  // Lê os filtros do endereço (ao voltar do perfil ou abrir um link salvo)
  function lerFiltrosDaUrl(params) {
    filtro.nome.value = (params.get("nome") || "").slice(0, 60);
    const escolher = (campo, valor) => { if ([...campo.options].some((o) => o.value === valor)) campo.value = valor; };
    escolher(filtro.local, params.get("local") || "");
    escolher(filtro.dias, params.get("dias") || "");
    filtro.emergencia.checked = params.get("emergencia") === "1";
    escolher(filtro.nota, params.get("nota") || "");
    if (filtro.horas) filtro.horas.definir({ de: params.get("de"), ate: params.get("ate") });
    definirOrdem(params.get("ordem"));
  }

  /* ---------- 6. CAIXAS DOS TIPOS DE SERVIÇO ---------- */
  function montarSetores() {
    el.setores.innerHTML = C.categorias.map((c) => `
      <li><button type="button" class="setor" data-categoria="${esc(c.id)}" aria-pressed="false" aria-controls="resultados">
        ${SD.iconeCategoria(c.icone)}<strong>${esc(c.nome)}</strong><span>${esc(c.desc)}</span>
      </button></li>`).join("");
    el.setores.addEventListener("click", (e) => {
      const botao = e.target.closest(".setor");
      if (botao) escolherCategoria(botao.dataset.categoria, { rolar: true });
    });
    // v0.8.5: "Trocar tipo de serviço" abre/fecha a lista de novo
    document.getElementById("btn-trocar-setor").addEventListener("click", () => recolherSetores(!el.setores.hidden));
  }

  // v0.8.5: recolhe a lista depois da escolha (fica o tipo escolhido + "Trocar tipo de serviço")
  function recolherSetores(recolher) {
    const caixa = document.getElementById("setor-escolhido"), botao = document.getElementById("btn-trocar-setor");
    const categoria = C.categorias.find((c) => c.id === estado.categoria);
    if (!categoria) { caixa.hidden = true; el.setores.hidden = false; return; }
    document.getElementById("setor-chip").innerHTML = `${SD.iconeCategoria(categoria.icone)}<span><span class="visualmente-oculto">Tipo escolhido: </span>${esc(categoria.nome)}</span>`;
    caixa.hidden = false;
    el.setores.hidden = recolher;
    botao.setAttribute("aria-expanded", String(!recolher));
    botao.textContent = recolher ? "Trocar tipo de serviço" : "Fechar lista de tipos";
    if (!recolher) { const atual = el.setores.querySelector('.setor[aria-pressed="true"]'); if (atual) atual.focus(); }
  }

  async function escolherCategoria(id, { rolar = false, prestador = null } = {}) {
    const categoria = C.categorias.find((c) => c.id === id);
    if (!categoria) return;
    estado.categoria = id;
    estado.selecionado = null;
    el.setores.querySelectorAll(".setor").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.categoria === id)));
    recolherSetores(true);

    // v0.9.0: a área abre na hora com "Carregando prestadores…" (antes a tela ficava parada)
    el.resultados.setAttribute("aria-busy", "true");
    el.titulo.textContent = categoria.nome;
    el.dica.textContent = "Carregando prestadores…";
    el.lista.innerHTML = "";
    el.vazia.hidden = true;
    filtro.vazia.hidden = true;
    filtro.dica.textContent = "";
    el.vaziaTexto.textContent = TEXTO_LISTA_VAZIA;           // volta ao texto normal (depois de um erro)
    el.vaziaSaidas.hidden = false;
    saidasListaVazia(id);
    renderizarCartao(null);
    if (el.resultados.hidden) {
      el.resultados.hidden = false;
      el.resultados.classList.remove("abrindo");
      void el.resultados.offsetWidth;                         // reinicia a animação de "descer"
      el.resultados.classList.add("abrindo");
    }
    if (rolar) {
      el.resultados.scrollIntoView({ behavior: suave(), block: "start" });
      el.titulo.focus({ preventScroll: true });
    }
    prepararMapa().catch(() => {});                          // v0.9.5: o mapa abre JUNTO com a leitura dos prestadores

    // v0.9.2: prestadores e avaliações da área ao mesmo tempo (a nota entra na lista e no filtro)
    const [lista, notas] = await Promise.all([
      buscarPrestadores(id, estado.cliente).catch(() => null),
      lerNotas(id)
    ]);
    if (estado.categoria !== id) return;                     // trocou de tipo enquanto carregava
    if (!lista) { estado.lista = []; el.vaziaTexto.textContent = "Não foi possível carregar a lista agora. Confira a internet e tente de novo."; el.vaziaSaidas.hidden = true; }
    else estado.lista = lista;
    estado.comNotas = !!notas;
    estado.lista.forEach((p) => { const r = notas && notas.get(p.id); p.media = r ? r.media : 0; p.totalAval = r ? r.total : 0; });
    filtro.nota.disabled = !notas;
    filtro.nota.title = notas ? "" : "Não foi possível carregar as avaliações agora";
    if (!notas) filtro.nota.value = "";
    el.resultados.removeAttribute("aria-busy");
    const n = estado.lista.length;
    el.titulo.textContent = `${categoria.nome} · ${n} ${n === 1 ? "prestador" : "prestadores"}`;
    aplicarFiltros();

    await atualizarMapa();
    if (prestador && estado.visiveis.some((p) => p.id === prestador)) selecionar(prestador, { rolar: false });
    salvarNaUrl();
  }

  /* ---------- 7. LISTA DE PRESTADORES ---------- */
  const iniciais = SD.iniciais;
  const logo = (p, classe) => p.logo
    ? `<img class="${classe}" src="${esc(p.logo)}" alt="" width="56" height="56" loading="lazy">`
    : `<span class="${classe}" aria-hidden="true">${esc(iniciais(p.nome))}</span>`;
  const atributoDestaque = (p) => (SD.ehDestaque(p) ? ` data-tag="${esc(C.destaque.tag)}"` : "");
  // v0.9.0: "Atende sua região" (raio de atendimento ou cidade atendida) — etiqueta no cartão
  const etiquetaRegiao = (p) => (p.atendeRegiao ? '<span class="tag-regiao">Atende sua região</span>' : "");
  // v0.9.4: selo "Verificado" dado pelo adm (firebase.js põe a tag "verificado")
  const ehVerificado = (p) => Array.isArray(p.tags) && p.tags.includes("verificado");

  /* ---------- 7a. SELOS EM ÍCONE (v0.9.5) ← MUDE AQUI os nomes ----------
     Canto superior direito do bloco: ✓ verde = Verificado · P vermelho = Destaque.
     O nome aparece ao passar o mouse (computador) ou ao tocar (celular). Visual: base.css, seção 7. */
  const SELOS = {
    verificado: { nome: "Verificado", icone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="selo-fundo" d="M12 2.8A4.37 4.37 0 0 1 18.51 5.49A4.37 4.37 0 0 1 21.2 12A4.37 4.37 0 0 1 18.51 18.51A4.37 4.37 0 0 1 12 21.2A4.37 4.37 0 0 1 5.49 18.51A4.37 4.37 0 0 1 2.8 12A4.37 4.37 0 0 1 5.49 5.49A4.37 4.37 0 0 1 12 2.8Z"/><path class="selo-check" d="M8.2 12.3l2.6 2.6 5-5.4"/></svg>' },
    destaque:   { nome: C.destaque.rotulo, icone: '<span aria-hidden="true">P</span>' }
  };
  const selosDe = (p) => [ehVerificado(p) && "verificado", SD.ehDestaque(p) && "destaque"].filter(Boolean);
  // Ícones (fora do botão do bloco, para tocar no selo não marcar o prestador). Escondidos do leitor de tela:
  // o nome dos selos já vai no texto do bloco (textoSelos).
  const selosHtml = (p) => {
    const lista = selosDe(p);
    return lista.length ? `<span class="selos" aria-hidden="true">${lista.map((k) =>
      `<button type="button" class="selo selo-${k}" tabindex="-1" data-selo="${k}">${SELOS[k].icone}<span class="selo-dica">${esc(SELOS[k].nome)}</span></button>`).join("")}</span>` : "";
  };
  const textoSelos = (p) => {
    const lista = selosDe(p);
    return lista.length ? `<span class="visualmente-oculto">. ${lista.map((k) => esc(SELOS[k].nome)).join(". ")}.</span>` : "";
  };
  // Toque no selo (celular): mostra o nome por alguns segundos. Tocar fora fecha.
  const SELO_ABERTO_MS = 2500;
  let seloTimer = null;
  function fecharSelos() { document.querySelectorAll(".selo[data-aberto]").forEach((b) => b.removeAttribute("data-aberto")); }
  document.addEventListener("click", (e) => {
    const selo = e.target.closest(".selo");
    if (!selo) return;
    const aberto = selo.hasAttribute("data-aberto");
    fecharSelos();
    clearTimeout(seloTimer);
    if (!aberto) { selo.setAttribute("data-aberto", ""); seloTimer = setTimeout(fecharSelos, SELO_ABERTO_MS); }
  });
  document.addEventListener("pointerdown", (e) => { if (!e.target.closest(".selo")) fecharSelos(); });

  // v0.9.2: nota na área escolhida ("★ 4,5 (2)") ou "Sem avaliações" — v0.9.5: na mesma linha do bairro
  function notaLista(p) {
    if (!estado.comNotas) return "";
    if (!p.totalAval) return '<span class="item-nota item-nota-sem">Sem avaliações</span>';
    const qtd = `${p.totalAval} ${p.totalAval === 1 ? "avaliação" : "avaliações"}`;
    return `<span class="item-nota"><span aria-hidden="true"><span class="nota-estrela">★</span> ${numeroNota(p.media)} (${p.totalAval})</span><span class="visualmente-oculto">Nota ${numeroNota(p.media)} de 5, ${qtd}</span></span>`;
  }
  // Linha de informações do bloco: bairro · km · nota · Atende sua região
  function infoLista(p) {
    // Mesma cidade do cliente: mostra só o bairro (a cidade fica implícita)
    const mesmaCidade = !!estado.cliente.cidade && !!p.bairroNome && semAcento(estado.cliente.cidade) === semAcento(p.cidade);
    const partes = [
      esc(mesmaCidade ? p.bairroNome : p.bairro),
      p.distancia != null ? km(p.distancia) : "",
      p.semPonto ? "sem localização no mapa" : "",
      notaLista(p),
      p.atendeRegiao ? '<span class="item-regiao">Atende sua região</span>' : ""
    ].filter(Boolean);
    return partes.join(" · ");
  }
  function notaCartao(p) {
    if (!estado.comNotas) return "";
    const area = (C.categorias.find((c) => c.id === estado.categoria) || {}).nome || "esta área";
    if (!p.totalAval) return `<p class="cartao-nota">Ainda sem avaliações em ${esc(area)}.</p>`;
    return `<p class="cartao-nota">Avaliação em ${esc(area)}: <strong><span class="nota-estrela" aria-hidden="true">★</span> ${numeroNota(p.media)}</strong> de 5 (${p.totalAval} ${p.totalAval === 1 ? "avaliação" : "avaliações"})</p>`;
  }

  function renderizarLista() {
    const leg = document.getElementById("legenda-destaque");                 // legenda só quando há destaque na lista
    if (leg) leg.hidden = !estado.visiveis.some((p) => SD.ehDestaque(p));
    el.vazia.hidden = estado.lista.length > 0;
    el.lista.innerHTML = estado.visiveis.map((p) => `
      <li${selosDe(p).length ? ' class="com-selos"' : ""}><button type="button" class="item-prestador" data-id="${esc(p.id)}" aria-pressed="${p.id === estado.selecionado}"${atributoDestaque(p)}>
        ${logo(p, "item-logo")}
        <span class="item-texto">
          <strong class="item-nome">${esc(p.nome)}</strong>
          <span class="item-local">${infoLista(p)}</span>
          ${textoSelos(p)}
        </span>
      </button>${selosHtml(p)}</li>`).join("");
  }
  // v0.9.5: 1º clique marca · 2º clique no mesmo desmarca
  el.lista.addEventListener("click", (e) => {
    const botao = e.target.closest(".item-prestador");
    if (!botao) return;
    if (botao.dataset.id === estado.selecionado) desmarcar();
    else selecionar(botao.dataset.id, { rolar: true });
  });

  // v0.9.5: tira a seleção — cartão volta a "Selecione…" e o mapa volta para o seu ponto
  function desmarcar() {
    if (!estado.selecionado) return;
    estado.selecionado = null;
    el.lista.querySelectorAll(".item-prestador").forEach((b) => b.setAttribute("aria-pressed", "false"));
    renderizarCartao(null);
    if (estado.mapa) estado.mapa.desmarcar();
    salvarNaUrl();
  }

  function selecionar(id, { rolar = false } = {}) {
    const p = estado.lista.find((x) => x.id === id);
    if (!p) return;
    estado.selecionado = id;
    el.lista.querySelectorAll(".item-prestador").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.id === id)));
    if (estado.mapa) estado.mapa.selecionar(id);
    renderizarCartao(p);
    salvarNaUrl();
    // Celular/tablet: o mapa fica abaixo da lista, então desce até ele
    if (rolar && !window.matchMedia(CONFIG.larguraComputador).matches) {
      el.colunaMapa.scrollIntoView({ behavior: suave(), block: "start" });
    }
  }

  /* ---------- 8. CARTÃO (abaixo do mapa) ---------- */
  function renderizarCartao(p) {
    if (!p) {
      el.cartao.removeAttribute("data-tag");
      el.cartao.classList.remove("com-selos");
      el.cartao.innerHTML = '<p class="cartao-vazio">Selecione um prestador na lista para ver os detalhes.</p>';
      return;
    }
    const visiveis = p.servicos.slice(0, CONFIG.maxServicosCartao);
    const resto = p.servicos.length - visiveis.length;
    const perfil = `${SD.urlPagina("perfilPrestador")}?visao=cliente&id=${encodeURIComponent(p.id)}`;
    const perfilUrl = `${perfil}&categoria=${encodeURIComponent(estado.categoria || "")}`;
    // v0.8.0: WhatsApp com aviso de cobrança + registro; sem contatos à mostra → "Pedir contato"
    const whatsapp = p.whatsapp
      ? `<a class="btn btn-whatsapp" id="cartao-whatsapp" href="https://wa.me/55${esc(p.whatsapp.replace(/\D/g, ""))}?text=${encodeURIComponent(CONFIG.mensagemWhatsApp)}" target="_blank" rel="noopener noreferrer">${SD.icones.whatsapp}<span>WhatsApp<span class="visualmente-oculto"> de ${esc(p.nome)} (abre em nova aba)</span></span></a>`
      : `<button type="button" class="btn btn-pedir-contato" id="cartao-pedir-contato">${SD.icones.whatsapp}<span>Pedir contato<span class="visualmente-oculto"> a ${esc(p.nome)}</span></span></button>`;
    const visita = p.cobraVisita === true ? `Visita técnica: ${Number(p.valorVisita).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}`
      : p.cobraVisita === false ? "Não cobra visita técnica" : "Visita técnica: não informado";

    SD.ehDestaque(p) ? el.cartao.setAttribute("data-tag", C.destaque.tag) : el.cartao.removeAttribute("data-tag");
    el.cartao.classList.toggle("com-selos", selosDe(p).length > 0);
    el.cartao.innerHTML = `
      ${selosHtml(p)}
      <div class="cartao-topo">
        ${logo(p, "cartao-logo")}
        <div>
          <h3 class="cartao-nome">${esc(p.nome)}${textoSelos(p)}</h3>
          ${p.atendeRegiao ? `<span class="item-etiquetas">${etiquetaRegiao(p)}</span>` : ""}
        </div>
      </div>
      <h4 class="cartao-rotulo">Serviços</h4>
      <ul class="cartao-servicos">
        ${visiveis.map((s) => `<li>${esc(s)}</li>`).join("")}
        ${resto > 0 ? `<li class="cartao-mais" title="${esc(p.servicos.slice(CONFIG.maxServicosCartao).join(", "))}">+${resto}<span class="visualmente-oculto"> serviços: ${esc(p.servicos.slice(CONFIG.maxServicosCartao).join(", "))}</span></li>` : ""}
      </ul>
      ${notaCartao(p)}
      <p class="cartao-visita">${esc(visita)}</p>
      ${SD.textoResposta(p.resposta) ? `<p class="cartao-visita cartao-resposta">${esc(SD.textoResposta(p.resposta))}</p>` : ""}
      ${p.semPonto ? '<p class="nota cartao-aviso cartao-sem-ponto">Este prestador não mostra a localização no mapa.</p>' : ""}
      ${p.secundarias ? `<p class="nota cartao-aviso">${esc(C.avisoSecundarias)}</p>` : ""}
      <div class="cartao-acoes">
        ${whatsapp}
        <a class="btn btn-principal btn-orcamento" href="${esc(perfilUrl)}">Ver perfil<span class="visualmente-oculto"> de ${esc(p.nome)}</span></a>
      </div>
      <div class="cartao-denunciar"></div>`;
    ligarContato(p);
    // v0.9.6: Denunciar (só clientes; o adm resolve na aba Indicadores)
    const lugar = el.cartao.querySelector(".cartao-denunciar");
    if (window.SDDenunciar && /^cliente/.test(SD.tipoUsuario())) lugar.append(window.SDDenunciar.botao({ alvoTipo: "prestador", alvoId: p.id, alvoNome: p.nome }));
    else lugar.remove();
  }

  /* ---------- 8b. CONTATO (v0.8.0): aviso de cobrança + registro (componentes/pedidos) ---------- */
  function ligarContato(p) {
    const categoria = C.categorias.find((c) => c.id === estado.categoria);
    const dados = {
      prestador: { id: p.id, nome: p.nome, cobraVisita: p.cobraVisita, valorVisita: p.valorVisita, secundarias: p.secundarias },
      categoria: estado.categoria, servicoNome: categoria ? categoria.nome : "Serviço"
    };
    const zap = document.getElementById("cartao-whatsapp");
    if (zap) zap.addEventListener("click", (e) => {
      if (!window.SDPedidos) return;                                     // módulo ainda não carregou: link normal
      window.SDPedidos.chamarWhatsApp(e, { ...dados, link: zap.href });
    });
    const pedir = document.getElementById("cartao-pedir-contato");
    if (pedir) pedir.addEventListener("click", () => {
      if (!window.SDPedidos) return;                                     // ainda carregando
      window.SDPedidos.pedirContato(dados);
    });
  }

  /* ---------- 9. MAPA ---------- */
  // Só quem tem ponto vai para o mapa (Localização desligada = só na lista)
  const pontosDoMapa = () => estado.visiveis.filter((p) => !p.semPonto)
    .map((p) => ({ id: p.id, nome: p.nome, lat: p.lat, lng: p.lng, destaque: SD.ehDestaque(p) }));
  function aoClicarNoMapa(id) {
    if (id === estado.selecionado) { desmarcar(); return; }           // v0.9.5: 2º clique no ponto desmarca
    selecionar(id);
    const botao = el.lista.querySelector(`.item-prestador[data-id="${CSS.escape(id)}"]`);
    if (botao) botao.scrollIntoView({ behavior: suave(), block: "nearest" });
  }
  function avisoMapa(texto) {
    el.mapaAviso.textContent = texto;
    el.mapaAviso.hidden = !texto;
  }

  // v0.9.5: cria o mapa assim que a área de resultados aparece (antes: só depois da lista chegar).
  // A biblioteca já começou a baixar ao abrir a página (SDMapa.preparar, seção 11).
  function prepararMapa() {
    if (!window.SDMapa) return Promise.reject(new Error("sem-mapa"));
    if (!estado.mapaPromessa) {
      const centro = estado.cliente.localizacaoAtiva ? estado.cliente : C.mapa.centroPadrao;
      estado.mapaPromessa = SDMapa.criar(el.mapa, {
        centro,
        aoFalhar: () => avisoMapa("Não foi possível carregar o desenho do mapa agora. A lista continua funcionando.")
      });
      estado.mapaPromessa.catch(() => { estado.mapaPromessa = null; });   // tenta de novo na próxima escolha
    }
    return estado.mapaPromessa;
  }

  async function atualizarMapa() {
    if (!window.SDMapa) { avisoMapa("O mapa não está disponível. A lista continua funcionando."); return; }
    try {
      estado.mapa = await prepararMapa();
      avisoMapa("");
      estado.mapa.redimensionar();
      estado.mapa.marcarUsuario(estado.cliente.localizacaoAtiva ? estado.cliente : null);
      estado.mapa.definirPontos(
        pontosDoMapa(),
        { aoClicar: aoClicarNoMapa }
      );
      estado.mapa.ajustarVisao();
    } catch (erro) {
      estado.mapaPromessa = null;   // tenta de novo na próxima escolha
      console.warn("[S.D] Mapa:", erro && erro.message ? erro.message : erro);
      avisoMapa("Não foi possível carregar o mapa agora. A lista continua funcionando.");
    }
  }

  /* ---------- 10. LOCALIZAÇÃO DO CLIENTE (perfil ou GPS) ---------- */
  function mostrarAvisoLocal() {
    const c = estado.cliente;
    el.aviso.hidden = c.localizacaoAtiva;
    if (c.localizacaoAtiva) return;
    el.avisoTexto.textContent = c.motivo === "sem-ponto"
      ? "Ainda não encontramos o ponto do seu endereço no mapa. Confira o CEP e o número no perfil ou use a localização atual."
      : "Sua localização está desativada no perfil. A lista aparece em ordem alfabética, sem distância.";
    el.linkAtivar.href = SD.urlPerfil();
  }
  // GPS do aparelho: pede permissão; vale só nesta página (não é salvo)
  function usarGps() {
    if (!("geolocation" in navigator)) { el.gpsMsg.textContent = "Este aparelho não informa a localização."; return; }
    el.gps.disabled = true;
    el.gpsMsg.textContent = "Procurando sua localização…";
    navigator.geolocation.getCurrentPosition(async (pos) => {
      estado.cliente = { localizacaoAtiva: true, lat: pos.coords.latitude, lng: pos.coords.longitude, origem: "gps" };
      el.gps.disabled = false;
      el.gpsMsg.textContent = "Usando sua localização atual (não fica salva).";
      mostrarAvisoLocal();
      atualizarFiltroLocal();
      if (estado.mapa) estado.mapa.marcarUsuario(estado.cliente);
      if (estado.categoria) await escolherCategoria(estado.categoria, { prestador: estado.selecionado });
    }, (erro) => {
      el.gps.disabled = false;
      el.gpsMsg.textContent = erro.code === 1
        ? "Permissão negada. Para usar, libere a localização deste site no navegador."
        : "Não foi possível obter a localização agora. Tente de novo.";
    }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 });
  }

  /* ---------- 11. INÍCIO ---------- */
  async function iniciar() {
    if (window.SDMapa && SDMapa.preparar) SDMapa.preparar();   // v0.9.5: baixa o mapa já (em paralelo com o Firebase)
    montarSetores();
    el.gps.addEventListener("click", usarGps);
    iniciarFiltros();
    // Filtros guardados no endereço (voltando do perfil do prestador) — US20
    const params = new URLSearchParams(location.search);
    lerFiltrosDaUrl(params);
    if (C.categorias.some((c) => c.id === params.get("categoria"))) anteciparLeitura(params.get("categoria"));   // v0.9.5
    estado.cliente = await lerCliente();
    mostrarAvisoLocal();
    atualizarFiltroLocal();
    // Chegou com um tipo escolhido (Home ou voltando do perfil do prestador)
    const categoria = params.get("categoria");
    if (categoria) escolherCategoria(categoria, { prestador: params.get("prestador") });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();

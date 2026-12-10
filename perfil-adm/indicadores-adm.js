/* =====================================================================
   S.D — ABA "INDICADORES" DO ADM (perfil-adm/indicadores-adm.js) · v0.9.6
   Painel para ver se a S.D funciona: gráficos, tabelas e números REAIS do banco.
     1. Período (4 / 8 / 12 / 26 semanas) + "Atualizar dados".
     2. Números do período (contas, prestadores na busca, pedidos, resposta, fechados, realizados).
     3. Funil: contatos → orçamentos → fechados → realizados → avaliados.
     4. Por semana: linhas (contatos, orçamentos, fechados) + tabela + CSV.
     5. Novas contas por semana: colunas (clientes e prestadores).
     6. Por tipo de serviço e por prestador (tempo de resposta, nota).
        "Publicar tempo de resposta na busca" grava a mediana de cada prestador (precisa das regras novas).
     7. Denúncias (precisa das regras novas): ver, marcar Resolvida ou Descartada.
     8. Resumo para divulgar (só números reais) — copiar.
   Dados: firebase/indicadores.js e firebase/denuncias.js (baixados só quando a aba abre).
   Gráficos desenhados à mão (SVG), sem biblioteca: o site continua leve.
   Cores: 1 série = vinho da marca; 2 ou 3 séries = azul, laranja e verde-água
   (testadas para daltonismo, claro e escuro). Cada gráfico tem legenda e tabela.
   ===================================================================== */
(function () {
  "use strict";
  const SD = window.SD, U = window.SDUtil;
  const raiz = document.getElementById("adm-indicadores");
  if (!raiz || !SD) return;
  const esc = SD.esc;

  /* ---------- 1. CONFIGURAÇÃO ← MUDE AQUI ---------- */
  const PERIODOS = { 4: "Últimas 4 semanas", 8: "Últimas 8 semanas", 12: "Últimas 12 semanas", 26: "Últimas 26 semanas" };
  const PERIODO_PADRAO = 12;
  const DIAS_RESPOSTA = 180;                     // tempo de resposta publicado: respostas dos últimos 180 dias
  const MAX_PRESTADORES = 50;                    // linhas da tabela "Por prestador"
  const FECHADOS = ["escolhido", "concluido", "prestado"];
  const NOMES_SITUACAO = { aberta: "Aberta", resolvida: "Resolvida", descartada: "Descartada" };

  /* ---------- 2. APOIO ---------- */
  const DIA = 864e5;
  const ms = (t) => (t && typeof t.toMillis === "function" ? t.toMillis() : typeof t === "number" ? t : t && t.seconds ? t.seconds * 1000 : 0);
  const num = (n) => Number(n || 0).toLocaleString("pt-BR");
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const diaMes = (m) => new Date(m).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
  const mediana = (l) => { if (!l.length) return null; const s = [...l].sort((a, b) => a - b), k = Math.floor(s.length / 2); return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };
  const horasResposta = (o) => { const a = ms(o.contatoEm), b = ms(o.respondidoEm); return a && b && b >= a ? (b - a) / 36e5 : null; };
  const nomeCategoria = (id) => { const c = SD.config.categorias.find((x) => x.id === id); return c ? c.nome : id || "Sem tipo"; };
  const atualizarAltura = () => { if (window.SDPerfil && window.SDPerfil.atualizarAltura) window.SDPerfil.atualizarAltura(); };
  const mostrar = (tipo, texto) => { const m = raiz.querySelector("#ind-msg"); if (m) U.mostrarMensagem(m, tipo, texto); };
  const modulo = (arq) => import(new URL(SD.caminho(arq), location.href).href);

  // Segunda-feira 00:00 de cada semana (a última é a semana atual)
  function inicioSemana(m) { const d = new Date(m); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); }
  function semanas(n) {
    const base = new Date(inicioSemana(Date.now()));
    return Array.from({ length: n }, (_, i) => { const d = new Date(base); d.setDate(d.getDate() - 7 * (n - 1 - i)); return d.getTime(); });
  }
  const indiceSemana = (m, inicios) => { for (let i = inicios.length - 1; i >= 0; i--) if (m >= inicios[i]) return i; return -1; };

  /* ---------- 3. ESTADO ---------- */
  let dados = null, calc = null, carregando = false, lidoEm = 0, larguraFeita = 0;
  const estado = { periodo: PERIODO_PADRAO, denuncias: null, erroDenuncias: "" };

  /* ---------- 4. CÁLCULOS (tudo na tela, sem ler de novo) ---------- */
  function calcular() {
    const inicios = semanas(estado.periodo), desde = inicios[0], n = inicios.length;
    const usuarios = dados.usuarios.filter((u) => u.tipo && u.tipo !== "adm");
    const naBusca = dados.vitrine.filter((v) => v.suspenso !== true);
    const avaliados = new Set();
    dados.feitas.forEach((f) => Object.values((f && f.itens) || {}).forEach((id) => avaliados.add(id)));
    const zeros = () => Array(n).fill(0);
    const S = { contatos: zeros(), orcados: zeros(), fechados: zeros(), realizados: zeros(), avaliados: zeros(), respondidos: zeros(),
      pedidos: zeros(), novosClientes: zeros(), novosPrestadores: zeros() };
    const pedidosVistos = new Set();
    const doPeriodo = dados.orcamentos.filter((o) => ms(o.contatoEm) >= desde);
    // Cada contato entra na semana em que o cliente chamou (o que aconteceu depois com ele conta nessa semana)
    doPeriodo.forEach((o) => {
      const i = indiceSemana(ms(o.contatoEm), inicios);
      if (i < 0) return;
      S.contatos[i]++;
      if (!pedidosVistos.has(o.pedidoId)) { pedidosVistos.add(o.pedidoId); S.pedidos[i]++; }
      if (o.orcamento) S.orcados[i]++;
      if (ms(o.respondidoEm)) S.respondidos[i]++;
      if (FECHADOS.includes(o.situacao)) S.fechados[i]++;
      if (o.situacao === "prestado") S.realizados[i]++;
      if (avaliados.has(o.id)) S.avaliados[i]++;
    });
    usuarios.forEach((u) => {
      const m = ms(u.criadoEm);
      if (m < desde) return;
      const i = indiceSemana(m, inicios);
      if (i < 0) return;
      if (u.tipo === "prestador") S.novosPrestadores[i]++; else S.novosClientes[i]++;
    });
    const soma = (l) => l.reduce((a, b) => a + b, 0);
    const T = Object.fromEntries(Object.entries(S).map(([k, l]) => [k, soma(l)]));
    const tempos = doPeriodo.map(horasResposta).filter((h) => h !== null);

    // Por tipo de serviço
    const porCategoria = SD.config.categorias.map((c) => {
      const l = doPeriodo.filter((o) => o.categoria === c.id);
      return { id: c.id, nome: c.nome, prestadores: naBusca.filter((v) => (v.categorias || []).includes(c.id)).length,
        contatos: l.length, orcados: l.filter((o) => o.orcamento).length, fechados: l.filter((o) => FECHADOS.includes(o.situacao)).length,
        respondidos: l.filter((o) => ms(o.respondidoEm)).length };
    }).sort((a, b) => b.contatos - a.contatos || b.prestadores - a.prestadores);

    // Por prestador (período) + tempo de resposta para publicar (últimos 180 dias)
    const notas = new Map();
    dados.avaliacoes.forEach((a) => { const r = notas.get(a.prestadorUid) || { soma: 0, total: 0 }; r.soma += Number(a.estrelas) || 0; r.total++; notas.set(a.prestadorUid, r); });
    const vit = new Map(dados.vitrine.map((v) => [v.id, v]));
    const porPrestador = new Map();
    doPeriodo.forEach((o) => {
      const p = porPrestador.get(o.prestadorUid) || { uid: o.prestadorUid, nome: o.prestadorNome || (vit.get(o.prestadorUid) || {}).nome || "Prestador",
        contatos: 0, respondidos: 0, horas: [], fechados: 0, realizados: 0 };
      p.contatos++;
      if (ms(o.respondidoEm)) p.respondidos++;
      const h = horasResposta(o); if (h !== null) p.horas.push(h);
      if (FECHADOS.includes(o.situacao)) p.fechados++;
      if (o.situacao === "prestado") p.realizados++;
      porPrestador.set(o.prestadorUid, p);
    });
    const prestadores = [...porPrestador.values()].map((p) => {
      const r = notas.get(p.uid), v = vit.get(p.uid);
      return { ...p, mediana: mediana(p.horas), nota: r ? r.soma / r.total : null, avaliacoes: r ? r.total : 0,
        publicado: v && v.resposta ? v.resposta : null, naBusca: !!v };
    }).sort((a, b) => b.contatos - a.contatos || a.nome.localeCompare(b.nome));
    const limite = Date.now() - DIAS_RESPOSTA * DIA, paraPublicar = new Map();
    dados.orcamentos.forEach((o) => {
      const h = horasResposta(o);
      if (h === null || ms(o.respondidoEm) < limite || !vit.has(o.prestadorUid)) return;
      if (!paraPublicar.has(o.prestadorUid)) paraPublicar.set(o.prestadorUid, []);
      paraPublicar.get(o.prestadorUid).push(h);
    });
    const publicar = [...paraPublicar.entries()].filter(([, l]) => l.length >= SD.RESPOSTA_MINIMO)
      .map(([uid, l]) => ({ uid, horas: mediana(l), total: l.length }));

    const notasTodas = dados.avaliacoes.map((a) => Number(a.estrelas) || 0).filter(Boolean);
    return {
      inicios, rotulos: inicios.map(diaMes), S, T, tempos, porCategoria, prestadores, publicar,
      contas: usuarios.length, clientes: usuarios.filter((u) => u.tipo !== "prestador").length, prestadoresTotal: usuarios.filter((u) => u.tipo === "prestador").length,
      naBusca: naBusca.length, ativos: usuarios.filter((u) => ms(u.ultimoAcesso) >= desde).length,
      notaMedia: notasTodas.length ? notasTodas.reduce((a, b) => a + b, 0) / notasTodas.length : null, totalAvaliacoes: notasTodas.length
    };
  }

  /* ---------- 5. GRÁFICOS (SVG à mão, no tamanho real do espaço: o texto não encolhe no celular) ---------- */
  const NS = "http://www.w3.org/2000/svg";
  function el(nome, atributos = {}, pai) {
    const e = document.createElementNS(NS, nome);
    Object.entries(atributos).forEach(([k, v]) => e.setAttribute(k, v));
    if (pai) pai.append(e);
    return e;
  }
  // Máximo "redondo" do eixo e 4 marcas (0, ¼, ½, ¾, máx)
  function eixo(maior) {
    if (maior <= 4) return { max: 4, marcas: [0, 1, 2, 3, 4] };
    const bruto = maior / 4, p = Math.pow(10, Math.floor(Math.log10(bruto))), passo = [1, 2, 2.5, 5, 10].map((x) => x * p).find((x) => x >= bruto);
    const max = passo * 4;
    return { max, marcas: [0, 1, 2, 3, 4].map((i) => i * passo) };
  }
  const passoRotulos = (n, largura) => Math.max(1, Math.ceil((n * 46) / Math.max(largura, 1)));

  // Dica (tooltip): valor primeiro, nome depois; tudo por textContent (nomes vêm do banco)
  function dica(caixa) {
    let d = caixa.querySelector(".ind-dica");
    if (!d) { d = document.createElement("div"); d.className = "ind-dica"; d.setAttribute("aria-hidden", "true"); d.hidden = true; caixa.append(d); }
    return {
      mostrar(titulo, linhas, x, y) {
        d.replaceChildren();
        const t = document.createElement("p"); t.className = "ind-dica-titulo"; t.textContent = titulo; d.append(t);
        linhas.forEach((l) => {
          const p = document.createElement("p"); p.className = "ind-dica-linha";
          if (l.cls) { const k = document.createElement("span"); k.className = `ind-chave ind-chave-${l.forma || "linha"} ${l.cls}`; p.append(k); }
          const v = document.createElement("strong"); v.textContent = l.valor; p.append(v, document.createTextNode(" " + l.nome));
          d.append(p);
        });
        d.hidden = false;
        const L = caixa.clientWidth, w = d.offsetWidth;
        d.style.left = Math.min(Math.max(4, x - w / 2), L - w - 4) + "px";
        d.style.top = Math.max(0, y - d.offsetHeight - 10) + "px";
      },
      esconder() { d.hidden = true; }
    };
  }

  function legenda(series, forma) {
    return `<ul class="ind-legenda" aria-label="Legenda">${series.map((s) =>
      `<li><span class="ind-chave ind-chave-${forma} ${s.cls}" aria-hidden="true"></span>${esc(s.nome)}</li>`).join("")}</ul>`;
  }

  // Linhas: várias séries no tempo, com linha que segue o mouse e dica com todas as séries
  function graficoLinhas(caixa, { rotulos, series, titulo }) {
    caixa.innerHTML = legenda(series, "linha") + '<div class="ind-grafico"></div>';
    const area = caixa.querySelector(".ind-grafico");
    const L = Math.max(260, area.clientWidth), A = 230, n = rotulos.length;
    const { max, marcas } = eixo(Math.max(1, ...series.flatMap((s) => s.valores)));
    // Nomes no fim das linhas só se ficarem separados (senão a legenda e a dica bastam)
    const m0 = { t: 12, b: 28, l: 40 }, hh = A - m0.t - m0.b;
    const yFim = series.map((s) => m0.t + hh - (s.valores[n - 1] / max) * hh).sort((a, b) => a - b);
    const nomesNoFim = L >= 420 && yFim.every((y, i) => i === 0 || y - yFim[i - 1] >= 15);
    const m = { ...m0, r: nomesNoFim ? 104 : 14 }, w = L - m.l - m.r;
    const x = (i) => m.l + (n === 1 ? w / 2 : (i * w) / (n - 1)), y = (v) => m.t + hh - (v / max) * hh;
    const svg = el("svg", { width: L, height: A, viewBox: `0 0 ${L} ${A}`, role: "img", "aria-label": titulo + ". Valores na tabela abaixo." }, area);
    marcas.forEach((v) => {
      el("line", { x1: m.l, x2: L - m.r, y1: y(v), y2: y(v), class: v === 0 ? "ind-base" : "ind-grade" }, svg);
      el("text", { x: m.l - 8, y: y(v) + 4, class: "ind-eixo", "text-anchor": "end" }, svg).textContent = num(v);
    });
    const passo = passoRotulos(n, w);
    rotulos.forEach((r, i) => { if ((n - 1 - i) % passo === 0) el("text", { x: x(i), y: A - 8, class: "ind-eixo", "text-anchor": "middle" }, svg).textContent = r; });
    const cruz = el("line", { x1: 0, x2: 0, y1: m.t, y2: m.t + hh, class: "ind-cruz", visibility: "hidden" }, svg);
    series.forEach((s) => {
      el("path", { d: s.valores.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(""), class: `ind-linha ${s.cls}` }, svg);
      el("circle", { cx: x(n - 1), cy: y(s.valores[n - 1]), r: 4, class: `ind-ponto ${s.cls}` }, svg);
      if (nomesNoFim) el("text", { x: x(n - 1) + 10, y: y(s.valores[n - 1]) + 4, class: "ind-rotulo" }, svg).textContent = `${num(s.valores[n - 1])} ${s.nomeCurto || s.nome}`;
    });
    const pontos = series.map((s) => el("circle", { r: 4, class: `ind-ponto ${s.cls}`, visibility: "hidden" }, svg));
    const tip = dica(area);
    // Alvos de toque/mouse/teclado: 1 faixa por semana (maior que a linha)
    rotulos.forEach((r, i) => {
      const x0 = i === 0 ? m.l - 8 : (x(i - 1) + x(i)) / 2, x1 = i === n - 1 ? L - m.r + 8 : (x(i) + x(i + 1)) / 2;
      const alvo = el("rect", { x: x0, y: m.t, width: Math.max(1, x1 - x0), height: hh, class: "ind-alvo", tabindex: 0, role: "img",
        "aria-label": `Semana de ${r}: ` + series.map((s) => `${num(s.valores[i])} ${s.nome.toLowerCase()}`).join(", ") }, svg);
      const ver = () => {
        cruz.setAttribute("x1", x(i)); cruz.setAttribute("x2", x(i)); cruz.setAttribute("visibility", "visible");
        series.forEach((s, k) => { pontos[k].setAttribute("cx", x(i)); pontos[k].setAttribute("cy", y(s.valores[i])); pontos[k].setAttribute("visibility", "visible"); });
        tip.mostrar(`Semana de ${r}`, series.map((s) => ({ valor: num(s.valores[i]), nome: s.nome.toLowerCase(), cls: s.cls })), x(i), m.t + 10);
      };
      const sair = () => { cruz.setAttribute("visibility", "hidden"); pontos.forEach((p) => p.setAttribute("visibility", "hidden")); tip.esconder(); };
      alvo.addEventListener("pointerenter", ver); alvo.addEventListener("focus", ver);
      alvo.addEventListener("pointerleave", sair); alvo.addEventListener("blur", sair);
    });
  }

  // Colunas empilhadas (2 séries): 24 px no máximo, canto arredondado só em cima, 2 px de folga entre as partes
  function graficoColunas(caixa, { rotulos, series, titulo }) {
    caixa.innerHTML = legenda(series, "barra") + '<div class="ind-grafico"></div>';
    const area = caixa.querySelector(".ind-grafico");
    const L = Math.max(260, area.clientWidth), A = 210, n = rotulos.length;
    const totais = rotulos.map((_, i) => series.reduce((a, s) => a + s.valores[i], 0));
    const { max, marcas } = eixo(Math.max(1, ...totais));
    const m = { t: 18, r: 10, b: 28, l: 40 }, w = L - m.l - m.r, hh = A - m.t - m.b;
    const faixa = w / n, larg = Math.min(24, faixa * 0.6);
    const xc = (i) => m.l + faixa * i + faixa / 2, y = (v) => m.t + hh - (v / max) * hh;
    const svg = el("svg", { width: L, height: A, viewBox: `0 0 ${L} ${A}`, role: "img", "aria-label": titulo + ". Valores na tabela abaixo." }, area);
    marcas.forEach((v) => {
      el("line", { x1: m.l, x2: L - m.r, y1: y(v), y2: y(v), class: v === 0 ? "ind-base" : "ind-grade" }, svg);
      el("text", { x: m.l - 8, y: y(v) + 4, class: "ind-eixo", "text-anchor": "end" }, svg).textContent = num(v);
    });
    const passo = passoRotulos(n, w);
    rotulos.forEach((r, i) => { if ((n - 1 - i) % passo === 0) el("text", { x: xc(i), y: A - 8, class: "ind-eixo", "text-anchor": "middle" }, svg).textContent = r; });
    const tip = dica(area);
    rotulos.forEach((r, i) => {
      let base = y(0);
      const partes = series.map((s) => ({ s, v: s.valores[i] })).filter((p) => p.v > 0);
      partes.forEach((p, k) => {
        const alto = (p.v / max) * hh, topo = k === partes.length - 1;
        const h = Math.max(1, alto - (topo ? 0 : 2)), x0 = xc(i) - larg / 2, y0 = base - alto;
        const rr = topo ? Math.min(4, h, larg / 2) : 0;
        el("path", { d: `M${x0},${y0 + h}V${y0 + rr}${rr ? `Q${x0},${y0} ${x0 + rr},${y0}` : ""}H${x0 + larg - rr}${rr ? `Q${x0 + larg},${y0} ${x0 + larg},${y0 + rr}` : ""}V${y0 + h}Z`,
          class: `ind-barra-svg ${p.s.cls}` }, svg);
        base -= alto;
      });
      // Só o total da última semana fica escrito (o resto na dica e na tabela)
      if (i === n - 1 && totais[i] > 0) el("text", { x: xc(i), y: y(totais[i]) - 6, class: "ind-rotulo", "text-anchor": "middle" }, svg).textContent = num(totais[i]);
      const alvo = el("rect", { x: xc(i) - faixa / 2, y: m.t, width: faixa, height: hh, class: "ind-alvo", tabindex: 0, role: "img",
        "aria-label": `Semana de ${r}: ` + series.map((s) => `${num(s.valores[i])} ${s.nome.toLowerCase()}`).join(", ") + `, total ${num(totais[i])}` }, svg);
      const ver = () => tip.mostrar(`Semana de ${r} · total ${num(totais[i])}`, series.map((s) => ({ valor: num(s.valores[i]), nome: s.nome.toLowerCase(), cls: s.cls, forma: "barra" })), xc(i), y(totais[i]));
      alvo.addEventListener("pointerenter", ver); alvo.addEventListener("focus", ver);
      alvo.addEventListener("pointerleave", () => tip.esconder()); alvo.addEventListener("blur", () => tip.esconder());
    });
  }

  // Barras deitadas (1 série, vinho): nome + nota embaixo · barra · número
  function barrasDeitadas(lista, { rotuloLista }) {
    const maior = Math.max(1, ...lista.map((l) => l.valor));
    return `<ol class="ind-barras" aria-label="${esc(rotuloLista)}">${lista.map((l) => `
      <li class="ind-barras-linha">
        <span class="ind-barras-nome">${esc(l.nome)}${l.nota ? `<small>${esc(l.nota)}</small>` : ""}</span>
        <span class="ind-barras-trilho" aria-hidden="true"><span class="ind-barras-cheia" data-largura="${l.valor ? Math.max(1.5, (l.valor / maior) * 100).toFixed(1) : 0}"></span></span>
        <strong class="ind-barras-num">${num(l.valor)}</strong>
      </li>`).join("")}</ol>`;
  }
  // Largura das barras pelo JavaScript (a regra de segurança CSP bloqueia "style" escrito no HTML)
  const aplicarLarguras = (alvo) => alvo.querySelectorAll("[data-largura]").forEach((b) => { b.style.width = b.dataset.largura + "%"; });

  /* ---------- 6. TELA FIXA ---------- */
  function montarTela() {
    raiz.innerHTML = `
      <div class="ind-filtros">
        <div class="campo ind-campo-periodo">
          <label for="ind-periodo">Período</label>
          <select id="ind-periodo">${Object.entries(PERIODOS).map(([v, t]) => `<option value="${v}"${Number(v) === PERIODO_PADRAO ? " selected" : ""}>${esc(t)}</option>`).join("")}</select>
        </div>
        <button type="button" class="btn btn-pequeno" id="ind-atualizar">Atualizar dados</button>
        <p class="ind-lido" id="ind-lido" role="status" aria-live="polite">Carregando…</p>
      </div>
      <div class="mensagem" id="ind-msg" role="status" aria-live="polite"></div>
      <div id="ind-corpo" class="ind-corpo" hidden>
        <section class="ind-secao" aria-labelledby="ind-t-numeros">
          <h3 id="ind-t-numeros">Números do período</h3>
          <dl class="ind-kpis" id="ind-kpis"></dl>
        </section>
        <div class="ind-duas">
          <section class="ind-secao" aria-labelledby="ind-t-funil">
            <h3 id="ind-t-funil">Funil do período</h3>
            <p class="ind-sub">De cada contato com um prestador: quantos viraram orçamento, serviço fechado, realizado e avaliado.</p>
            <div id="ind-funil"></div>
          </section>
          <section class="ind-secao" aria-labelledby="ind-t-categorias">
            <h3 id="ind-t-categorias">Contatos por tipo de serviço</h3>
            <p class="ind-sub">Onde há procura. A nota mostra quantos prestadores aparecem na busca daquele tipo.</p>
            <div id="ind-categorias"></div>
          </section>
        </div>
        <section class="ind-secao" aria-labelledby="ind-t-semanas">
          <h3 id="ind-t-semanas">Contatos, orçamentos e serviços fechados por semana</h3>
          <p class="ind-sub">Semana em que o cliente chamou o prestador (segunda a domingo).</p>
          <div class="ind-caixa-grafico" id="ind-g-semanas"></div>
          <details class="ind-detalhes" id="ind-d-semanas"><summary>Ver tabela por semana</summary><div id="ind-tab-semanas"></div>
            <button type="button" class="btn btn-pequeno" id="ind-csv">Baixar tabela (CSV para Excel)</button></details>
        </section>
        <section class="ind-secao" aria-labelledby="ind-t-contas">
          <h3 id="ind-t-contas">Novas contas por semana</h3>
          <div class="ind-caixa-grafico" id="ind-g-contas"></div>
          <details class="ind-detalhes"><summary>Ver tabela de novas contas</summary><div id="ind-tab-contas"></div></details>
        </section>
        <section class="ind-secao" aria-labelledby="ind-t-prestadores">
          <h3 id="ind-t-prestadores">Por prestador</h3>
          <p class="ind-sub">Tempo de resposta = do contato até o prestador responder (orçou ou disse que não vai orçar). Mediana: metade responde mais rápido que isso.</p>
          <div id="ind-tab-prestadores"></div>
          <div class="ind-publicar">
            <button type="button" class="btn btn-principal btn-pequeno" id="ind-publicar">Publicar tempo de resposta na busca</button>
            <p class="ind-sub" id="ind-publicar-nota"></p>
          </div>
        </section>
        <section class="ind-secao" aria-labelledby="ind-t-denuncias">
          <h3 id="ind-t-denuncias">Denúncias</h3>
          <div id="ind-denuncias"></div>
        </section>
        <section class="ind-secao" aria-labelledby="ind-t-prova">
          <h3 id="ind-t-prova">Resumo para divulgar</h3>
          <p class="ind-sub">Só números reais do período. Use em post, conversa com prestador ou parceiro. Copie e ajuste se quiser.</p>
          <p class="ind-prova" id="ind-prova"></p>
          <button type="button" class="btn btn-pequeno" id="ind-copiar">Copiar resumo</button>
        </section>
      </div>`;
    raiz.querySelector("#ind-periodo").addEventListener("change", (e) => { estado.periodo = Number(e.target.value) || PERIODO_PADRAO; desenhar(); });
    raiz.querySelector("#ind-atualizar").addEventListener("click", () => carregar(true));
    raiz.querySelector("#ind-publicar").addEventListener("click", publicarRespostas);
    raiz.querySelector("#ind-copiar").addEventListener("click", copiarResumo);
    raiz.querySelector("#ind-csv").addEventListener("click", baixarCsv);
    raiz.querySelectorAll("details").forEach((d) => d.addEventListener("toggle", atualizarAltura));
    raiz.querySelector("#ind-denuncias").addEventListener("click", aoClicarDenuncia);
  }

  /* ---------- 7. DESENHAR ---------- */
  function tabela(cabecalho, linhas, legendaTexto, numericas = []) {
    return `<div class="ind-rolagem" tabindex="0" role="region" aria-label="${esc(legendaTexto)}"><table class="ind-tabela">
      <caption class="visualmente-oculto">${esc(legendaTexto)}</caption>
      <thead><tr>${cabecalho.map((c, i) => `<th scope="col"${numericas.includes(i) ? ' class="ind-num"' : ""}>${esc(c)}</th>`).join("")}</tr></thead>
      <tbody>${linhas.map((l) => `<tr>${l.map((c, i) => (i === 0 ? `<th scope="row">${c}</th>` : `<td${numericas.includes(i) ? ' class="ind-num"' : ""}>${c}</td>`)).join("")}</tr>`).join("")}</tbody>
    </table></div>`;
  }
  const tempoOuTraco = (h) => (h === null || h === undefined ? "—" : SD.tempoResposta(h));

  function desenhar() {
    if (!dados) return;
    calc = calcular();
    const c = calc, T = c.T;
    raiz.querySelector("#ind-corpo").hidden = false;
    const kpi = (rotulo, valor, sub) => `<div class="ind-kpi"><dt>${esc(rotulo)}</dt><dd><span class="ind-kpi-valor">${valor}</span>${sub ? `<span class="ind-kpi-sub">${sub}</span>` : ""}</dd></div>`;
    const tempoMed = mediana(c.tempos);
    raiz.querySelector("#ind-kpis").innerHTML = [
      kpi("Contas", num(c.contas), `${num(c.clientes)} clientes · ${num(c.prestadoresTotal)} prestadores · ${num(T.novosClientes + T.novosPrestadores)} novas no período`),
      kpi("Prestadores na busca", num(c.naBusca), `${num(c.ativos)} contas entraram no período`),
      kpi("Pedidos de clientes", num(T.pedidos), `${num(T.contatos)} contatos com prestadores`),
      kpi("Prestadores responderam", `${pct(T.respondidos, T.contatos)}%`, tempoMed === null ? "sem respostas no período" : `em ${esc(SD.tempoResposta(tempoMed))} (mediana)`),
      kpi("Serviços fechados", num(T.fechados), `${pct(T.fechados, T.pedidos)}% dos pedidos`),
      kpi("Serviços realizados", num(T.realizados), c.notaMedia === null ? "nenhuma avaliação ainda" : `nota média ${c.notaMedia.toFixed(1).replace(".", ",")} (${num(c.totalAvaliacoes)} avaliações no site)`)
    ].join("");

    // Funil (o 1º passo é 100%)
    const funil = [["Contatos", T.contatos], ["Orçamentos", T.orcados], ["Fechados", T.fechados], ["Realizados", T.realizados], ["Avaliados", T.avaliados]];
    const f = raiz.querySelector("#ind-funil");
    f.innerHTML = T.contatos ? barrasDeitadas(funil.map(([nome, v], i) => ({ nome, valor: v, nota: i ? `${pct(v, T.contatos)}% dos contatos` : "" })), { rotuloLista: "Funil do período" })
      : '<p class="ind-vazio">Nenhum contato no período. Quando um cliente chamar um prestador pelo site, ele aparece aqui.</p>';
    aplicarLarguras(f);
    const cat = raiz.querySelector("#ind-categorias");
    cat.innerHTML = barrasDeitadas(c.porCategoria.map((x) => ({ nome: x.nome, valor: x.contatos, nota: `${num(x.prestadores)} ${x.prestadores === 1 ? "prestador" : "prestadores"} na busca` })), { rotuloLista: "Contatos por tipo de serviço" });
    aplicarLarguras(cat);

    desenharGraficos();
    // Tabela por semana
    raiz.querySelector("#ind-tab-semanas").innerHTML = tabela(
      ["Semana", "Pedidos", "Contatos", "Responderam", "Orçamentos", "Fechados", "Realizados", "Avaliados"],
      c.rotulos.map((r, i) => [esc(r), num(c.S.pedidos[i]), num(c.S.contatos[i]), num(c.S.respondidos[i]), num(c.S.orcados[i]), num(c.S.fechados[i]), num(c.S.realizados[i]), num(c.S.avaliados[i])]).reverse(),
      "Tabela por semana (mais recente primeiro)", [1, 2, 3, 4, 5, 6, 7]);
    raiz.querySelector("#ind-tab-contas").innerHTML = tabela(["Semana", "Clientes", "Prestadores", "Total"],
      c.rotulos.map((r, i) => [esc(r), num(c.S.novosClientes[i]), num(c.S.novosPrestadores[i]), num(c.S.novosClientes[i] + c.S.novosPrestadores[i])]).reverse(),
      "Novas contas por semana (mais recente primeiro)", [1, 2, 3]);
    // Por prestador
    const linhasP = c.prestadores.slice(0, MAX_PRESTADORES).map((p) => [
      `<a class="link" href="${esc(SD.urlPagina("perfilPrestador"))}?visao=cliente&amp;id=${encodeURIComponent(p.uid)}">${esc(p.nome)}</a>`,
      num(p.contatos), `${pct(p.respondidos, p.contatos)}%`, esc(tempoOuTraco(p.mediana)), num(p.fechados), num(p.realizados),
      p.nota === null ? "—" : `${p.nota.toFixed(1).replace(".", ",")} (${num(p.avaliacoes)})`,
      p.publicado ? esc(SD.tempoResposta(Number(p.publicado.horas))) : p.naBusca ? "não publicado" : "fora da busca"
    ]);
    raiz.querySelector("#ind-tab-prestadores").innerHTML = linhasP.length
      ? tabela(["Prestador", "Contatos", "Responderam", "Tempo de resposta", "Fechados", "Realizados", "Nota", "Na busca"], linhasP, "Por prestador (mais contatos primeiro)", [1, 2, 4, 5])
        + (c.prestadores.length > MAX_PRESTADORES ? `<p class="ind-sub">Mostrando os ${MAX_PRESTADORES} com mais contatos de ${num(c.prestadores.length)}.</p>` : "")
      : '<p class="ind-vazio">Nenhum prestador recebeu contato no período.</p>';
    raiz.querySelector("#ind-publicar-nota").textContent = c.publicar.length
      ? `${num(c.publicar.length)} ${c.publicar.length === 1 ? "prestador tem" : "prestadores têm"} ${SD.RESPOSTA_MINIMO} ou mais respostas nos últimos ${DIAS_RESPOSTA} dias. A busca e o perfil mostram "Costuma responder em …".`
      : `Nenhum prestador tem ${SD.RESPOSTA_MINIMO} respostas nos últimos ${DIAS_RESPOSTA} dias ainda (com menos, o número engana).`;
    raiz.querySelector("#ind-publicar").disabled = !c.publicar.length;
    // Resumo para divulgar (só o que é real e maior que zero)
    const partes = [];
    if (T.pedidos) partes.push(`${num(T.pedidos)} ${T.pedidos === 1 ? "pedido de serviço" : "pedidos de serviço"}`);
    if (T.orcados) partes.push(`${num(T.orcados)} ${T.orcados === 1 ? "orçamento enviado" : "orçamentos enviados"}`);
    if (T.fechados) partes.push(`${num(T.fechados)} ${T.fechados === 1 ? "serviço fechado" : "serviços fechados"}`);
    if (T.realizados) partes.push(`${num(T.realizados)} ${T.realizados === 1 ? "serviço realizado" : "serviços realizados"}`);
    let prova = partes.length ? `Nas ${PERIODOS[estado.periodo].toLowerCase()}, a S.D Serviços Digitais teve ${partes.join(", ").replace(/, ([^,]*)$/, " e $1")}.` : "";
    if (prova && c.notaMedia !== null && c.totalAvaliacoes >= 3) prova += ` Nota média dos prestadores: ${c.notaMedia.toFixed(1).replace(".", ",")} de 5 (${num(c.totalAvaliacoes)} avaliações de quem contratou).`;
    if (prova && tempoMed !== null && c.tempos.length >= 3) prova += ` Metade dos contatos teve resposta do prestador em até ${SD.tempoResposta(tempoMed)}.`;
    raiz.querySelector("#ind-prova").textContent = prova || "Ainda não há números para divulgar neste período.";
    raiz.querySelector("#ind-copiar").disabled = !prova;
    desenharDenuncias();
    atualizarAltura();
  }

  function desenharGraficos() {
    if (!calc) return;
    const c = calc;
    graficoLinhas(raiz.querySelector("#ind-g-semanas"), { rotulos: c.rotulos, titulo: "Contatos, orçamentos e serviços fechados por semana",
      series: [{ nome: "Contatos", valores: c.S.contatos, cls: "ind-s1" }, { nome: "Orçamentos", valores: c.S.orcados, cls: "ind-s2" }, { nome: "Fechados", valores: c.S.fechados, cls: "ind-s3" }] });
    graficoColunas(raiz.querySelector("#ind-g-contas"), { rotulos: c.rotulos, titulo: "Novas contas por semana",
      series: [{ nome: "Clientes", valores: c.S.novosClientes, cls: "ind-s1" }, { nome: "Prestadores", valores: c.S.novosPrestadores, cls: "ind-s2" }] });
    larguraFeita = raiz.clientWidth;
  }

  /* ---------- 8. DENÚNCIAS (precisa das regras novas) ---------- */
  async function lerDenuncias() {
    try { const M = await modulo("firebase/denuncias.js"); estado.denuncias = await M.listar(); estado.erroDenuncias = ""; }
    catch (e) {
      estado.denuncias = null;
      estado.erroDenuncias = e && e.code === "permission-denied"
        ? "As regras do banco ainda não têm a coleção de denúncias. Até publicar as regras novas, as denúncias chegam pelo e-mail da S.D (o botão Denunciar oferece o e-mail)."
        : "Não foi possível ler as denúncias agora.";
    }
  }
  function desenharDenuncias() {
    const alvo = raiz.querySelector("#ind-denuncias");
    if (estado.denuncias === null) { alvo.innerHTML = `<p class="ind-vazio">${esc(estado.erroDenuncias || "Carregando…")}</p>`; return; }
    if (!estado.denuncias.length) { alvo.innerHTML = '<p class="ind-vazio">Nenhuma denúncia recebida.</p>'; return; }
    const NOMES = (window.SDDenunciar && window.SDDenunciar.NOMES) || {};
    const abertas = estado.denuncias.filter((d) => d.situacao === "aberta").length;
    alvo.innerHTML = `<p class="ind-sub">${num(abertas)} ${abertas === 1 ? "aberta" : "abertas"} de ${num(estado.denuncias.length)}.</p>
      <ul class="ind-denuncias">${estado.denuncias.map((d) => {
        const link = d.alvoTipo === "prestador"
          ? `<a class="link" href="${esc(SD.urlPagina("perfilPrestador"))}?visao=cliente&amp;id=${encodeURIComponent(d.alvoId)}">${esc(d.alvoNome || "Prestador")}</a>`
          : `<a class="link" href="${esc(SD.urlPagina("avaliacoes"))}">${esc(d.alvoNome || "Avaliação")}</a>`;
        return `<li class="ind-denuncia ind-denuncia-${esc(d.situacao)}" data-id="${esc(d.id)}">
          <div class="ind-denuncia-topo"><span class="ind-selo ind-selo-${esc(d.situacao)}">${esc(NOMES_SITUACAO[d.situacao] || d.situacao)}</span>
            <time>${ms(d.criadoEm) ? new Date(ms(d.criadoEm)).toLocaleDateString("pt-BR") : ""}</time></div>
          <p><strong>${esc(NOMES[d.motivo] || d.motivo)}</strong> · ${d.alvoTipo === "prestador" ? "Prestador" : "Avaliação"}: ${link}</p>
          <p class="ind-denuncia-texto">${esc(d.texto || "")}</p>
          <p class="ind-sub">Enviada por: ${esc({ "cliente-cpf": "Cliente CPF", "cliente-cnpj": "Cliente CNPJ", prestador: "Prestador" }[d.deTipo] || "conta")} · código ${esc(d.de || "")}</p>
          ${d.situacao === "aberta" ? `<div class="ind-denuncia-acoes"><button type="button" class="btn btn-pequeno btn-principal" data-situacao="resolvida">Marcar resolvida</button>
            <button type="button" class="btn btn-pequeno" data-situacao="descartada">Descartar</button></div>` : ""}
        </li>`;
      }).join("")}</ul>`;
  }
  async function aoClicarDenuncia(e) {
    const b = e.target.closest("[data-situacao]");
    if (!b) return;
    const id = b.closest("[data-id]").dataset.id, situacao = b.dataset.situacao;
    b.disabled = true;
    try {
      const M = await modulo("firebase/denuncias.js");
      await M.resolver(id, situacao);
      const d = estado.denuncias.find((x) => x.id === id); if (d) d.situacao = situacao;
      desenharDenuncias(); atualizarAltura();
      mostrar("sucesso", situacao === "resolvida" ? "Denúncia marcada como resolvida." : "Denúncia descartada.");
    } catch (erro) { b.disabled = false; mostrar("erro", "Não foi salvo: " + ((erro && erro.code) || erro)); }
  }

  /* ---------- 9. AÇÕES ---------- */
  async function publicarRespostas() {
    if (!calc || !calc.publicar.length) return;
    const ok = window.SDConfirmar ? await window.SDConfirmar({ tipo: "editar", titulo: "Publicar tempo de resposta na busca?",
      texto: `${calc.publicar.length} ${calc.publicar.length === 1 ? "prestador vai mostrar" : "prestadores vão mostrar"} "Costuma responder em …" na busca e no perfil (mediana dos últimos ${DIAS_RESPOSTA} dias). Dá para publicar de novo quando quiser.`, sim: "Sim, publicar" }) : true;
    if (!ok) return;
    const b = raiz.querySelector("#ind-publicar"); b.disabled = true; b.textContent = "Publicando…";
    try {
      const M = await modulo("firebase/indicadores.js");
      const n = await M.publicarRespostas(calc.publicar);
      calc.publicar.forEach((r) => { const v = dados.vitrine.find((x) => x.id === r.uid); if (v) v.resposta = { horas: r.horas, total: r.total }; });
      mostrar("sucesso", `Tempo de resposta publicado para ${num(n)} ${n === 1 ? "prestador" : "prestadores"}.`);
      desenhar();
    } catch (e) {
      mostrar("erro", e && e.code === "permission-denied"
        ? "O banco recusou: as regras publicadas ainda não deixam o adm gravar o tempo de resposta. Peça as regras novas (lista em docs/regras-pendentes.md)."
        : "Não foi publicado: " + ((e && e.code) || e));
    } finally { b.textContent = "Publicar tempo de resposta na busca"; b.disabled = !calc.publicar.length; }
  }
  async function copiarResumo() {
    const texto = raiz.querySelector("#ind-prova").textContent;
    try { await navigator.clipboard.writeText(texto); mostrar("sucesso", "Resumo copiado."); }
    catch (_) { mostrar("info", "Não deu para copiar sozinho: selecione o texto e copie."); }
  }
  function baixarCsv() {
    if (!calc) return;
    const c = calc, linhas = [["Semana (segunda)", "Pedidos", "Contatos", "Responderam", "Orçamentos", "Fechados", "Realizados", "Avaliados", "Novos clientes", "Novos prestadores"]];
    c.inicios.forEach((m, i) => linhas.push([new Date(m).toLocaleDateString("pt-BR"), c.S.pedidos[i], c.S.contatos[i], c.S.respondidos[i], c.S.orcados[i], c.S.fechados[i], c.S.realizados[i], c.S.avaliados[i], c.S.novosClientes[i], c.S.novosPrestadores[i]]));
    // ";" e BOM: o Excel em português abre com as colunas certas e os acentos certos
    const csv = "﻿" + linhas.map((l) => l.join(";")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = `sd-indicadores-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  /* ---------- 10. CARREGAR ---------- */
  async function carregar(forcar = false) {
    if (carregando || (dados && !forcar)) return;
    carregando = true;
    const lido = raiz.querySelector("#ind-lido"), corpo = raiz.querySelector("#ind-corpo");
    lido.textContent = "Lendo o banco…";
    corpo.classList.add("ind-recarregando");            // o painel antigo fica (mais claro) até chegar o novo
    try {
      const M = await modulo("firebase/indicadores.js");
      const [d] = await Promise.all([M.lerTudo(), lerDenuncias()]);
      dados = d; lidoEm = Date.now();
      const leituras = ["usuarios", "vitrine", "orcamentos", "avaliacoes", "feitas"].reduce((a, k) => a + (d[k] || []).length, 0) + (estado.denuncias ? estado.denuncias.length : 0);
      lido.textContent = `Lido às ${new Date(lidoEm).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} · ${num(leituras)} leituras do plano grátis`;
      const falhas = Object.keys(d.falhas || {});
      if (falhas.length) mostrar("atencao", `Parte dos dados não foi lida (${falhas.join(", ")}). Os números podem estar incompletos.`);
      desenhar();
    } catch (e) {
      lido.textContent = "";
      mostrar("erro", "Não foi possível ler os indicadores: " + ((e && e.code) || e));
    } finally { carregando = false; corpo.classList.remove("ind-recarregando"); }
  }

  function iniciar() {
    if (!SD.logado() || SD.tipoUsuario() !== "adm") return;
    montarTela();
    const aba = document.getElementById("aba-indicadores");
    const abrir = () => { if (aba && aba.getAttribute("aria-selected") === "true") { carregar(); if (dados && Math.abs(raiz.clientWidth - larguraFeita) > 8) desenharGraficos(); } };
    if (aba) new MutationObserver(abrir).observe(aba, { attributes: true, attributeFilter: ["aria-selected"] });
    abrir();
    // Gráficos no tamanho real: desenha de novo quando a largura muda (girar o celular, janela)
    let t = 0;
    new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => { if (dados && raiz.clientWidth && Math.abs(raiz.clientWidth - larguraFeita) > 8) { desenharGraficos(); atualizarAltura(); } }, 150); }).observe(raiz);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();

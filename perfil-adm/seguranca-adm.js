/* =====================================================================
   S.D — ABA "SEGURANÇA" DO ADM (perfil-adm/seguranca-adm.js) · v0.9.7
   Tudo o que protege o painel e os usuários, num lugar só:
     1. Seu acesso: Master ou adm, permissões, sessão (30 dias) e senha nas ações críticas.
     2. Equipe (só o Master): permissões de cada adm, suspender/reativar e encerrar sessões.
     3. Denúncias (permissão "Moderação"): ver, marcar Resolvida/Descartada, histórico de quem denuncia.
     4. Sinais de fraude (permissão "Moderação"): avaliações e contas suspeitas, calculadas NA TELA
        com os dados que o adm já pode ler. Nada é gravado: são pistas para conferir, não provas.
     5. Registro de ações: quem fez o quê, quando e em quem (o Master vê todos; cada adm vê os dele).
   Banco: firebase/registro-adm.js (window.SDRegistroAdm), firebase/denuncias.js e firebase/indicadores.js.
   O banco (firebase/firestore.rules) confere TODAS as permissões; a tela só organiza.
   ===================================================================== */
(function () {
  "use strict";
  const SD = window.SD, U = window.SDUtil;
  const raiz = document.getElementById("adm-seguranca");
  if (!raiz || !SD) return;
  const esc = SD.esc;

  /* ---------- 1. CONFIGURAÇÃO ← MUDE AQUI ---------- */
  const DIAS_CONTA_NOVA = 7;          // sinal: avaliação feita por conta criada há menos de X dias
  const HORAS_RELAMPAGO = 24;         // sinal: do contato ao serviço confirmado em menos de X horas
  const SERIE_DIAS = 30, SERIE_MIN = 3;   // sinal: X ou mais avaliações de contas novas em Y dias para o mesmo prestador
  const DESCARTADAS_MIN = 3;          // sinal: quem teve X ou mais denúncias descartadas
  const MAX_REGISTROS = 300;          // registros lidos por vez
  const NOMES_SITUACAO = { aberta: "Aberta", resolvida: "Resolvida", descartada: "Descartada" };
  const TIPO_NOME = { "cliente-cpf": "Cliente", "cliente-cnpj": "Empresa", prestador: "Prestador", adm: "Administrador" };

  /* ---------- 2. APOIO ---------- */
  const DIA = 864e5;
  const ms = (t) => (t && typeof t.toMillis === "function" ? t.toMillis() : typeof t === "number" ? t : 0);
  const dataHora = (t) => { const n = ms(t); return n ? new Date(n).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—"; };
  const R = () => window.SDRegistroAdm;
  const modulo = (arq) => import(new URL(SD.caminho(arq), location.href).href);
  const atualizarAltura = () => { if (window.SDPerfil && window.SDPerfil.atualizarAltura) window.SDPerfil.atualizarAltura(); };
  const confirmar = (o) => (window.SDConfirmar ? window.SDConfirmar(o) : Promise.resolve(window.confirm(o.titulo)));
  const msg = (alvo, tipo, texto) => { if (alvo) { U.mostrarMensagem(alvo, tipo, texto); atualizarAltura(); } };
  const textoErro = (e) => {
    if (!e) return "Erro desconhecido.";
    if (e.code === "permission-denied") return "Permissão negada pelo banco (confira se as regras v0.9.7 foram publicadas e a permissão desta conta).";
    if (e.code === "CANCELADO" || e.code === "SEM_PERMISSAO" || e.code === "ALVO_EU") return e.message;
    return window.SDFirebase ? window.SDFirebase.mensagemErro(e) : String(e.message || e);
  };
  const nomeConta = (u) => (u ? String(u.nomeFantasia || u.razaoSocial || u.nome || u.email || u.uid || "") : "(conta apagada)");
  const telefonesDe = (u) => (u && Array.isArray(u.telefones) ? u.telefones.map((t) => String(t.numero || "")).filter((n) => n.length >= 10) : []);
  // E-mail "base": Gmail ignora pontos e o que vem depois do "+" → mesmas caixas de entrada
  function emailBase(e) {
    const [nome, dominio] = String(e || "").toLowerCase().split("@");
    if (!nome || !dominio) return "";
    const semMais = nome.split("+")[0];
    return (/^(gmail|googlemail)\.com$/.test(dominio) ? semMais.replace(/\./g, "") + "@gmail.com" : semMais + "@" + dominio);
  }

  /* ---------- 3. ESTADO ---------- */
  let papel = null, montado = false, registros = null, denuncias = null, adms = null;

  /* ---------- 4. TELA FIXA ---------- */
  function montar() {
    raiz.innerHTML = `
      <section class="seg-secao" aria-labelledby="seg-t-voce">
        <h3 id="seg-t-voce">Seu acesso</h3>
        <div id="seg-voce"></div>
        <div class="seg-uid" id="seg-uid" hidden>
          <p class="nota">Seu código de usuário (UID). É ele que vai nas regras do banco (<code>MASTER_UID</code>) para esta conta ser o Master. Não é senha.</p>
          <div class="seg-uid-linha"><input type="text" id="seg-uid-campo" readonly aria-label="Seu UID"><button type="button" class="btn btn-pequeno" id="seg-uid-copiar">Copiar UID</button></div>
        </div>
      </section>
      <section class="seg-secao" aria-labelledby="seg-t-rotinas">
        <h3 id="seg-t-rotinas">Rotinas automáticas (servidor)</h3>
        <p class="nota">Avisos no celular (a cada minuto) e limpeza do que passou do prazo (a cada hora). Rodam no Cloudflare, sem depender de alguém abrir o site. Como ligar: <code>servidor/README.md</code>.</p>
        <div id="seg-rotinas"><p class="nota">Carregando…</p></div>
        <button type="button" class="btn btn-pequeno" id="seg-rotinas-atualizar">Atualizar</button>
      </section>
      <section class="seg-secao" id="seg-equipe" aria-labelledby="seg-t-equipe" hidden>
        <h3 id="seg-t-equipe">Equipe (só o Master)</h3>
        <p class="nota">Cada adm só faz o que estiver ligado aqui. Mudar permissões, suspender e encerrar sessões pede a sua senha e fica no registro.</p>
        <details class="seg-detalhes"><summary>Como adicionar um administrador novo</summary>
          <ol class="seg-passos">
            <li>A pessoa cria uma conta <strong>Cliente CPF</strong> no site, com o e-mail dela (só para a equipe; não use a conta pessoal de cliente).</li>
            <li>Console do Firebase → <strong>Firestore Database</strong> → <code>usuarios</code> → documento da conta → campo <code>tipo</code> = <code>adm</code>.</li>
            <li>Volte aqui, clique em <strong>Atualizar equipe</strong>, ligue só as permissões necessárias e salve. Sem permissões, a conta não faz nada.</li>
            <li>A pessoa sai e entra de novo.</li>
          </ol>
        </details>
        <button type="button" class="btn btn-pequeno" id="seg-equipe-atualizar">Atualizar equipe</button>
        <div class="mensagem" id="seg-equipe-msg" role="status" aria-live="polite"></div>
        <ul class="seg-lista" id="seg-adms" aria-label="Administradores"></ul>
      </section>
      <section class="seg-secao" id="seg-denuncias" aria-labelledby="seg-t-den" hidden>
        <h3 id="seg-t-den">Denúncias</h3>
        <p class="nota">Ninguém é punido automaticamente: a equipe analisa (prazo dos Termos: 3 dias úteis). Quem denuncia não aparece para o denunciado.</p>
        <button type="button" class="btn btn-pequeno" id="seg-den-atualizar">Atualizar denúncias</button>
        <div class="mensagem" id="seg-den-msg" role="status" aria-live="polite"></div>
        <div id="seg-den-lista"></div>
      </section>
      <section class="seg-secao" id="seg-sinais" aria-labelledby="seg-t-sinais" hidden>
        <h3 id="seg-t-sinais">Sinais de fraude</h3>
        <p class="nota">Pistas para conferir (não são provas): avaliações que podem ser falsas, contas repetidas e denúncias em série. Calculado agora, na sua tela; nada é gravado.</p>
        <button type="button" class="btn btn-principal btn-pequeno" id="seg-sinais-procurar">Procurar sinais agora</button>
        <p class="nota" id="seg-sinais-lido" role="status" aria-live="polite"></p>
        <div class="mensagem" id="seg-sinais-msg" role="status" aria-live="polite"></div>
        <div id="seg-sinais-lista"></div>
      </section>
      <section class="seg-secao" aria-labelledby="seg-t-reg">
        <h3 id="seg-t-reg">Registro de ações</h3>
        <p class="nota" id="seg-reg-nota"></p>
        <div class="seg-reg-filtros">
          <div class="campo"><label for="seg-reg-busca">Buscar (adm, ação, conta, motivo)</label><input type="search" id="seg-reg-busca" maxlength="80" autocomplete="off"></div>
          <button type="button" class="btn btn-pequeno" id="seg-reg-atualizar">Atualizar registro</button>
          <button type="button" class="btn btn-pequeno" id="seg-reg-csv" disabled>Baixar CSV</button>
        </div>
        <div class="mensagem" id="seg-reg-msg" role="status" aria-live="polite"></div>
        <ul class="seg-lista seg-registros" id="seg-reg-lista" aria-label="Registro de ações"></ul>
      </section>`;
    raiz.querySelector("#seg-equipe-atualizar").addEventListener("click", () => carregarEquipe(true));
    raiz.querySelector("#seg-den-atualizar").addEventListener("click", () => carregarDenuncias(true));
    raiz.querySelector("#seg-sinais-procurar").addEventListener("click", procurarSinais);
    raiz.querySelector("#seg-reg-atualizar").addEventListener("click", () => carregarRegistros(true));
    raiz.querySelector("#seg-reg-csv").addEventListener("click", baixarCsv);
    raiz.querySelector("#seg-rotinas-atualizar").addEventListener("click", carregarRotinas);
    raiz.querySelector("#seg-uid-copiar").addEventListener("click", async (ev) => {
      const campo = raiz.querySelector("#seg-uid-campo");
      try { await navigator.clipboard.writeText(campo.value); ev.target.textContent = "Copiado"; }
      catch (_) { campo.select(); document.execCommand && document.execCommand("copy"); ev.target.textContent = "Copiado"; }
      setTimeout(() => { ev.target.textContent = "Copiar UID"; }, 2500);
    });
    let espera;
    raiz.querySelector("#seg-reg-busca").addEventListener("input", () => { clearTimeout(espera); espera = setTimeout(desenharRegistros, 200); });
    raiz.querySelector("#seg-adms").addEventListener("click", aoClicarAdm);
    raiz.querySelector("#seg-den-lista").addEventListener("click", aoClicarDenuncia);
    raiz.querySelectorAll("details").forEach((d) => d.addEventListener("toggle", atualizarAltura));
    montado = true;
  }

  /* ---------- 5. SEU ACESSO ---------- */
  function desenharVoce() {
    const P = R().PERMISSOES;
    const linhas = Object.entries(P).map(([id, p]) => `<li class="${papel.permissoes[id] ? "seg-sim" : "seg-nao"}"><span aria-hidden="true">${papel.permissoes[id] ? "✓" : "–"}</span>
      <strong>${esc(p.nome)}</strong><span class="visualmente-oculto">: ${papel.permissoes[id] ? "liberada" : "não liberada"}</span> <span class="nota">${esc(p.oQueFaz)}</span></li>`).join("");
    raiz.querySelector("#seg-voce").innerHTML = `
      <p><strong>${papel.master ? "Administrador Master" : "Administrador"}</strong>${papel.master ? " — todas as permissões. Ninguém suspende, exclui ou muda esta conta pelo site." : ""}</p>
      ${papel.semPermissoes ? '<p class="mensagem atencao">O Master ainda não liberou nenhuma permissão para esta conta. Enquanto isso, você só vê esta aba e o seu perfil.</p>' : ""}
      <ul class="seg-permissoes">${linhas}</ul>
      <p class="nota">Proteções do painel: entrar de novo com a senha a cada ${esc(String((window.SDFirebase && window.SDFirebase.DIAS_SESSAO_ADM) || 30))} dias · excluir conta, mudar permissões e comandos do site pedem a senha de novo (vale ${esc(String(R().MINUTOS_CONFIRMAR_SENHA))} minutos) · toda ação fica no registro abaixo.</p>`;
  }

  /* ---------- 5b. UID E ROTINAS AUTOMÁTICAS (v0.9.7) ---------- */
  async function desenharUid() {
    const d = window.SDFirebase ? await window.SDFirebase.meusDados().catch(() => null) : null;
    if (!d) return;
    raiz.querySelector("#seg-uid-campo").value = d.uid;
    raiz.querySelector("#seg-uid").hidden = false;
  }
  const quandoTxt = (iso) => {
    const ms = iso ? (typeof iso === "string" ? Date.parse(iso) : (iso.toMillis ? iso.toMillis() : 0)) : 0;
    if (!ms) return "nunca";
    const min = Math.round((Date.now() - ms) / 60000);
    const data = new Date(ms).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
    return min < 1 ? `agora (${data})` : min < 120 ? `há ${min} min (${data})` : data;
  };
  async function carregarRotinas() {
    const alvo = raiz.querySelector("#seg-rotinas");
    try {
      const { push, limpeza } = await R().lerRotinas();
      const pushMs = push && push.verificadoEm ? (typeof push.verificadoEm === "string" ? Date.parse(push.verificadoEm) : push.verificadoEm.toMillis()) : 0;
      const parado = !pushMs || Date.now() - pushMs > 20 * 60000;
      const ultimas = limpeza && limpeza.ultimas ? Object.entries(limpeza.ultimas).map(([nome, u]) =>
        `<li>${esc(nome)}: ${esc(quandoTxt(u.em))} · ${esc(String(u.apagados || 0))} apagado(s)${u.erro ? ` · <strong>erro:</strong> ${esc(u.erro)}` : ""}</li>`).join("") : "";
      alvo.innerHTML = `
        <p class="${parado ? "mensagem atencao" : ""}"><strong>Avisos no celular:</strong> ${push ? `servidor conferiu ${esc(quandoTxt(push.verificadoEm))}` : "ainda não ligado"}${push && push.enviadoEm ? ` · último envio ${esc(quandoTxt(push.enviadoEm))} (${esc(String(push.enviados || 0))} enviado(s), ${esc(String(push.erros || 0))} erro(s))` : ""}${parado ? " — confira o Worker no Cloudflare (servidor/README.md)." : ""}</p>
        <p><strong>Limpeza automática:</strong> ${limpeza ? `última ${esc(quandoTxt(limpeza.ultimaEm))} · ${esc(limpeza.tarefa || "")}` : "ainda não ligada"}</p>
        ${ultimas ? `<details class="seg-detalhes"><summary>Última vez de cada tarefa</summary><ul>${ultimas}</ul></details>` : ""}`;
    } catch (e) { alvo.innerHTML = `<p class="mensagem erro">${esc(textoErro(e))}</p>`; }
  }

  /* ---------- 6. EQUIPE (Master) ---------- */
  async function carregarEquipe(forcar) {
    if (!papel.master || (adms && !forcar)) return;
    const caixa = raiz.querySelector("#seg-equipe-msg");
    try { adms = await R().listarAdms(); desenharEquipe(); U.limparMensagem(caixa); }
    catch (e) { msg(caixa, "erro", "Não foi possível ler a equipe: " + textoErro(e)); }
  }
  function desenharEquipe() {
    const P = R().PERMISSOES;
    const ul = raiz.querySelector("#seg-adms");
    const ordem = (a) => (a.uid === papel.uid ? 0 : 1);
    ul.innerHTML = adms.slice().sort((a, b) => ordem(a) - ordem(b) || nomeConta(a).localeCompare(nomeConta(b), "pt-BR")).map((a) => {
      const eu = a.uid === papel.uid, susp = a.suspenso === true;
      const topo = `<p class="seg-adm-nome"><strong>${esc(nomeConta(a))}</strong> ${eu ? '<span class="us-tag us-tag-voce">Você · Master</span>' : ""}${susp ? ' <span class="us-tag us-tag-suspensa">Suspenso</span>' : ""}</p>
        <p class="nota">${esc(a.email || "")} · Último acesso: ${esc(dataHora(a.ultimoAcesso))}</p>`;
      if (eu) return `<li class="seg-adm" data-uid="${esc(a.uid)}">${topo}<p class="nota">O Master tem todas as permissões.</p></li>`;
      const caixas = Object.entries(P).map(([id, p]) => {
        const cid = `seg-p-${esc(a.uid)}-${id}`;
        return `<div class="campo campo-check"><input type="checkbox" id="${cid}" data-permissao="${id}"${a.permissoes && a.permissoes[id] === true ? " checked" : ""}>
          <label for="${cid}"><strong>${esc(p.nome)}</strong> <span class="nota">${esc(p.oQueFaz)}</span></label></div>`;
      }).join("");
      return `<li class="seg-adm" data-uid="${esc(a.uid)}">${topo}
        <fieldset class="seg-perm-caixas"><legend>Permissões de ${esc(nomeConta(a))}</legend>${caixas}</fieldset>
        <div class="us-acoes">
          <button type="button" class="btn btn-principal btn-pequeno" data-acao="salvar">Salvar permissões</button>
          <button type="button" class="btn btn-pequeno${susp ? "" : " btn-perigo"}" data-acao="${susp ? "reativar" : "suspender"}">${susp ? "Reativar adm" : "Suspender adm"}</button>
          <button type="button" class="btn btn-pequeno" data-acao="sessoes">Encerrar sessões</button>
        </div>
        <div class="mensagem" data-msg role="status" aria-live="polite"></div></li>`;
    }).join("") || '<li class="nota">Nenhum administrador encontrado.</li>';
    atualizarAltura();
  }
  async function aoClicarAdm(ev) {
    const b = ev.target.closest("button[data-acao]");
    if (!b || b.disabled) return;
    const li = b.closest("[data-uid]"), adm = adms.find((x) => x.uid === li.dataset.uid), caixa = li.querySelector("[data-msg]");
    if (!adm) return;
    const nome = nomeConta(adm);
    const parar = U.carregando(b, "Salvando…");
    try {
      if (b.dataset.acao === "salvar") {
        const permissoes = {};
        li.querySelectorAll("[data-permissao]").forEach((c) => { permissoes[c.dataset.permissao] = c.checked; });
        adm.permissoes = await R().salvarPermissoes(adm, permissoes);
        parar(); msg(caixa, "sucesso", "Permissões salvas. Valem na próxima ação desse adm.");
      } else if (b.dataset.acao === "suspender" || b.dataset.acao === "reativar") {
        const suspender = b.dataset.acao === "suspender";
        parar();
        if (!(await confirmar({ titulo: `${suspender ? "Suspender" : "Reativar"} ${nome}?`, tipo: suspender ? "excluir" : "editar", sim: suspender ? "Sim, suspender" : "Sim, reativar",
          texto: suspender ? "O adm deixa de ler e gravar qualquer coisa na hora. Dá para reativar depois." : "O adm volta a usar as permissões que tem." }))) return;
        U.carregando(b, "Salvando…");
        await R().suspenderAdm(adm, suspender, suspender ? "Suspenso pelo Master" : "");
        adm.suspenso = suspender;
        desenharEquipe();
        msg(raiz.querySelector("#seg-equipe-msg"), "sucesso", `${nome}: ${suspender ? "suspenso" : "reativado"}.`);
      } else if (b.dataset.acao === "sessoes") {
        parar();
        if (!(await confirmar({ titulo: `Encerrar as sessões de ${nome}?`, tipo: "editar", sim: "Sim, encerrar",
          texto: "O adm sai da conta em todos os aparelhos e precisa entrar de novo com a senha." }))) return;
        U.carregando(b, "Encerrando…");
        await R().encerrarSessoesAdm(adm);
        desenharEquipe();
        msg(raiz.querySelector("#seg-equipe-msg"), "sucesso", `Sessões de ${nome} encerradas.`);
      }
    } catch (e) { parar(); b.disabled = false; msg(caixa, "erro", textoErro(e)); }
  }

  /* ---------- 7. DENÚNCIAS (Moderação) ---------- */
  async function carregarDenuncias(forcar) {
    if (!R().pode("moderar") || (denuncias && !forcar)) return;
    const caixa = raiz.querySelector("#seg-den-msg");
    try { const M = await modulo("firebase/denuncias.js"); denuncias = await M.listar(); desenharDenuncias(); U.limparMensagem(caixa); }
    catch (e) { msg(caixa, "erro", "Não foi possível ler as denúncias: " + textoErro(e)); }
  }
  function desenharDenuncias() {
    const alvo = raiz.querySelector("#seg-den-lista");
    if (!denuncias.length) { alvo.innerHTML = '<p class="nota">Nenhuma denúncia recebida.</p>'; atualizarAltura(); return; }
    const NOMES = (window.SDDenunciar && window.SDDenunciar.NOMES) || {};
    // Histórico: quantas cada pessoa enviou (e quantas foram descartadas) e quantas pessoas denunciaram cada alvo
    const porQuem = new Map(), porAlvo = new Map();
    denuncias.forEach((d) => {
      const q = porQuem.get(d.de) || { total: 0, descartadas: 0 }; q.total += 1; if (d.situacao === "descartada") q.descartadas += 1; porQuem.set(d.de, q);
      const k = d.alvoTipo + ":" + d.alvoId; porAlvo.set(k, (porAlvo.get(k) || new Set()).add(d.de));
    });
    const abertas = denuncias.filter((d) => d.situacao === "aberta").length;
    alvo.innerHTML = `<p class="nota">${abertas} ${abertas === 1 ? "aberta" : "abertas"} de ${denuncias.length}.</p>
      <ul class="seg-lista">${denuncias.map((d) => {
        const q = porQuem.get(d.de) || { total: 1, descartadas: 0 }, nAlvo = (porAlvo.get(d.alvoTipo + ":" + d.alvoId) || new Set()).size;
        const link = d.alvoTipo === "prestador"
          ? `<a class="link" href="${esc(SD.urlPagina("perfilPrestador"))}?visao=cliente&amp;id=${encodeURIComponent(d.alvoId)}" target="_blank" rel="noopener">${esc(d.alvoNome || "Prestador")}</a>`
          : `<a class="link" href="${esc(SD.urlPagina("avaliacoes"))}" target="_blank" rel="noopener">${esc(d.alvoNome || "Avaliação")}</a>`;
        return `<li class="seg-den seg-den-${esc(d.situacao)}" data-id="${esc(d.id)}">
          <p><span class="us-tag">${esc(NOMES_SITUACAO[d.situacao] || d.situacao)}</span> <strong>${esc(NOMES[d.motivo] || d.motivo)}</strong> · ${d.alvoTipo === "prestador" ? "Prestador" : "Avaliação"}: ${link} · ${esc(dataHora(d.criadoEm))}</p>
          <p class="seg-den-texto">${esc(d.texto || "")}</p>
          <p class="nota">Quem enviou: ${esc(TIPO_NOME[d.deTipo] || "conta")} (código ${esc(d.de || "")}) · ${q.total} ${q.total === 1 ? "denúncia" : "denúncias"} no total${q.descartadas ? `, <strong>${q.descartadas} descartada${q.descartadas === 1 ? "" : "s"}</strong>` : ""} · Este alvo: ${nAlvo} ${nAlvo === 1 ? "pessoa denunciou" : "pessoas denunciaram"}</p>
          ${d.situacao === "aberta" ? `<div class="us-acoes"><button type="button" class="btn btn-pequeno btn-principal" data-situacao="resolvida">Marcar resolvida</button>
            <button type="button" class="btn btn-pequeno" data-situacao="descartada">Descartar</button></div>` : ""}
          <div class="mensagem" data-msg role="status" aria-live="polite"></div></li>`;
      }).join("")}</ul>`;
    atualizarAltura();
  }
  async function aoClicarDenuncia(ev) {
    const b = ev.target.closest("[data-situacao]");
    if (!b) return;
    const li = b.closest("[data-id]"), id = li.dataset.id, situacao = b.dataset.situacao;
    const parar = U.carregando(b, "Salvando…");
    try {
      const M = await modulo("firebase/denuncias.js");
      await M.resolver(id, situacao);
      const d = denuncias.find((x) => x.id === id); if (d) d.situacao = situacao;
      desenharDenuncias();
      msg(raiz.querySelector("#seg-den-msg"), "sucesso", situacao === "resolvida" ? "Denúncia marcada como resolvida (fica no registro)." : "Denúncia descartada (fica no registro).");
    } catch (e) { parar(); msg(li.querySelector("[data-msg]"), "erro", "Não foi salvo: " + textoErro(e)); }
  }

  /* ---------- 8. SINAIS DE FRAUDE (Moderação) ----------
     Lê o que a moderação já pode ler (contas, contatos, avaliações, lista privada de avaliações, denúncias)
     e cruza NA TELA. Cada sinal diz o que conferir. Nada é gravado. */
  function calcularSinais(d, dens, cfg) {
    const usu = new Map((d.usuarios || []).map((u) => [u.id || u.uid, u]));
    const orc = new Map((d.orcamentos || []).map((o) => [o.id, o]));
    const avs = new Map((d.avaliacoes || []).map((a) => [a.id, a]));
    const S = [];
    const add = (id, titulo, explica, itens) => { if (itens.length) S.push({ id, titulo, explica, itens }); };

    // 8.1 Avaliações: liga cliente (lista privada) → serviço → prestador
    const avaliados = [];
    (d.feitas || []).forEach((f) => Object.entries(f.itens || {}).forEach(([idAv, idOrc]) => {
      const o = orc.get(idOrc), a = avs.get(idAv);
      if (o && a) avaliados.push({ a, o, cli: usu.get(f.id), pre: usu.get(o.prestadorUid) });
    }));
    const linha = (x, extra) => ({ texto: `${nomeConta(x.cli)} avaliou ${nomeConta(x.pre)} com ${x.a.estrelas}★ (${x.o.servico || x.o.categoria || "serviço"})${extra ? " — " + extra : ""}` });
    add("telefone", "Mesmo telefone entre quem avaliou e o prestador",
      "Pode ser a mesma pessoa avaliando a própria empresa. Confira e, se for, apague a avaliação (moderação).",
      avaliados.filter((x) => telefonesDe(x.cli).some((n) => telefonesDe(x.pre).includes(n))).map((x) => linha(x)));
    add("endereco", "Mesmo endereço entre quem avaliou e o prestador",
      "Mesmo CEP e número. Pode ser legítimo (prestador vizinho/condomínio), mas confira.",
      avaliados.filter((x) => x.cli && x.pre && x.cli.cep && x.cli.cep === x.pre.cep && x.cli.numero && String(x.cli.numero) === String(x.pre.numero)).map((x) => linha(x)));
    add("conta-nova", `Avaliação de conta criada há menos de ${DIAS_CONTA_NOVA} dias`,
      "Conta criada pouco antes do serviço confirmado. Sozinho não prova nada; junto com outros sinais, confira.",
      avaliados.filter((x) => x.cli && ms(x.o.prestadoEm) && ms(x.cli.criadoEm) && ms(x.o.prestadoEm) - ms(x.cli.criadoEm) < DIAS_CONTA_NOVA * DIA)
        .map((x) => linha(x, `conta criada em ${dataHora(x.cli.criadoEm)}`)));
    add("relampago", `Serviço confirmado menos de ${HORAS_RELAMPAGO} h depois do contato`,
      "Contato, orçamento, fechamento e confirmação muito rápidos. Emergências existem; confira o caso.",
      avaliados.filter((x) => ms(x.o.prestadoEm) && ms(x.o.contatoEm) && ms(x.o.prestadoEm) - ms(x.o.contatoEm) < HORAS_RELAMPAGO * 36e5).map((x) => linha(x)));
    // Série: o mesmo prestador recebe várias avaliações de contas novas em pouco tempo
    const serie = new Map();
    avaliados.forEach((x) => {
      if (!x.cli || !ms(x.o.prestadoEm) || Date.now() - ms(x.o.prestadoEm) > SERIE_DIAS * DIA) return;
      if (ms(x.o.prestadoEm) - ms(x.cli.criadoEm) > SERIE_DIAS * DIA) return;
      serie.set(x.o.prestadorUid, (serie.get(x.o.prestadorUid) || 0) + 1);
    });
    add("serie", `${SERIE_MIN} ou mais avaliações de contas novas em ${SERIE_DIAS} dias`,
      "Padrão comum de avaliações compradas ou combinadas. Leia os comentários e confira as contas.",
      [...serie.entries()].filter(([, n]) => n >= SERIE_MIN).map(([uid, n]) => ({ texto: `${nomeConta(usu.get(uid))}: ${n} avaliações de contas novas` })));

    // 8.2 Contas repetidas (mesmo tipo de conta): mesmo telefone ou mesmo e-mail "base"
    const grupos = (chave) => {
      const m = new Map();
      usu.forEach((u) => { if (u.tipo === "adm") return; chave(u).forEach((k) => { if (!k) return; const g = `${u.tipo}|${k}`; m.set(g, (m.get(g) || []).concat(u)); }); });
      return [...m.entries()].filter(([, l]) => new Set(l.map((u) => u.id || u.uid)).size >= 2);
    };
    add("contas-telefone", "Mesmo telefone em mais de uma conta do mesmo tipo",
      "A S.D permite 1 conta por pessoa em cada tipo. Pode ser família usando o mesmo número; confira antes de suspender.",
      grupos((u) => telefonesDe(u)).map(([g, l]) => ({ texto: `${TIPO_NOME[g.split("|")[0]]}: ${[...new Set(l.map(nomeConta))].join(" · ")}` })));
    add("contas-email", "E-mails que caem na mesma caixa (Gmail com ponto ou +)",
      "Ex.: joao.silva@gmail.com e joaosilva+1@gmail.com são a mesma caixa de entrada.",
      grupos((u) => [emailBase(u.email)]).map(([g, l]) => ({ texto: `${TIPO_NOME[g.split("|")[0]]}: ${[...new Set(l.map((u) => `${nomeConta(u)} (${u.email})`))].join(" · ")}` })));

    // 8.3 Perfis profissionais sem conferência
    add("cnpj", "Prestadores sem CNPJ conferido como ativo",
      "O cadastro não confirmou o CNPJ ativo (ou a conferência estava desligada). Use \"Conferir CNPJ na Receita\" na aba Usuários antes de dar o Verificado.",
      [...usu.values()].filter((u) => u.tipo === "prestador" && u.verificado !== true && (!u.cnpjConsulta || u.cnpjConsulta.resultado !== "ok"))
        .map((u) => ({ texto: `${nomeConta(u)} — ${u.cnpjConsulta ? (u.cnpjConsulta.resultado || "sem resultado") : "sem consulta"}` })));

    // 8.4 Denúncias
    if (dens) {
      const porAlvo = new Map(), porQuem = new Map();
      dens.forEach((x) => {
        if (x.situacao === "aberta") { const k = x.alvoTipo + ":" + x.alvoId; porAlvo.set(k, { nome: x.alvoNome, quem: (porAlvo.get(k) || { quem: new Set() }).quem.add(x.de) }); }
        if (x.situacao === "descartada") porQuem.set(x.de, (porQuem.get(x.de) || 0) + 1);
      });
      add("alvo-denunciado", "Denunciado por 2 ou mais pessoas (abertas)", "Priorize a análise destes casos.",
        [...porAlvo.values()].filter((v) => v.quem.size >= 2).map((v) => ({ texto: `${v.nome || "(sem nome)"}: ${v.quem.size} pessoas` })));
      add("denuncia-abuso", `${DESCARTADAS_MIN} ou mais denúncias descartadas da mesma conta`,
        "Pode ser uso indevido do botão (ex.: atacar concorrentes). Converse com a pessoa; se continuar, suspenda (Termos, item 5).",
        [...porQuem.entries()].filter(([, n]) => n >= DESCARTADAS_MIN).map(([uid, n]) => ({ texto: `${nomeConta(usu.get(uid))} (código ${uid}): ${n} descartadas` })));
    }
    // 8.5 Comando de conferência desligado
    if (cfg && cfg.conferirDocumentos === false) {
      S.unshift({ id: "comando", titulo: "\"Conferir CPF e CNPJ\" está DESLIGADO", explica: "Com ele desligado, o site aceita qualquer número no cadastro, e os Termos dizem que a S.D confere. Ligue antes de abrir para usuários reais (aba Administração).", itens: [{ texto: "Comando do site: Conferir CPF e CNPJ = desligado" }] });
    }
    return { S, avaliados: avaliados.length, contas: usu.size };
  }
  async function procurarSinais() {
    const b = raiz.querySelector("#seg-sinais-procurar"), caixa = raiz.querySelector("#seg-sinais-msg");
    const parar = U.carregando(b, "Procurando…");
    try {
      const [I, D] = await Promise.all([modulo("firebase/indicadores.js"), modulo("firebase/denuncias.js")]);
      const [d, dens, cfg] = await Promise.all([I.lerTudo(), D.listar().catch(() => null), window.SDFirebase.configSite(true).catch(() => null)]);
      const r = calcularSinais(d, dens, cfg);
      const falhas = Object.keys(d.falhas || {});
      raiz.querySelector("#seg-sinais-lido").textContent = `Conferido às ${new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}: ${r.contas} contas e ${r.avaliados} avaliações ligadas a serviços.`;
      if (falhas.length) msg(caixa, "atencao", `Parte dos dados não foi lida (${falhas.join(", ")}): pode faltar sinal.`); else U.limparMensagem(caixa);
      raiz.querySelector("#seg-sinais-lista").innerHTML = r.S.length
        ? r.S.map((s) => `<details class="seg-sinal"${s.id === "comando" ? " open" : ""}><summary><strong>${esc(s.titulo)}</strong> <span class="us-qtd">${s.itens.length}</span></summary>
            <p class="nota">${esc(s.explica)}</p><ul>${s.itens.slice(0, 100).map((i) => `<li>${esc(i.texto)}</li>`).join("")}</ul>
            ${s.itens.length > 100 ? `<p class="nota">Mostrando 100 de ${s.itens.length}.</p>` : ""}</details>`).join("")
        : '<p class="mensagem sucesso">Nenhum sinal encontrado agora.</p>';
      raiz.querySelectorAll(".seg-sinal").forEach((x) => x.addEventListener("toggle", atualizarAltura));
    } catch (e) { msg(caixa, "erro", "Não foi possível procurar: " + textoErro(e)); }
    finally { parar(); atualizarAltura(); }
  }

  /* ---------- 9. REGISTRO DE AÇÕES ---------- */
  async function carregarRegistros(forcar) {
    if (registros && !forcar) return;
    const caixa = raiz.querySelector("#seg-reg-msg");
    try { registros = await R().listarRegistros(MAX_REGISTROS); desenharRegistros(); U.limparMensagem(caixa); }
    catch (e) { msg(caixa, "erro", "Não foi possível ler o registro: " + textoErro(e)); }
  }
  function filtrarRegistros() {
    const b = String(raiz.querySelector("#seg-reg-busca").value || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
    if (!b) return registros;
    const A = R().ACOES;
    return registros.filter((r) => [r.porNome, A[r.acao] || r.acao, r.alvoNome, r.alvoId, r.motivo, r.detalhe].join(" ")
      .normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().includes(b));
  }
  function desenharRegistros() {
    if (!registros) return;
    const A = R().ACOES, lista = filtrarRegistros();
    raiz.querySelector("#seg-reg-csv").disabled = !lista.length;
    raiz.querySelector("#seg-reg-lista").innerHTML = lista.length ? lista.map((r) => `<li class="seg-reg">
        <p><time>${esc(dataHora(r.em))}</time> · <strong>${esc(r.porNome || "adm")}</strong> · ${esc(A[r.acao] || r.acao)}</p>
        <p class="nota">Em: ${esc(r.alvoNome || r.alvoId)}${r.motivo ? " · Motivo: " + esc(r.motivo) : ""}${r.detalhe ? " · " + esc(r.detalhe) : ""}</p></li>`).join("")
      : '<li class="nota">Nenhum registro.</li>';
    atualizarAltura();
  }
  function baixarCsv() {
    const A = R().ACOES, lista = filtrarRegistros();
    const campo = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`;
    const linhas = [["Data e hora", "Adm", "Ação", "Tipo", "Em", "Código", "Motivo", "Detalhe"].map(campo).join(";")]
      .concat(lista.map((r) => [dataHora(r.em), r.porNome, A[r.acao] || r.acao, r.alvoTipo, r.alvoNome, r.alvoId, r.motivo, r.detalhe].map(campo).join(";")));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + linhas.join("\r\n")], { type: "text/csv;charset=utf-8" }));
    a.download = `sd-registro-adm-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  /* ---------- 10. INÍCIO: só lê o banco quando a aba abre ---------- */
  function esperarRegistro() {
    return new Promise((ok, falha) => {
      if (window.SDRegistroAdm) return ok();
      const t = setTimeout(() => falha(new Error("O módulo de segurança não carregou. Recarregue a página.")), 15000);
      document.addEventListener("sd:registro-adm-pronto", () => { clearTimeout(t); ok(); }, { once: true });
    });
  }
  async function abrir() {
    const aba = document.getElementById("aba-seguranca");
    if (!aba || aba.getAttribute("aria-selected") !== "true") return;
    try {
      await esperarRegistro();
      papel = await R().papel();
      if (!montado) montar();
      desenharVoce();
      desenharUid();
      carregarRotinas();
      raiz.querySelector("#seg-equipe").hidden = !papel.master;
      raiz.querySelector("#seg-denuncias").hidden = !R().pode("moderar");
      raiz.querySelector("#seg-sinais").hidden = !R().pode("moderar");
      raiz.querySelector("#seg-reg-nota").textContent = papel.master || R().pode("registro")
        ? `Ações de todos os adms (as ${MAX_REGISTROS} mais recentes). Ninguém muda nem apaga um registro pelo site.`
        : "Só as suas ações (o registro de todos é do Master e de quem ele liberar). Ninguém muda nem apaga um registro pelo site.";
      await Promise.all([carregarEquipe(false), carregarDenuncias(false), carregarRegistros(false)]);
      atualizarAltura();
    } catch (e) {
      raiz.innerHTML = "";
      const p = document.createElement("p");
      p.className = "mensagem erro";
      p.textContent = textoErro(e);
      raiz.append(p);
    }
  }
  function iniciar() {
    if (!SD.logado() || SD.tipoUsuario() !== "adm") return;
    const aba = document.getElementById("aba-seguranca");
    if (aba) new MutationObserver(abrir).observe(aba, { attributes: true, attributeFilter: ["aria-selected"] });
    abrir();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();

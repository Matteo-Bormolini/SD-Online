/* =====================================================================
   S.D — SERVIDOR DE AVISOS E LIMPEZA (servidor/cloudflare-worker.js) · v0.9.7
   Roda no Cloudflare Workers (plano GRÁTIS, sem cartão). Passo a passo: servidor/README.md.

   O que faz (1 gatilho "Cron Trigger": * * * * * = a cada minuto, horário UTC):
     AVISOS NO CELULAR (todo minuto): lê os avisos novos (coleção "avisos") e manda push
                   (Firebase Cloud Messaging) para os aparelhos ligados do destinatário e dos
                   funcionários da empresa com "Contatos e orçamentos".
     LIMPEZA AUTOMÁTICA (no minuto 05 de cada hora, no lugar dos avisos daquele minuto):
                   1 tarefa por hora, em rodízio (cada uma roda 2 ou 3 vezes por dia):
                   apaga o que passou do prazo (orçamentos de 1 ano + fotos deles, avisos de 30 dias,
                   denúncias de 1 ano, registros do adm de 5 anos, anti-spam e convites vencidos,
                   cadastros e logins NÃO confirmados há mais de 7 dias, limites por dia antigos).
   Não depende de ninguém abrir o site. Resultado gravado em sistema/push e sistema/limpeza
   (o adm vê em Perfil do adm → Segurança → Rotinas automáticas).

   Limites do plano grátis (respeitados aqui): 10 ms de CPU e 50 pedidos de rede por execução,
   5 gatilhos por conta (usa só 1). Por isso cada execução faz pouco e continua na próxima.

   Variáveis do Worker (Settings → Variables and Secrets):
     FIREBASE_CONTA  (tipo Secret) → o conteúdo INTEIRO do arquivo .json da conta de serviço
     SITE_URL        (tipo Text)   → https://matteo-bormolini.github.io/SD-Online/
   A chave de serviço passa por cima das regras do banco: guarde só no Cloudflare (nunca no GitHub).
   ===================================================================== */

/* ---------- 1. CONFIGURAÇÃO ← MUDE AQUI ---------- */
const CONFIG = {
  maxPedidos: 45,                 // margem dentro dos 50 pedidos de rede do plano grátis
  avisosPorMinuto: 12,            // avisos lidos por execução (o resto fica para o minuto seguinte)
  primeiraVezMinutos: 10,         // sem cursor: envia só os avisos dos últimos X minutos
  porTarefa: 300,                 // documentos apagados por tarefa de limpeza
  orcamentosPorVez: 30,           // orçamentos por vez (cada um pode ter até 12 fotos)
  diasNaoConfirmado: 7,           // login sem e-mail confirmado (e o cadastro pendente) é apagado depois disso
  diasCotas: 2,                   // limites por dia antigos
  minutosSinal: 10,               // grava "estou funcionando" em sistema/push a cada X minutos sem avisos
  minutoLimpeza: 5                // minuto de cada hora (05) em que roda a limpeza (no lugar dos avisos)
};
// Texto do aviso por tipo (sem nome nem telefone: aparece na tela bloqueada) · paraPrestador decide o link
const TEXTOS = {
  "novo-contato":       { titulo: "Novo contato", paraPrestador: true },
  "escolhido":          { titulo: "O cliente fechou com você", paraPrestador: true },
  "nao-escolhido":      { titulo: "O cliente escolheu outro prestador", paraPrestador: true },
  "cancelado":          { titulo: "Pedido cancelado pelo cliente", paraPrestador: true },
  "prestado":           { titulo: "Serviço confirmado pelo cliente", paraPrestador: true },
  "orcamento":          { titulo: "Orçamento recebido", paraPrestador: false },
  "orcamento-alterado": { titulo: "Orçamento atualizado", paraPrestador: false },
  "nao-orcou":          { titulo: "O prestador não fez orçamento", paraPrestador: false },
  "encerrado":          { titulo: "O prestador encerrou o contato", paraPrestador: false },
  "concluido":          { titulo: "Serviço concluído: confirme na S.D", paraPrestador: false }
};
const ESCOPOS = "https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/firebase.messaging https://www.googleapis.com/auth/identitytoolkit https://www.googleapis.com/auth/cloud-platform";
const DIA = 24 * 60 * 60 * 1000;

/* ---------- 2. CONTADOR DE PEDIDOS DE REDE (limite do plano grátis) ---------- */
let pedidos = 0;
async function rede(url, opcoes = {}) {
  if (pedidos >= CONFIG.maxPedidos) throw new Error("LIMITE_DE_PEDIDOS");
  pedidos++;
  return fetch(url, opcoes);
}
const sobra = () => CONFIG.maxPedidos - pedidos;

/* ---------- 3. ACESSO AO GOOGLE (conta de serviço → token de 1 hora) ---------- */
let cache = { conta: null, chave: null, token: "", expira: 0 };
const b64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const textoB64 = (t) => b64url(new TextEncoder().encode(t));
function pemParaBytes(pem) {
  const b = atob(pem.replace(/-----[^-]+-----/g, "").replace(/\s+/g, ""));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}
function conta(env) {
  if (!cache.conta) {
    if (!env.FIREBASE_CONTA) throw new Error("FALTA_FIREBASE_CONTA");
    cache.conta = JSON.parse(env.FIREBASE_CONTA);
  }
  return cache.conta;
}
async function tokenGoogle(env) {
  if (cache.token && cache.expira > Date.now() + 120000) return cache.token;
  const c = conta(env);
  if (!cache.chave) {
    cache.chave = await crypto.subtle.importKey("pkcs8", pemParaBytes(c.private_key), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  }
  const agora = Math.floor(Date.now() / 1000);
  const base = textoB64(JSON.stringify({ alg: "RS256", typ: "JWT" })) + "." +
    textoB64(JSON.stringify({ iss: c.client_email, scope: ESCOPOS, aud: "https://oauth2.googleapis.com/token", iat: agora, exp: agora + 3600 }));
  const assinatura = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", cache.chave, new TextEncoder().encode(base));
  const r = await rede("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
    body: "grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=" + base + "." + b64url(assinatura)
  });
  const j = await r.json();
  if (!r.ok || !j.access_token) throw new Error("TOKEN_GOOGLE: " + (j.error_description || j.error || r.status));
  cache.token = j.access_token;
  cache.expira = Date.now() + (j.expires_in || 3600) * 1000;
  return cache.token;
}

/* ---------- 4. BANCO (Firestore REST) ---------- */
const raiz = (env) => `projects/${conta(env).project_id}/databases/(default)/documents`;
const nomeDoc = (env, caminho) => `${raiz(env)}/${caminho}`;
async function chamar(env, url, corpo, metodo = "POST") {
  const r = await rede(url, {
    method: metodo,
    headers: { authorization: "Bearer " + (await tokenGoogle(env)), "content-type": "application/json" },
    body: corpo === undefined ? undefined : JSON.stringify(corpo)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}: ${(j.error && j.error.message) || ""}`.slice(0, 300)), { status: r.status, corpo: j });
  return j;
}
const firestore = (env, acao, corpo) => chamar(env, `https://firestore.googleapis.com/v1/${raiz(env)}:${acao}`, corpo);

// Valor do Firestore → JavaScript (só o que este arquivo usa)
function ler(v) {
  if (!v || typeof v !== "object") return null;
  if ("stringValue" in v) return v.stringValue;
  if ("timestampValue" in v) return v.timestampValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("nullValue" in v) return null;
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(ler);
  if ("mapValue" in v) return lerCampos(v.mapValue.fields || {});
  return null;
}
const lerCampos = (f) => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, ler(v)]));
// JavaScript → valor do Firestore (texto que parece data ISO vira data)
function gravar(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === "boolean") return { booleanValue: v };
  if (typeof v === "number") return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === "string") return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/.test(v) ? { timestampValue: v } : { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(gravar) } };
  return { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, gravar(x)])) } };
}
const doc = (d) => ({ id: d.name.split("/").pop(), nome: d.name, ...lerCampos(d.fields) });

// Consulta simples: filtros [[campo, op, valor]], ordem por "ordem", campos = só estes (economiza dados)
async function consultar(env, colecao, filtros, { ordem, limite = 100, campos } = {}) {
  const ops = { "<": "LESS_THAN", ">": "GREATER_THAN", "==": "EQUAL", "<=": "LESS_THAN_OR_EQUAL" };
  const f = filtros.map(([campo, op, valor]) => ({ fieldFilter: { field: { fieldPath: campo }, op: ops[op], value: gravar(valor) } }));
  const q = { from: [{ collectionId: colecao }], limit: limite };
  if (f.length === 1) q.where = f[0];
  if (f.length > 1) q.where = { compositeFilter: { op: "AND", filters: f } };
  if (ordem) q.orderBy = [{ field: { fieldPath: ordem }, direction: "ASCENDING" }];
  if (campos) q.select = { fields: (campos.length ? campos : ["__name__"]).map((c) => ({ fieldPath: c })) };
  const r = await firestore(env, "runQuery", { structuredQuery: q });
  return (Array.isArray(r) ? r : []).filter((x) => x.document).map((x) => doc(x.document));
}
async function lerVarios(env, caminhos) {
  if (!caminhos.length) return {};
  const r = await firestore(env, "batchGet", { documents: caminhos.map((c) => nomeDoc(env, c)) });
  const saida = {};
  (Array.isArray(r) ? r : []).forEach((x) => { if (x.found) { const d = doc(x.found); saida[x.found.name.split("/documents/")[1]] = d; } });
  return saida;
}
// Grava em lotes de até 500 (limite do Firestore)
async function enviarLote(env, escritas) {
  for (let i = 0; i < escritas.length; i += 500) await firestore(env, "commit", { writes: escritas.slice(i, i + 500) });
}
const apagar = (env, caminho) => ({ delete: nomeDoc(env, caminho) });
const atualizar = (env, caminho, dados) => ({
  update: { name: nomeDoc(env, caminho), fields: Object.fromEntries(Object.entries(dados).map(([k, v]) => [k, gravar(v)])) },
  updateMask: { fieldPaths: Object.keys(dados) }
});
const caminhoDe = (d) => d.nome.split("/documents/")[1];

/* ---------- 5. AVISOS NO CELULAR (a cada minuto) ---------- */
async function enviarPush(env, token, dados) {
  const r = await rede(`https://fcm.googleapis.com/v1/projects/${conta(env).project_id}/messages:send`, {
    method: "POST",
    headers: { authorization: "Bearer " + (await tokenGoogle(env)), "content-type": "application/json" },
    body: JSON.stringify({ message: { token, webpush: { headers: { Urgency: "high", TTL: "86400" }, data: dados } } })
  });
  if (r.ok) return "ok";
  const j = await r.json().catch(() => ({}));
  const codigo = JSON.stringify(j.error && j.error.details || []);
  // Aparelho que desligou, desinstalou ou trocou de navegador: o token some da lista
  if (r.status === 404 || /UNREGISTERED/.test(codigo) || (r.status === 400 && /INVALID_ARGUMENT/.test(codigo + (j.error && j.error.status)))) return "invalido";
  return "erro";
}
function mensagemDoAviso(env, a) {
  const t = TEXTOS[a.tipo] || { titulo: "Aviso novo", paraPrestador: false };
  const site = String(env.SITE_URL || "").replace(/\/?$/, "/");
  return {
    titulo: `S.D · ${t.titulo}`.slice(0, 80),
    texto: `${String(a.servico || "Serviço").slice(0, 60)} — abra a S.D para ver.`,
    link: site + (t.paraPrestador ? "seus-servicos/index.html" : "home/index.html"),
    tag: String(a.orcamentoId || "sd-aviso").slice(0, 60)
  };
}
async function avisosNoCelular(env) {
  const agora = new Date();
  const estado = (await lerVarios(env, ["sistema/push"]))["sistema/push"] || {};
  const desde = estado.ultimo || new Date(agora.getTime() - CONFIG.primeiraVezMinutos * 60000).toISOString();
  const avisos = await consultar(env, "avisos", [["criadoEm", ">", desde]], { ordem: "criadoEm", limite: CONFIG.avisosPorMinuto, campos: ["para", "tipo", "servico", "orcamentoId", "criadoEm"] });
  if (!avisos.length) {
    // Sem avisos: só grava o "estou funcionando" de vez em quando (economiza a cota do banco)
    if (!estado.verificadoEm || agora - new Date(estado.verificadoEm) > CONFIG.minutosSinal * 60000) {
      await enviarLote(env, [atualizar(env, "sistema/push", { ultimo: desde, verificadoEm: agora.toISOString() })]);
    }
    return { avisos: 0, enviados: 0 };
  }
  // Destinatários: a conta + funcionários ATIVOS com "contatos" (uma consulta por empresa)
  const paras = [...new Set(avisos.map((a) => a.para).filter(Boolean))];
  const equipe = {};
  for (const p of paras) {
    if (sobra() < 6) break;
    const m = await consultar(env, "equipes", [["empresaUid", "==", p]], { limite: 20, campos: ["funcUid", "ativo", "permissoes"] });
    equipe[p] = m.filter((x) => x.ativo === true && x.permissoes && x.permissoes.contatos === true).map((x) => x.funcUid);
  }
  const uids = [...new Set(paras.flatMap((p) => [p, ...(equipe[p] || [])]))];
  const docsTokens = await lerVarios(env, uids.map((u) => `tokensPush/${u}`));
  const invalidos = {};                                        // uid → tokens que não valem mais
  let enviados = 0, erros = 0, cursor = desde, parou = false;
  for (const a of avisos) {
    const contas = [a.para, ...(equipe[a.para] || [])];
    const alvos = contas.flatMap((u) => ((docsTokens[`tokensPush/${u}`] || {}).tokens || []).map((t) => ({ u, t: t.t })));
    if (sobra() < alvos.length + 2) { parou = true; break; }   // termina no próximo minuto
    const dados = mensagemDoAviso(env, a);
    for (const alvo of alvos) {
      const r = await enviarPush(env, alvo.t, dados);
      if (r === "ok") enviados++;
      else if (r === "invalido") (invalidos[alvo.u] ||= new Set()).add(alvo.t);
      else erros++;
    }
    cursor = a.criadoEm;
  }
  const escritas = Object.entries(invalidos).map(([u, ruins]) => {
    const lista = ((docsTokens[`tokensPush/${u}`] || {}).tokens || []).filter((t) => !ruins.has(t.t));
    return lista.length ? atualizar(env, `tokensPush/${u}`, { tokens: lista }) : apagar(env, `tokensPush/${u}`);
  });
  escritas.push(atualizar(env, "sistema/push", {
    ultimo: cursor, verificadoEm: agora.toISOString(), enviadoEm: agora.toISOString(),
    enviados, erros, tokensRemovidos: Object.values(invalidos).reduce((s, x) => s + x.size, 0), pendente: parou
  }));
  await enviarLote(env, escritas);
  return { avisos: avisos.length, enviados, erros, parou };
}

/* ---------- 6. LIMPEZA AUTOMÁTICA (1 tarefa por hora, em rodízio) ---------- */
const agoraISO = () => new Date().toISOString();
const antesDe = (dias) => new Date(Date.now() - dias * DIA).toISOString();
// Apaga os documentos de "colecao" com "campo" < limite (até CONFIG.porTarefa)
async function apagarVencidos(env, colecao, campo, limite, maximo = CONFIG.porTarefa) {
  const lista = await consultar(env, colecao, [[campo, "<", limite]], { limite: maximo, campos: [] });
  await enviarLote(env, lista.map((d) => apagar(env, caminhoDe(d))));
  return lista.length;
}
const TAREFAS = [
  // Orçamentos com 1 ano (apagarEm) + as fotos do pedido e do serviço finalizado deles
  async function orcamentos(env) {
    const lista = await consultar(env, "orcamentos", [["apagarEm", "<", agoraISO()]], { limite: CONFIG.orcamentosPorVez, campos: ["fotos", "fotosServico"] });
    const escritas = [];
    lista.forEach((o) => {
      [...(o.fotos || []), ...(o.fotosServico || [])].forEach((f) => { if (typeof f === "string" && /^[A-Za-z0-9_-]{1,40}$/.test(f)) escritas.push(apagar(env, `fotos/${f}`)); });
      escritas.push(apagar(env, caminhoDe(o)));
    });
    await enviarLote(env, escritas);
    return lista.length;
  },
  (env) => apagarVencidos(env, "avisos", "apagarEm", agoraISO()),            // avisos do sino (30 dias)
  (env) => apagarVencidos(env, "denuncias", "apagarEm", agoraISO()),         // denúncias (1 ano)
  (env) => apagarVencidos(env, "contatosPar", "apagarEm", agoraISO()),       // anti-spam (30 dias)
  (env) => apagarVencidos(env, "convites", "apagarEm", agoraISO()),          // convites de funcionário (7 dias)
  (env) => apagarVencidos(env, "registros", "apagarEm", agoraISO()),         // registro do adm (5 anos)
  (env) => apagarVencidos(env, "cotas", "dia", antesDe(CONFIG.diasCotas)),   // limites por dia antigos
  (env) => apagarVencidos(env, "cadastrosPendentes", "criadoEm", antesDe(CONFIG.diasNaoConfirmado)),
  // Logins que NUNCA confirmaram o e-mail há mais de 7 dias (sem perfil): apaga o login e o cadastro pendente
  async function contasNaoConfirmadas(env, estado) {
    const pid = conta(env).project_id;
    const pagina = estado.authPagina ? `&nextPageToken=${encodeURIComponent(estado.authPagina)}` : "";
    const r = await chamar(env, `https://identitytoolkit.googleapis.com/v1/projects/${pid}/accounts:batchGet?maxResults=300${pagina}`, undefined, "GET");
    const limite = Date.now() - CONFIG.diasNaoConfirmado * DIA;
    let candidatos = (r.users || []).filter((u) => u.emailVerified !== true && Number(u.createdAt || 0) < limite).map((u) => u.localId);
    estado.authPagina = r.nextPageToken || "";                // próxima página na próxima vez (ou recomeça)
    if (!candidatos.length) return 0;
    const perfis = await lerVarios(env, candidatos.map((u) => `usuarios/${u}`));   // segurança: nunca apaga quem tem perfil
    candidatos = candidatos.filter((u) => !perfis[`usuarios/${u}`]);
    if (!candidatos.length) return 0;
    await chamar(env, `https://identitytoolkit.googleapis.com/v1/projects/${pid}/accounts:batchDelete`, { localIds: candidatos, force: true });
    await enviarLote(env, candidatos.map((u) => apagar(env, `cadastrosPendentes/${u}`)));
    return candidatos.length;
  }
];
const NOMES = ["orcamentos", "avisos", "denuncias", "contatosPar", "convites", "registros", "cotas", "cadastrosPendentes", "contasNaoConfirmadas"];
async function limpeza(env, hora = new Date().getUTCHours(), dia = new Date().getUTCDate()) {
  const estado = (await lerVarios(env, ["sistema/limpeza"]))["sistema/limpeza"] || {};
  const i = (hora + dia) % TAREFAS.length;                    // rodízio que muda de dia para dia
  let apagados = 0, erro = "";
  try { apagados = await TAREFAS[i](env, estado); }
  catch (e) { erro = String(e.message || e).slice(0, 300); }
  const ultimas = { ...(estado.ultimas || {}), [NOMES[i]]: { em: agoraISO(), apagados, erro } };
  await enviarLote(env, [atualizar(env, "sistema/limpeza", { ultimaEm: agoraISO(), tarefa: NOMES[i], apagados, erro, authPagina: estado.authPagina || "", ultimas })]);
  return { tarefa: NOMES[i], apagados, erro };
}

/* ---------- 7. ENTRADA DO CLOUDFLARE ---------- */
export default {
  async scheduled(evento, env, ctx) {
    pedidos = 0;
    const quando = new Date(evento.scheduledTime || Date.now());
    const tarefa = quando.getUTCMinutes() === CONFIG.minutoLimpeza ? limpeza(env, quando.getUTCHours(), quando.getUTCDate()) : avisosNoCelular(env);
    ctx.waitUntil(tarefa.then((r) => console.log("[S.D]", JSON.stringify(r))).catch((e) => console.error("[S.D] erro:", e.message || e)));
  },
  // Sem página pública: qualquer visita recebe 404
  async fetch() { return new Response("S.D", { status: 404 }); }
};
// Só para os testes automatizados (node): não muda nada no Cloudflare
export const __teste = { avisosNoCelular, limpeza, TAREFAS, NOMES, CONFIG, zerar: () => { pedidos = 0; cache = { conta: null, chave: null, token: "", expira: 0 }; }, contador: () => pedidos };

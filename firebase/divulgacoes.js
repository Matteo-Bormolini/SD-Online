/* =====================================================================
   S.D — DIVULGAÇÕES DA HOME (firebase/divulgacoes.js) · v0.8.2 / v0.8.5
   Lê do banco (coleção "divulgacoes") o que aparece na Home:
   PRESTADOR (v0.8.5)
     • comunicado com publico "todos"                → Comunicados da S.D
     • comunicado com publico "geral" ou "atividades" → Divulgações (só prestadores)
     • evento     → Agenda de eventos
     • grupo      → Grupos e comunidades
   CLIENTE CPF/CNPJ (v0.8.5)
     • comunicado com publico "clientes" ou "todos" → Comunicados da S.D
     • anuncio (sempre publico "clientes") → Anúncios (etiqueta "Anúncio" sempre;
       quem anuncia fica no campo "organizador")

   Quem cadastra: SÓ o adm (por enquanto pelo Firebase Console; modelo dos
   campos em firebase/README.md). Nada de dados fictícios aqui.

   Público de cada divulgação:
     publico: "geral"      → todos os prestadores
     publico: "atividades" → só quem tem uma das "atividades" como área de
                             atuação ou atividade secundária (mesmos nomes da
                             lista única de serviços: configuracoes/config.js)
     publico: "clientes"   → clientes CPF e CNPJ (v0.8.5; só comunicado e anúncio)
     publico: "todos"      → TODOS os usuários logados: clientes e prestadores (v0.8.5; só comunicado,
                             ex.: "o site ficará fora do ar dia 25/12")

   Segurança: as REGRAS do banco (área 80) só deixam o prestador ler o que
   está "publicado" e é do público dele. Este arquivo ainda confere e limpa
   cada campo (o console do Firebase não passa pelas regras).
   LGPD: lê só a área de atuação e as atividades secundárias do PRÓPRIO
   prestador (para escolher os eventos). Não grava nada, não registra quem viu.

   ADM (v0.8.3): a aba "Divulgações" do Perfil do adm (perfil-adm/divulgacoes-adm.js)
   cadastra, edita, publica/suspende/encerra e apaga por aqui. Também cria e apaga
   os EXEMPLOS ILUSTRATIVOS (campo exemplo: true) — apagar antes do lançamento.
   ===================================================================== */
import { db, auth, pronto, meusDados, COLECAO } from "./firebase.js";
import {
  getDocs, collection, query, where, doc, addDoc, setDoc, updateDoc, deleteDoc, writeBatch, serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.14.0/firebase-firestore-lite.js";

/* ---------- 1. LIMITES ← MUDE AQUI (iguais às regras do banco, área 80) ---------- */
const LIMITES = {
  titulo: 120, subtitulo: 160, descricao: 1500, linkTexto: 40, localNome: 120, cidade: 80, endereco: 200,
  buffetEmpresa: 120, estacionamentoObs: 120, organizador: 120, regiao: 80, link: 500, imagem: 300000,
  atividades: 10, porTipo: 30        // máximo de cartões por seção
};
const TIPOS = ["evento", "grupo", "comunicado", "anuncio"];   // v0.8.5: anuncio (só clientes)
const PUBLICOS = ["todos", "geral", "atividades", "clientes"];
const REDES = ["whatsapp", "telegram", "instagram", "facebook", "youtube", "linkedin", "site"];
// Pasta das imagens enviadas ao GitHub (img-src 'self' na CSP). Outra opção: imagem em texto (data:image/...)
const PASTA_IMAGENS = "fotos/divulgacoes/";

/* ---------- 2. CONFERÊNCIA DOS CAMPOS ---------- */
const texto = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const dataOk = (v) => (typeof v === "string" && /^20\d{2}-[01]\d-[0-3]\d$/.test(v) ? v : "");
const horaOk = (v) => (typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : "");
// Só https (nada de javascript:, http: ou data:)
function linkOk(v) {
  if (typeof v !== "string" || v.length > LIMITES.link) return "";
  try { const u = new URL(v.trim()); return u.protocol === "https:" && !u.username && !u.password ? u.href : ""; }
  catch (_) { return ""; }
}
// Imagem: arquivo da pasta fotos/divulgacoes/ ou imagem em texto (data:image)
function imagemOk(v) {
  if (typeof v !== "string" || !v || v.length > LIMITES.imagem) return "";
  if (/^[a-z0-9-]{1,60}\.(webp|jpg|jpeg|png)$/.test(v)) return PASTA_IMAGENS + v;          // caminho relativo à raiz do site
  if (/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(v)) return v;
  return "";
}
const umDe = (v, lista) => (lista.includes(v) ? v : "");

// Monta um objeto LIMPO (só campos conhecidos). Inválido → null (não aparece).
function limpar(id, d) {
  if (!d || !TIPOS.includes(d.tipo) || d.situacao !== "publicado") return null;
  const titulo = texto(d.titulo, LIMITES.titulo);
  if (!titulo) return null;
  const atividades = Array.isArray(d.atividades) ? d.atividades.filter((a) => typeof a === "string").slice(0, LIMITES.atividades) : [];
  const item = {
    id: String(id), tipo: d.tipo, titulo,
    exemplo: d.exemplo === true,                                      // exemplo ilustrativo (etiqueta na tela)
    publico: ["clientes", "todos"].includes(d.publico) ? d.publico : d.publico === "atividades" && atividades.length ? "atividades" : "geral",
    atividades,
    ordem: Number.isInteger(d.ordem) ? d.ordem : 999,   // sem "ordem" = vai para o fim
    descricao: texto(d.descricao, LIMITES.descricao),
    imagem: imagemOk(d.imagem),
    link: linkOk(d.link),
    linkTexto: texto(d.linkTexto, LIMITES.linkTexto),
    data: dataOk(d.data)
  };
  if (d.tipo === "evento") {
    Object.assign(item, {
      subtitulo: texto(d.subtitulo, LIMITES.subtitulo),
      dataFim: dataOk(d.dataFim),
      horaInicio: horaOk(d.horaInicio), horaFim: horaOk(d.horaFim),
      modalidade: umDe(d.modalidade, ["presencial", "online", "hibrido"]),
      localNome: texto(d.localNome, LIMITES.localNome),
      cidade: texto(d.cidade, LIMITES.cidade),
      uf: typeof d.uf === "string" && /^[A-Z]{2}$/.test(d.uf) ? d.uf : "",
      endereco: texto(d.endereco, LIMITES.endereco),
      buffet: typeof d.buffet === "boolean" ? d.buffet : null,       // null = não informado
      buffetEmpresa: texto(d.buffetEmpresa, LIMITES.buffetEmpresa),
      estacionamento: umDe(d.estacionamento, ["gratuito", "pago", "nao"]),
      estacionamentoObs: texto(d.estacionamentoObs, LIMITES.estacionamentoObs),
      organizador: texto(d.organizador, LIMITES.organizador)
    });
    if (!item.data) return null;                                       // evento sem data não entra na agenda
  }
  if (d.tipo === "grupo") {
    const redes = {};
    if (d.redes && typeof d.redes === "object") REDES.forEach((r) => { const l = linkOk(d.redes[r]); if (l) redes[r] = l; });
    Object.assign(item, {
      redes,
      regiao: texto(d.regiao, LIMITES.regiao),
      cidade: texto(d.cidade, LIMITES.cidade),
      uf: typeof d.uf === "string" && /^[A-Z]{2}$/.test(d.uf) ? d.uf : ""
    });
    if (!Object.keys(redes).length && !item.link) return null;        // grupo sem nenhum canal não serve
  }
  if (d.tipo === "comunicado") item.nivel = d.nivel === "atencao" ? "atencao" : "info";
  if (d.tipo === "anuncio") {                                           // v0.8.5
    if (item.publico !== "clientes") return null;
    item.organizador = texto(d.organizador, LIMITES.organizador);       // quem anuncia
    if (!item.imagem && !item.descricao) return null;                   // anúncio vazio não aparece
  }
  return item;
}

/* ---------- 3. DATAS (hoje no fuso do aparelho, formato AAAA-MM-DD) ---------- */
function hojeISO() {
  const h = new Date();
  return `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, "0")}-${String(h.getDate()).padStart(2, "0")}`;
}

/* ---------- 4. LEITURA PARA QUEM ESTÁ LOGADO ----------
   PRESTADOR — 3 consultas (publico "geral", "todos" e "atividades"); a tela filtra "atividades" pela área
     (o banco não consegue provar "contém uma das minhas atividades" numa consulta → dava permission-denied)
     Resultado: { comunicados (publico "todos"), divulgacoes (comunicado "geral"/"atividades"), eventos, grupos, minhasAtividades, parcial }
   CLIENTE (v0.8.5) — 2 consultas: situacao == "publicado" e publico == "clientes" / "todos"
     Resultado: { avisos, anuncios } */
// Ordem: "ordem" → mais recente → título → id. Desempate FIXO: o adm ("Ver como") vê na mesma ordem
// que o cliente/prestador, mesmo lendo os documentos em outra sequência (v0.8.5, 25/11).
function porOrdem(a, b) {
  return a.ordem - b.ordem || (b.data || "").localeCompare(a.data || "") || a.titulo.localeCompare(b.titulo, "pt-BR") || a.id.localeCompare(b.id);
}
function separarPrestador(todos, minhas, parcial) {
  const hoje = hojeISO();
  // Atividades do prestador que combinam com cada item (para a etiqueta "Para a sua área")
  todos.forEach((i) => { i.paraMim = i.publico === "atividades" ? i.atividades.filter((a) => minhas.includes(a)) : []; });
  const eventos = todos.filter((i) => i.tipo === "evento" && (i.dataFim || i.data) >= hoje)   // já passou = não aparece
    .sort((a, b) => a.data.localeCompare(b.data) || (a.horaInicio || "").localeCompare(b.horaInicio || "") || porOrdem(a, b))
    .slice(0, LIMITES.porTipo);
  const grupos = todos.filter((i) => i.tipo === "grupo")
    .sort((a, b) => a.ordem - b.ordem || a.titulo.localeCompare(b.titulo, "pt-BR") || a.id.localeCompare(b.id)).slice(0, LIMITES.porTipo);
  // v0.8.5: "Comunicados da S.D" = o que vai para TODOS os usuários; "Divulgações" = comunicado só de prestadores
  const comunicados = todos.filter((i) => i.tipo === "comunicado" && i.publico === "todos").sort(porOrdem).slice(0, LIMITES.porTipo);
  const divulgacoes = todos.filter((i) => i.tipo === "comunicado" && (i.publico === "geral" || i.publico === "atividades"))
    .sort(porOrdem).slice(0, LIMITES.porTipo);
  return { comunicados, divulgacoes, eventos, grupos, minhasAtividades: minhas, parcial };
}
function separarCliente(todos) {
  const doCliente = todos.filter((i) => i.publico === "clientes" || i.publico === "todos");
  return {
    avisos: doCliente.filter((i) => i.tipo === "comunicado").sort(porOrdem).slice(0, LIMITES.porTipo),
    anuncios: doCliente.filter((i) => i.tipo === "anuncio").sort(porOrdem).slice(0, LIMITES.porTipo)
  };
}

async function listarParaMim() {
  await pronto;
  if (!auth || !auth.currentUser) return null;
  const eu = await meusDados();
  if (!eu) return null;
  const col = collection(db, COLECAO.divulgacoes);

  // Cliente CPF/CNPJ (v0.8.5): avisos e anúncios
  if (eu.tipo === "cliente-cpf" || eu.tipo === "cliente-cnpj") {
    // Uma consulta que falhar não esconde a outra (igual à Home do prestador)
    const rs = await Promise.allSettled(["clientes", "todos"].map((p) => getDocs(query(col, where("situacao", "==", "publicado"), where("publico", "==", p)))));
    if (rs.every((r) => r.status === "rejected")) throw rs[0].reason;
    rs.filter((r) => r.status === "rejected").forEach((r) => console.warn("[S.D] Comunicados: uma consulta falhou:", r.reason && (r.reason.code || r.reason)));
    return separarCliente(rs.filter((r) => r.status === "fulfilled").flatMap((r) => r.value.docs.map((d) => limpar(d.id, d.data()))).filter(Boolean));
  }
  if (eu.tipo !== "prestador") return null;                            // adm e visitante usam a prévia (listarPrevia)

  const minhas = [eu.areaAtuacao, ...(eu.especialidades || [])]
    .filter((a) => typeof a === "string" && a.trim()).slice(0, 9);
  const publicos = minhas.length ? ["geral", "todos", "atividades"] : ["geral", "todos"];
  const consultas = publicos.map((p) => getDocs(query(col, where("situacao", "==", "publicado"), where("publico", "==", p))));

  const respostas = await Promise.allSettled(consultas);
  if (respostas.every((r) => r.status === "rejected")) throw respostas[0].reason;
  let parcial = false;
  const porId = new Map();
  respostas.forEach((r) => {
    if (r.status === "rejected") { parcial = true; console.warn("[S.D] Divulgações: uma consulta falhou:", r.reason && (r.reason.code || r.reason)); return; }
    r.value.docs.forEach((s) => {
      const item = limpar(s.id, s.data());
      if (item && (item.publico !== "atividades" || item.atividades.some((a) => minhas.includes(a)))) porId.set(item.id, item);
    });
  });
  return separarPrestador([...porId.values()], minhas, parcial);
}

/* ---------- 4b. PRÉVIA DO ADM ("Ver como", v0.8.5) ----------
   O adm lê TUDO (regras: ehAdm) e a tela filtra como cada tipo veria.
   Espelho: usa as MESMAS funções de separar do cliente e do prestador (separarCliente / separarPrestador).
   visao: "cliente" → { avisos, anuncios } · "prestador" → igual à Home do prestador
   (sem área de atuação: mostra o geral e também o de todas as atividades). */
async function listarPrevia(visao) {
  await souAdm();
  const r = await getDocs(query(collection(db, COLECAO.divulgacoes), where("situacao", "==", "publicado")));
  const todos = r.docs.map((d) => limpar(d.id, d.data())).filter(Boolean);
  if (visao === "cliente") return separarCliente(todos);
  return separarPrestador(todos.filter((i) => i.publico !== "clientes"), [], false);
}

/* ---------- 5. ADM: CONFERIR, SALVAR, MUDAR SITUAÇÃO E APAGAR (v0.8.3) ----------
   Mesmas regras do banco (área 80). A tela do adm chama validar() antes de salvar. */
const CAMPOS_TEXTO = ["titulo", "descricao", "linkTexto", "subtitulo", "localNome", "cidade", "endereco",
  "buffetEmpresa", "estacionamentoObs", "organizador", "regiao"];
function validar(d) {
  const erros = {};
  const e = (campo, msg) => { if (!erros[campo]) erros[campo] = msg; };
  if (!TIPOS.includes(d.tipo)) e("tipo", "Escolha o tipo.");
  if (!PUBLICOS.includes(d.publico)) e("publico", "Escolha quem vê.");
  // v0.8.5: anúncio só para clientes; evento e grupo nunca para clientes
  if (d.tipo === "anuncio" && d.publico !== "clientes") e("publico", "Anúncio aparece só para Clientes.");
  if ((d.tipo === "evento" || d.tipo === "grupo") && d.publico === "clientes") e("publico", "Evento e grupo são só para prestadores.");
  if (d.publico === "todos" && d.tipo !== "comunicado") e("publico", "\"Todos os usuários\" é só para comunicados.");
  if (d.tipo === "anuncio" && !d.imagem && !(d.descricao && String(d.descricao).trim())) e("descricao", "Anúncio precisa de imagem ou texto.");
  if (!["publicado", "suspenso", "encerrado"].includes(d.situacao)) e("situacao", "Escolha a situação.");
  if (!d.titulo || !String(d.titulo).trim()) e("titulo", "Informe o título.");
  CAMPOS_TEXTO.forEach((c) => { if (d[c] && String(d[c]).length > LIMITES[c]) e(c, `Máximo de ${LIMITES[c]} caracteres.`); });
  if (d.publico === "atividades" && !(d.atividades || []).length) e("atividades", "Marque pelo menos 1 atividade (ou escolha \"Todos os prestadores\").");
  if ((d.atividades || []).length > LIMITES.atividades) e("atividades", `Máximo de ${LIMITES.atividades} atividades.`);
  ["data", "dataFim"].forEach((c) => { if (d[c] && !dataOk(d[c])) e(c, "Data inválida."); });
  ["horaInicio", "horaFim"].forEach((c) => { if (d[c] && !horaOk(d[c])) e(c, "Hora inválida (HH:MM)."); });
  if (d.tipo === "evento" && !d.data) e("data", "Evento precisa de data.");
  if (d.data && d.dataFim && d.dataFim < d.data) e("dataFim", "A data final é antes da data de início.");
  if (d.link && !linkOk(d.link)) e("link", "Use um link completo começando com https://");
  if (d.uf && !/^[A-Z]{2}$/.test(d.uf)) e("uf", "UF com 2 letras (ex.: SP).");
  if (d.imagem && !imagemOk(d.imagem)) e("imagem", "Imagem inválida (arquivo .webp/.jpg/.png da pasta ou imagem enviada até ~220 KB).");
  if (d.redes) Object.entries(d.redes).forEach(([r, url]) => { if (url && !linkOk(url)) e("rede-" + r, "Link inválido (https://...)."); });
  if (d.tipo === "grupo" && !Object.values(d.redes || {}).some(Boolean) && !d.link) e("rede-whatsapp", "Informe pelo menos 1 link do grupo.");
  return erros;
}
// Monta o documento só com os campos preenchidos (vazio = não grava o campo)
function montarDocumento(d) {
  const r = { tipo: d.tipo, titulo: String(d.titulo).trim(), situacao: d.situacao,
    publico: ["clientes", "todos"].includes(d.publico) ? d.publico : d.publico === "atividades" ? "atividades" : "geral" };
  if (r.publico === "atividades") r.atividades = d.atividades.slice(0, LIMITES.atividades);
  const copiar = ["descricao", "imagem", "link", "linkTexto", "data"];
  if (d.tipo === "evento") copiar.push("subtitulo", "dataFim", "horaInicio", "horaFim", "modalidade", "localNome", "cidade", "uf", "endereco",
    "buffetEmpresa", "estacionamento", "estacionamentoObs", "organizador");
  if (d.tipo === "grupo") copiar.push("regiao", "cidade", "uf");
  if (d.tipo === "comunicado") copiar.push("nivel");
  if (d.tipo === "anuncio") copiar.push("organizador");                 // v0.8.5: quem anuncia
  copiar.forEach((c) => { if (d[c] !== undefined && d[c] !== null && String(d[c]).trim() !== "") r[c] = String(d[c]).trim(); });
  if (d.tipo === "evento" && typeof d.buffet === "boolean") r.buffet = d.buffet;
  if (d.tipo === "evento" && r.buffet !== true) delete r.buffetEmpresa;
  if (d.tipo === "grupo") { const redes = {}; Object.entries(d.redes || {}).forEach(([k, v]) => { if (v) redes[k] = String(v).trim(); }); if (Object.keys(redes).length) r.redes = redes; }
  if (Number.isInteger(d.ordem)) r.ordem = d.ordem;
  if (d.exemplo === true) r.exemplo = true;
  return r;
}
async function souAdm() {
  await pronto;
  const eu = auth && auth.currentUser ? await meusDados() : null;
  // motivo: qual conta o Firebase tem neste navegador (ajuda a Home do adm a explicar o erro)
  if (!eu || eu.tipo !== "adm") throw Object.assign(new Error("Só o administrador."), { code: "permission-denied", motivo: eu ? "conta-" + eu.tipo : "sem-login" });
}
async function listarTodas() {
  await souAdm();
  const r = await getDocs(collection(db, COLECAO.divulgacoes));
  return r.docs.map((s) => ({ id: s.id, ...s.data() }));
}
// v0.9.7: adm com "divulgacoes" + registro do adm no MESMO envio (regras, área 80). Exemplos não precisam.
async function registro() {
  const R = await import("./registro-adm.js");
  await R.papel();
  R.exigir("divulgacoes");
  return R;
}
// id vazio = novo. Devolve o id salvo.
async function salvar(id, dados, criadoEm) {
  await souAdm();
  const erros = validar(dados);
  if (Object.keys(erros).length) throw Object.assign(new Error("Campos com erro."), { code: "campos", erros });
  const R = await registro();
  const ref = id ? doc(db, COLECAO.divulgacoes, id) : doc(collection(db, COLECAO.divulgacoes));
  const lote = writeBatch(db);
  const d = { ...montarDocumento(dados), atualizadoEm: serverTimestamp() };
  const reg = R.registrar(lote, { acao: "divulgacao-salvar", alvoTipo: "divulgacao", alvoId: ref.id, alvoNome: String(d.titulo || "").slice(0, 150), detalhe: id ? "Editou" : "Criou" });
  lote.set(ref, { ...d, criadoEm: id ? (criadoEm || serverTimestamp()) : serverTimestamp(), registroAdm: reg });
  await lote.commit();
  return ref.id;
}
async function mudarSituacao(id, situacao, titulo = "") {
  await souAdm();
  if (!["publicado", "suspenso", "encerrado"].includes(situacao)) throw new Error("Situação inválida.");
  const R = await registro();
  const lote = writeBatch(db);
  const reg = R.registrar(lote, { acao: "divulgacao-situacao", alvoTipo: "divulgacao", alvoId: id, alvoNome: String(titulo).slice(0, 150), detalhe: "Situação: " + situacao });
  lote.update(doc(db, COLECAO.divulgacoes, id), { situacao, atualizadoEm: serverTimestamp(), registroAdm: reg });
  await lote.commit();
}
async function apagar(id, titulo = "") {
  await souAdm();
  const R = await registro();
  const lote = writeBatch(db);
  R.registrar(lote, { acao: "apagar-divulgacao", alvoTipo: "divulgacao", alvoId: id, alvoNome: String(titulo).slice(0, 150) }, "divulgacao_" + id);
  lote.delete(doc(db, COLECAO.divulgacoes, id));
  await lote.commit();
}

/* ---------- 6. EXEMPLOS ILUSTRATIVOS (só para visualizar; apagar antes do lançamento) ----------
   Datas contadas a partir de hoje, para não "vencerem". Imagens: fotos/divulgacoes/exemplo-*.webp */
function diaMais(n) { const h = new Date(); h.setDate(h.getDate() + n); return `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, "0")}-${String(h.getDate()).padStart(2, "0")}`; }
function exemplos() {
  const ex = (o) => ({ situacao: "publicado", publico: "geral", exemplo: true, ...o });
  return [
    ex({ tipo: "comunicado", publico: "todos", nivel: "atencao", data: diaMais(0), ordem: 0, titulo: "Exemplo: manutenção programada",
      descricao: "Exemplo ilustrativo. Na madrugada de sábado, das 2h às 4h, o site pode ficar fora do ar por alguns minutos." }),
    ex({ tipo: "comunicado", publico: "todos", nivel: "info", data: diaMais(-1), ordem: 1, titulo: "Exemplo: nova página inicial para prestadores",
      descricao: "Exemplo ilustrativo. Aqui aparecem eventos, grupos e comunidades da sua área. Contatos e orçamentos continuam no seu perfil." }),
    ex({ tipo: "comunicado", publico: "geral", nivel: "info", data: diaMais(0), ordem: 0, titulo: "Exemplo: complete seu perfil",
      descricao: "Exemplo ilustrativo (só prestadores). Perfis com foto, horário de atendimento e fotos de trabalhos aparecem melhor na busca dos clientes." }),
    ex({ tipo: "evento", titulo: "Exemplo: Encontro de Empreendedores da Zona Sul", subtitulo: "Networking entre prestadores de serviço e pequenas empresas",
      data: diaMais(10), horaInicio: "19:00", horaFim: "22:00", modalidade: "presencial", localNome: "Centro de Convenções Exemplo",
      cidade: "São Paulo", uf: "SP", endereco: "Av. Exemplo, 1000 — Santo Amaro", buffet: true, buffetEmpresa: "Buffet Exemplo",
      estacionamento: "pago", estacionamentoObs: "R$ 15 o período", organizador: "Associação Comercial Exemplo", imagem: "exemplo-networking.webp",
      link: "https://example.com/", linkTexto: "Fazer inscrição",
      descricao: "Evento fictício, só para visualizar a página.\n\nProgramação: 19h recepção · 19h30 roda de conversa · 21h networking livre." }),
    ex({ tipo: "evento", publico: "atividades", atividades: ["Elétrica", "Iluminação e quadros elétricos"], titulo: "Exemplo: Palestra NR-10 na prática",
      subtitulo: "Segurança em instalações elétricas para pequenas equipes", data: diaMais(5), horaInicio: "19:30", horaFim: "21:00",
      modalidade: "online", organizador: "Escola Técnica Exemplo", imagem: "exemplo-nr10.webp", link: "https://example.com/", linkTexto: "Assistir ao vivo",
      descricao: "Evento fictício (só para prestadores de Elétrica)." }),
    ex({ tipo: "evento", publico: "atividades", atividades: ["Marcenaria"], titulo: "Exemplo: Feira de Marcenaria e Acabamentos",
      subtitulo: "Máquinas, ferragens e novidades em MDF", data: diaMais(17), dataFim: diaMais(19), horaInicio: "10:00", horaFim: "18:00",
      modalidade: "presencial", localNome: "Pavilhão Exemplo", cidade: "Campinas", uf: "SP", buffet: false, estacionamento: "gratuito",
      organizador: "Sindicato Exemplo", imagem: "exemplo-marcenaria.webp", link: "https://example.com/",
      descricao: "Evento fictício (só para prestadores de Marcenaria)." }),
    ex({ tipo: "evento", titulo: "Exemplo: Rodada de negócios com condomínios", data: diaMais(30), horaInicio: "14:00", modalidade: "hibrido",
      localNome: "Auditório Exemplo", cidade: "Santo André", uf: "SP", organizador: "Rede de Síndicos Exemplo",
      descricao: "Evento fictício. Síndicos apresentam as necessidades de manutenção do próximo ano." }),
    ex({ tipo: "grupo", ordem: 1, titulo: "Exemplo: Empreendedores da Manutenção", regiao: "Grande São Paulo",
      descricao: "Grupo fictício para trocar indicações de fornecedores e dicas de gestão.",
      redes: { whatsapp: "https://example.com/whatsapp", instagram: "https://example.com/instagram", youtube: "https://example.com/youtube" } }),
    ex({ tipo: "grupo", ordem: 2, publico: "atividades", atividades: ["Elétrica"], titulo: "Exemplo: Comunidade de Eletricistas", cidade: "São Paulo", uf: "SP",
      descricao: "Grupo fictício: dúvidas técnicas, normas e materiais.", redes: { telegram: "https://example.com/telegram", site: "https://example.com/" } }),
    ex({ tipo: "grupo", ordem: 3, publico: "atividades", atividades: ["Marcenaria"], titulo: "Exemplo: Marceneiros e Moveleiros", imagem: "exemplo-grupo-marcenaria.webp",
      descricao: "Grupo fictício: projetos, ferramentas e fornecedores.", redes: { instagram: "https://example.com/instagram", whatsapp: "https://example.com/whatsapp" } }),
    // v0.8.5: Home dos CLIENTES (Comunicados da S.D + Anúncios)
    ex({ tipo: "comunicado", publico: "clientes", nivel: "info", data: diaMais(0), ordem: 0, titulo: "Exemplo: como pedir orçamento",
      descricao: "Exemplo ilustrativo. Escolha o tipo de serviço, veja os prestadores mais perto e chame pelo WhatsApp. Os orçamentos ficam no seu perfil, em Serviços." }),
    ex({ tipo: "comunicado", publico: "clientes", nivel: "atencao", data: diaMais(-2), ordem: 1, titulo: "Exemplo: cuidado com pagamentos adiantados",
      descricao: "Exemplo ilustrativo. A S.D não cobra nem recebe pagamentos. Combine preço e forma de pagamento direto com o prestador." }),
    ex({ tipo: "anuncio", publico: "clientes", ordem: 0, titulo: "Exemplo: Loja de Materiais Exemplo", organizador: "Loja Exemplo",
      imagem: "exemplo-marcenaria.webp", link: "https://example.com/", linkTexto: "Ver ofertas",
      descricao: "Anúncio fictício. 10% de desconto em tintas e ferragens nesta semana." }),
    ex({ tipo: "anuncio", publico: "clientes", ordem: 1, titulo: "Exemplo: Seguro residencial Exemplo", organizador: "Corretora Exemplo",
      link: "https://example.com/", linkTexto: "Saiba mais",
      descricao: "Anúncio fictício. Proteja sua casa ou condomínio com assistência 24 horas." })
  ];
}
// v0.9.7: envios de até 4 (cada gravação confere a permissão do adm; o Firebase aceita até 20 consultas por envio)
const POR_LOTE = 4;
async function emLotes(itens, colocar) {
  for (let i = 0; i < itens.length; i += POR_LOTE) {
    const lote = writeBatch(db);
    itens.slice(i, i + POR_LOTE).forEach((x) => colocar(lote, x));
    await lote.commit();
  }
}
async function criarExemplos() {
  await souAdm();
  await emLotes(exemplos(), (lote, e) => lote.set(doc(collection(db, COLECAO.divulgacoes)), { ...montarDocumento(e), criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp() }));
}
async function apagarExemplos() {
  await souAdm();
  const r = await getDocs(query(collection(db, COLECAO.divulgacoes), where("exemplo", "==", true)));
  if (!r.size) return 0;
  await emLotes(r.docs, (lote, s) => lote.delete(s.ref));
  return r.size;
}

/* ---------- 7. EXPORTA PARA AS TELAS (home/home-prestador.js, home/home.js e perfil-adm/divulgacoes-adm.js) ---------- */
window.SDDivulgacoes = Object.freeze({
  listarParaMim, listarPrevia, PASTA_IMAGENS, LIMITES,
  adm: Object.freeze({ validar, listarTodas, salvar, mudarSituacao, apagar, criarExemplos, apagarExemplos })
});
document.dispatchEvent(new CustomEvent("sd:divulgacoes-pronto"));

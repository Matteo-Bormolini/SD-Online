/* =====================================================================
   S.D — HIERARQUIA, PERMISSÕES E REGISTRO DO ADM (firebase/registro-adm.js) · v0.9.7
   Carregado por firebase/firebase.js SÓ no Perfil do adm (e quando um comando do site muda).

   Hierarquia (quem manda é o BANCO: firebase/firestore.rules, áreas 01b, 20 e 96):
     Cliente (cliente-cpf) · Empresa (cliente-cnpj) · Prestador · Administrador (adm) · Master
     - Ninguém muda o próprio tipo nem as próprias permissões.
     - Master = a conta cujo UID está nas regras (MASTER_UID). Só ele dá permissões aos adms,
       suspende/reativa adms e encerra a sessão deles. Ninguém exclui nem suspende o Master pelo site.
     - Adm comum: só faz o que o Master ligou (PERMISSOES abaixo). Sem permissão = o banco recusa.

   Registro (coleção "registros"): toda ação do adm grava QUEM fez, O QUÊ, QUANDO, em QUEM e o motivo,
   no MESMO envio da mudança (as regras conferem). Ninguém muda nem apaga um registro pelo site.

   Ações críticas (excluir conta, permissões, comandos do site): pedem a senha de novo
   (vale por MINUTOS_CONFIRMAR_SENHA minutos). As regras conferem a hora em que a senha foi digitada.
   ===================================================================== */
import { db, auth, pronto, meusDados, mensagemErro, COLECAO } from "./firebase.js";
import {
  doc, getDocs, updateDoc, writeBatch, collection, query, where, orderBy, limit, serverTimestamp, Timestamp, deleteField
} from "https://www.gstatic.com/firebasejs/12.14.0/firebase-firestore-lite.js";
import { EmailAuthProvider, reauthenticateWithCredential } from "https://www.gstatic.com/firebasejs/12.14.0/firebase-auth.js";

/* ---------- 1. CONFIGURAÇÃO ← MUDE AQUI junto com firebase/firestore.rules (área 00 e 01b) ---------- */
export const PERMISSOES = {
  contas:      { nome: "Contas",              oQueFaz: "Ver as contas e cuidar delas: suspender, reativar, Verificado, Destaque, corrigir dados, encerrar sessões, link de nova senha e liberar acesso." },
  excluir:     { nome: "Excluir contas",      oQueFaz: "Excluir a conta inteira de um cliente ou prestador (só depois de suspender, com motivo e a senha)." },
  moderar:     { nome: "Moderação",           oQueFaz: "Denúncias, apagar avaliações e fotos indevidas e ver os sinais de fraude." },
  comandos:    { nome: "Comandos do site",    oQueFaz: "Ligar e desligar os comandos que valem para o site todo (ex.: Conferir CPF e CNPJ)." },
  divulgacoes: { nome: "Divulgações",         oQueFaz: "Comunicados, anúncios, eventos e grupos da página inicial." },
  indicadores: { nome: "Indicadores",         oQueFaz: "Ver os números do site e publicar o tempo de resposta dos prestadores." },
  registro:    { nome: "Registro de todos",   oQueFaz: "Ver o registro de ações de todos os adms (cada adm sempre vê o próprio)." }
};
export const MINUTOS_CONFIRMAR_SENHA = 15;    // igual às regras (MINUTOS_CONFIRMAR_SENHA)
const ANOS_GUARDAR = 5;                       // registro guardado por 5 anos (apagarEm: referência para limpeza manual)
// Nomes das ações para a tela (a chave vai para o banco)
export const ACOES = {
  "suspender": "Suspendeu a conta", "reativar": "Reativou a conta", "verificado": "Mudou o selo Verificado",
  "destaque": "Mudou o Destaque", "editar": "Corrigiu dados da conta", "encerrar-sessoes": "Encerrou as sessões",
  "link-senha": "Enviou link de nova senha", "excluir-conta": "Excluiu a conta", "liberar-documento": "Liberou CPF/CNPJ",
  "apagar-pendente": "Apagou cadastro pendente", "comando": "Mudou comando do site", "permissoes": "Mudou permissões de adm",
  "suspender-adm": "Suspendeu um adm", "reativar-adm": "Reativou um adm", "divulgacao-salvar": "Salvou divulgação",
  "divulgacao-situacao": "Mudou situação da divulgação", "apagar-divulgacao": "Apagou divulgação", "denuncia": "Resolveu denúncia",
  "apagar-denuncia": "Apagou denúncia", "apagar-avaliacao": "Apagou avaliação", "apagar-foto": "Apagou foto",
  "tempo-resposta": "Publicou tempo de resposta", "conferir-cnpj": "Conferiu CNPJ na Receita"
};

/* ---------- 2. QUEM SOU EU (adm, Master e permissões) ---------- */
let cachePapel = null;
let nomeEu = "";
// A marca "master" (só para a tela) é gravada pela própria conta: as regras só aceitam true na conta do MASTER_UID.
// Tenta 1 vez por página aberta (adm comum recebe "não permitido", sem efeito nenhum).
async function marcarMaster(eu) {
  try { await updateDoc(doc(db, COLECAO.usuarios, eu.uid), { master: true }); return true; } catch (_) { return false; }
}
export async function papel(forcar = false) {
  await pronto;
  if (cachePapel && !forcar) return cachePapel;
  const eu = await meusDados(forcar).catch(() => null);
  if (!eu || eu.tipo !== "adm") { cachePapel = { adm: false, master: false, permissoes: {}, uid: eu ? eu.uid : "" }; return cachePapel; }
  nomeEu = String(eu.nome || "").slice(0, 120);
  let master = eu.master === true;
  if (!master) master = await marcarMaster(eu);
  const permissoes = {};
  Object.keys(PERMISSOES).forEach((p) => { permissoes[p] = master || !!(eu.permissoes && eu.permissoes[p] === true); });
  // semPermissoes = adm que o Master ainda não configurou (a tela mostra só Perfil e Segurança)
  cachePapel = { adm: true, master, permissoes, uid: eu.uid, nome: nomeEu, semPermissoes: !master && !Object.values(permissoes).some(Boolean) };
  return cachePapel;
}
export const pode = (p) => !!(cachePapel && cachePapel.adm && (cachePapel.master || cachePapel.permissoes[p]));
export const souMaster = () => !!(cachePapel && cachePapel.master);
function exigir(p) {
  if (p === "master" ? !souMaster() : !pode(p)) {
    throw Object.assign(new Error(p === "master" ? "Só o Master pode fazer isso." : `Falta a permissão "${(PERMISSOES[p] || {}).nome || p}". Peça ao Master.`), { code: "SEM_PERMISSAO" });
  }
}
export { exigir };

/* ---------- 3. REGISTRO ---------- */
const corta = (v, n) => String(v == null ? "" : v).trim().slice(0, n);
// Põe o registro no lote e devolve o id (a mudança leva registroAdm = id, conferido pelas regras)
export function registrar(lote, { acao, alvoTipo, alvoId, alvoNome = "", motivo = "", detalhe = "" }, idFixo = "") {
  const u = auth && auth.currentUser;
  if (!u) throw Object.assign(new Error("Sua sessão terminou. Entre de novo."), { code: "SEM_LOGIN" });
  const ref = idFixo ? doc(db, COLECAO.registros, idFixo) : doc(collection(db, COLECAO.registros));
  lote.set(ref, {
    por: u.uid, porNome: nomeEu, acao, alvoTipo, alvoId: corta(alvoId, 160), alvoNome: corta(alvoNome, 150),
    motivo: corta(motivo, 300), detalhe: corta(detalhe, 500), em: serverTimestamp(),
    apagarEm: Timestamp.fromMillis(Date.now() + ANOS_GUARDAR * 365.25 * 24 * 60 * 60 * 1000)
  });
  return ref.id;
}
// Registro sozinho (ex.: link de nova senha, que não grava nada no banco; ou "exclusao_<uid>" antes de apagar)
export async function registrarSozinho(dados, idFixo = "") {
  const lote = writeBatch(db);
  const id = registrar(lote, dados, idFixo);
  await lote.commit();
  return id;
}
// Lista: quem tem "registro" (ou o Master) vê tudo; os demais, só os próprios
export async function listarRegistros(max = 300) {
  await pronto;
  const p = await papel();
  if (!p.adm) return [];
  const q = (p.master || p.permissoes.registro)
    ? query(collection(db, COLECAO.registros), orderBy("em", "desc"), limit(max))
    : query(collection(db, COLECAO.registros), where("por", "==", p.uid), limit(max));
  const r = await getDocs(q);
  const ms = (t) => (t && typeof t.toMillis === "function" ? t.toMillis() : 0);
  return r.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => ms(b.em) - ms(a.em));
}

/* ---------- 4. CONFIRMAR A SENHA (ações críticas) ----------
   Abre um pop-up do site pedindo a senha (o navegador pode preencher). A senha vai direto
   para o Firebase (reautenticação) e não fica guardada em lugar nenhum. */
function pedirSenha(motivo) {
  return new Promise((ok) => {
    const U = window.SDUtil;
    const novo = (tag, atributos = {}, filhos = []) => {
      const e = document.createElement(tag);
      Object.entries(atributos).forEach(([k, v]) => e.setAttribute(k, v));
      [].concat(filhos).forEach((f) => e.append(f));
      return e;
    };
    const anterior = document.getElementById("sd-confirmar-senha");
    if (anterior) anterior.remove();
    const campo = novo("input", { type: "password", id: "sd-confirmar-senha-campo", autocomplete: "current-password", required: "" });
    const msg = novo("div", { class: "mensagem", role: "alert" });
    const confirmar = novo("button", { type: "submit", class: "btn btn-principal" }, ["Confirmar"]);
    const cancelar = novo("button", { type: "button", class: "btn" }, ["Cancelar"]);
    const form = novo("form", { novalidate: "" }, [
      novo("div", { class: "campo" }, [novo("label", { for: "sd-confirmar-senha-campo" }, ["Sua senha"]), campo]),
      msg, novo("div", { class: "modal-acoes" }, [cancelar, confirmar])
    ]);
    const janela = novo("dialog", { class: "modal", id: "sd-confirmar-senha", "aria-labelledby": "sd-confirmar-senha-titulo" }, [
      novo("h2", { id: "sd-confirmar-senha-titulo" }, ["Confirme sua senha"]),
      novo("p", {}, [`${motivo}. Por segurança, ações importantes pedem a senha de novo (vale por ${MINUTOS_CONFIRMAR_SENHA} minutos).`]),
      form
    ]);
    let feito = false;
    cancelar.addEventListener("click", () => janela.close());
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const senha = campo.value;
      if (!senha) { msg.className = "mensagem atencao"; msg.textContent = "Digite a senha."; campo.focus(); return; }
      confirmar.disabled = true;
      try {
        const u = auth.currentUser;
        await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, senha));
        await u.getIdToken(true);                     // o banco passa a ver a hora nova da senha
        feito = true;
        janela.close();
      } catch (erro) {
        confirmar.disabled = false;
        campo.value = "";
        msg.className = "mensagem erro";
        msg.textContent = mensagemErro(erro);
        campo.focus();
      }
    });
    janela.addEventListener("close", () => { janela.remove(); ok(feito); }, { once: true });
    document.body.append(janela);
    if (U && U.ligarPopup) U.ligarPopup(janela);
    janela.showModal();
    campo.focus();
  });
}
export async function exigirSenhaRecente(motivo) {
  await pronto;
  const u = auth && auth.currentUser;
  if (!u) throw Object.assign(new Error("Sua sessão terminou. Entre de novo."), { code: "SEM_LOGIN" });
  let login = 0;
  try { login = Date.parse((await u.getIdTokenResult()).authTime) || 0; } catch (_) { /* pede a senha */ }
  if (Date.now() - login < (MINUTOS_CONFIRMAR_SENHA - 1) * 60 * 1000) return;   // 1 min de folga
  if (!(await pedirSenha(motivo))) throw Object.assign(new Error("Ação cancelada: a senha não foi confirmada."), { code: "CANCELADO" });
}

/* ---------- 5. EQUIPE (só o Master) ---------- */
export async function listarAdms() {
  await papel();
  exigir("master");
  const r = await getDocs(query(collection(db, COLECAO.usuarios), where("tipo", "==", "adm")));
  return r.docs.map((d) => ({ uid: d.id, ...d.data() }));
}
const nomeDe = (a) => corta(a.nome || a.email || a.uid, 150);
// permissoes = { contas: true, ... } (só as chaves de PERMISSOES)
export async function salvarPermissoes(adm, permissoes) {
  await papel();
  exigir("master");
  if (adm.uid === cachePapel.uid) throw Object.assign(new Error("O Master já tem todas as permissões."), { code: "ALVO_EU" });
  const limpo = {};
  Object.keys(PERMISSOES).forEach((p) => { limpo[p] = permissoes[p] === true; });
  await exigirSenhaRecente("Mudar as permissões de um administrador");
  const lote = writeBatch(db);
  const ligadas = Object.keys(limpo).filter((p) => limpo[p]).map((p) => PERMISSOES[p].nome).join(", ") || "nenhuma";
  const id = registrar(lote, { acao: "permissoes", alvoTipo: "adm", alvoId: adm.uid, alvoNome: nomeDe(adm), detalhe: "Permissões: " + ligadas });
  lote.update(doc(db, COLECAO.usuarios, adm.uid), { permissoes: limpo, registroAdm: id, atualizadoEm: serverTimestamp() });
  await lote.commit();
  return limpo;
}
export async function suspenderAdm(adm, suspender, motivo = "") {
  await papel();
  exigir("master");
  await exigirSenhaRecente(suspender ? "Suspender um administrador" : "Reativar um administrador");
  const lote = writeBatch(db);
  const id = registrar(lote, { acao: suspender ? "suspender-adm" : "reativar-adm", alvoTipo: "adm", alvoId: adm.uid, alvoNome: nomeDe(adm), motivo });
  lote.update(doc(db, COLECAO.usuarios, adm.uid), suspender
    ? { suspenso: true, suspensoEm: serverTimestamp(), suspensoMotivo: corta(motivo, 200), registroAdm: id, atualizadoEm: serverTimestamp() }
    : { suspenso: false, suspensoEm: deleteField(), suspensoMotivo: deleteField(), registroAdm: id, atualizadoEm: serverTimestamp() });
  await lote.commit();
}
export async function encerrarSessoesAdm(adm) {
  await papel();
  exigir("master");
  await exigirSenhaRecente("Encerrar as sessões de um administrador");
  const lote = writeBatch(db);
  const id = registrar(lote, { acao: "encerrar-sessoes", alvoTipo: "adm", alvoId: adm.uid, alvoNome: nomeDe(adm) });
  lote.update(doc(db, COLECAO.usuarios, adm.uid), { sessoesDesde: serverTimestamp(), registroAdm: id, atualizadoEm: serverTimestamp() });
  await lote.commit();
}

/* ---------- 6. PARA AS TELAS ---------- */
window.SDRegistroAdm = Object.freeze({
  PERMISSOES, ACOES, MINUTOS_CONFIRMAR_SENHA, papel, pode, souMaster, exigir,
  registrar, registrarSozinho, listarRegistros, exigirSenhaRecente,
  listarAdms, salvarPermissoes, suspenderAdm, encerrarSessoesAdm
});
document.dispatchEvent(new CustomEvent("sd:registro-adm-pronto"));

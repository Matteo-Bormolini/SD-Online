/* =====================================================================
   S.D — AVISOS NO CELULAR (firebase/push.js) · v0.9.7
   Liga/desliga, POR APARELHO, os avisos (push) de contato, orçamento e respostas.
   Grátis: Firebase Cloud Messaging (FCM). Quem ENVIA é o servidor de avisos
   (servidor/cloudflare-worker.js, roda a cada minuto). O aviso chega em ~1 a 2 minutos.

   Banco: tokensPush/{uid} = { tokens: [{ t, em, nav }] (até 5 aparelhos), atualizadoEm } (regras 61).
   O aviso diz só o tipo e o serviço (ex.: "Novo contato · Pintura"), sem nome nem telefone.

   PRECISA (uma vez, pelo Matteo):
     1. Firebase → Configurações do projeto → Cloud Messaging → Certificados push da Web → Gerar par de chaves.
     2. Copiar a chave PÚBLICA e colar em configuracoes/config.js → push.chaveVapid.
   Sem a chave, o bloco não aparece (nada quebra).
   iPhone/iPad (iOS 16.4+): só funciona com a S.D adicionada à Tela de Início e aberta pelo ícone.
   ===================================================================== */
import { db, auth, pronto, COLECAO, erro, mensagemErro } from "./firebase.js";
import { getApp } from "https://www.gstatic.com/firebasejs/12.14.0/firebase-app.js";
import { doc, getDoc, setDoc, deleteDoc, serverTimestamp, Timestamp } from "https://www.gstatic.com/firebasejs/12.14.0/firebase-firestore-lite.js";

const MAX_APARELHOS = 5;                    // igual às regras (área 61)
const CHAVE_LOCAL = "sd-push-token";        // token DESTE aparelho (para desligar e mostrar a situação)
const chaveVapid = () => (window.SD && window.SD.config && window.SD.config.push && window.SD.config.push.chaveVapid) || "";
const urlSite = (rel) => new URL(window.SD.caminho(rel), location.href).href;

/* ---------- 1. APOIO ---------- */
let modulo = null;
const fcm = async () => (modulo ||= await import("https://www.gstatic.com/firebasejs/12.14.0/firebase-messaging.js"));
const lerLocal = () => { try { return localStorage.getItem(CHAVE_LOCAL) || ""; } catch (_) { return ""; } };
const gravarLocal = (t) => { try { if (t) localStorage.setItem(CHAVE_LOCAL, t); else localStorage.removeItem(CHAVE_LOCAL); } catch (_) { /* sem armazenamento */ } };
export const ehIphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
export const abertoComoApp = () => !!(window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
function navegador() {
  const u = navigator.userAgent;
  const so = /Android/.test(u) ? "Android" : ehIphone() ? "iPhone" : /Windows/.test(u) ? "Windows" : /Mac/.test(u) ? "Mac" : "Outro";
  const nav = /Edg\//.test(u) ? "Edge" : /Firefox\//.test(u) ? "Firefox" : /Chrome\//.test(u) ? "Chrome" : /Safari\//.test(u) ? "Safari" : "Navegador";
  return `${nav} · ${so}`.slice(0, 40);
}
export async function suportado() {
  if (!chaveVapid() || !("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return false;
  try { return await (await fcm()).isSupported(); } catch (_) { return false; }
}
// Registra o service worker da RAIZ do site e espera ficar ativo
async function registro() {
  const reg = await navigator.serviceWorker.register(urlSite("firebase-messaging-sw.js"), { scope: urlSite("") });
  if (reg.active) return reg;
  const sw = reg.installing || reg.waiting;
  await new Promise((ok) => {
    if (!sw) { ok(); return; }
    const t = setTimeout(ok, 8000);
    sw.addEventListener("statechange", () => { if (sw.state === "activated") { clearTimeout(t); ok(); } });
  });
  return reg;
}
const refTokens = () => doc(db, COLECAO.tokensPush, auth.currentUser.uid);
async function lerTokens() {
  const s = await getDoc(refTokens()).catch(() => null);
  return s && s.exists() && Array.isArray(s.data().tokens) ? s.data().tokens : [];
}
async function gravarTokens(lista) {
  if (!lista.length) { await deleteDoc(refTokens()); return; }
  await setDoc(refTokens(), { tokens: lista.slice(-MAX_APARELHOS), atualizadoEm: serverTimestamp() });
}

/* ---------- 2. LIGAR, DESLIGAR, TESTAR ---------- */
// "ligado" | "desligado" | "bloqueado" (o navegador negou) | "indisponivel"
export async function situacao() {
  if (!(await suportado())) return "indisponivel";
  if (Notification.permission === "denied") return "bloqueado";
  return Notification.permission === "granted" && lerLocal() ? "ligado" : "desligado";
}
export async function ligar() {
  await pronto;
  if (!auth.currentUser) throw erro("SEM_LOGIN");
  if (!(await suportado())) throw erro("PUSH_INDISPONIVEL");
  const permissao = await Notification.requestPermission();        // precisa ser no clique da pessoa
  if (permissao !== "granted") throw erro("PUSH_NEGADO");
  const reg = await registro();
  const M = await fcm();
  const token = await M.getToken(M.getMessaging(getApp()), { vapidKey: chaveVapid(), serviceWorkerRegistration: reg });
  if (!token) throw erro("PUSH_INDISPONIVEL");
  const antigo = lerLocal();
  const lista = (await lerTokens()).filter((x) => x.t !== token && x.t !== antigo);
  lista.push({ t: token, em: Timestamp.now(), nav: navegador() });
  await gravarTokens(lista);
  gravarLocal(token);
  return token;
}
export async function desligar() {
  await pronto;
  const token = lerLocal();
  if (auth.currentUser) {
    const lista = (await lerTokens()).filter((x) => x.t !== token);
    await gravarTokens(lista);
  }
  try { const M = await fcm(); await M.deleteToken(M.getMessaging(getApp())); } catch (_) { /* já estava sem token */ }
  gravarLocal("");
}
// Mostra um aviso de exemplo NESTE aparelho (confere se o sistema deixa aparecer)
export async function testar() {
  const reg = await registro();
  await reg.showNotification("S.D — avisos ligados", {
    body: "É assim que os avisos de contato e orçamento vão aparecer neste aparelho.",
    icon: urlSite("fotos/marca/icone-app-192.png"), badge: urlSite("fotos/marca/favicon.png"), tag: "sd-teste", lang: "pt-BR"
  });
}

/* ---------- 3. BLOCO NA TELA (perfis e perfil do funcionário) ---------- */
function el(tag, atributos = {}, filhos = []) {
  const e = document.createElement(tag);
  Object.entries(atributos).forEach(([k, v]) => { if (v !== false && v != null) e.setAttribute(k, v === true ? "" : v); });
  [].concat(filhos).forEach((f) => { if (f != null) e.append(f); });
  return e;
}
async function montar() {
  if (document.getElementById("perfil-push") || new URLSearchParams(location.search).get("visao")) return;
  let lugar = null;
  for (let i = 0; i < 40 && !(lugar = document.getElementById("perfil-privacidade")); i++) await new Promise((r) => setTimeout(r, 250));
  if (!lugar || !chaveVapid()) return;
  const U = window.SDUtil;
  const msg = el("div", { class: "mensagem", role: "status", "aria-live": "polite" });
  const estadoTxt = el("p", { class: "push-estado" });
  const ligarBtn = el("button", { type: "button", class: "btn btn-principal btn-pequeno", id: "btn-push-ligar" }, ["Ligar neste aparelho"]);
  const desligarBtn = el("button", { type: "button", class: "btn btn-pequeno", id: "btn-push-desligar" }, ["Desligar neste aparelho"]);
  const testarBtn = el("button", { type: "button", class: "btn btn-pequeno", id: "btn-push-testar" }, ["Testar"]);
  const iphone = el("p", { class: "nota", hidden: true }, ["No iPhone/iPad: toque em Compartilhar → \"Adicionar à Tela de Início\", abra a S.D pelo ícone e ligue aqui."]);
  const caixa = el("section", { class: "perfil-privacidade perfil-push", id: "perfil-push", "aria-labelledby": "perfil-push-titulo" }, [
    el("h3", { id: "perfil-push-titulo" }, ["Avisos no celular"]),
    el("p", { class: "nota" }, ["Receba um aviso quando chegar um contato, um orçamento ou uma resposta. Liga em cada aparelho (até 5). ",
      "O aviso mostra só o tipo e o serviço, sem dados pessoais, e chega em 1 a 2 minutos."]),
    estadoTxt, iphone, el("div", { class: "perfil-privacidade-botoes" }, [ligarBtn, desligarBtn, testarBtn]), msg
  ]);
  lugar.after(caixa);
  async function atualizar() {
    const s = await situacao();
    const textos = {
      ligado: "Ligado neste aparelho.", desligado: "Desligado neste aparelho.",
      bloqueado: mensagemErro({ code: "PUSH_NEGADO" }), indisponivel: mensagemErro({ code: "PUSH_INDISPONIVEL" })
    };
    estadoTxt.textContent = textos[s];
    ligarBtn.hidden = s === "ligado" || s === "indisponivel";
    desligarBtn.hidden = testarBtn.hidden = s !== "ligado";
    iphone.hidden = !(ehIphone() && !abertoComoApp());
  }
  ligarBtn.addEventListener("click", async () => {
    const parar = U.carregando(ligarBtn, "Ligando…");
    try { await ligar(); U.mostrarMensagem(msg, "sucesso", "Pronto: os avisos estão ligados neste aparelho."); }
    catch (e) { U.mostrarMensagem(msg, "erro", mensagemErro(e)); }
    finally { parar(); await atualizar(); }
  });
  desligarBtn.addEventListener("click", async () => {
    const parar = U.carregando(desligarBtn, "Desligando…");
    try { await desligar(); U.mostrarMensagem(msg, "sucesso", "Avisos desligados neste aparelho."); }
    catch (e) { U.mostrarMensagem(msg, "erro", mensagemErro(e)); }
    finally { parar(); await atualizar(); }
  });
  testarBtn.addEventListener("click", async () => {
    try { await testar(); } catch (e) { U.mostrarMensagem(msg, "erro", mensagemErro(e)); }
  });
  await atualizar();
}

window.SDPush = Object.freeze({ suportado, situacao, ligar, desligar, testar, ehIphone, abertoComoApp });
document.dispatchEvent(new CustomEvent("sd:push-pronto"));
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montar);
else montar();

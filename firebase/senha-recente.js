/* =====================================================================
   S.D — CONFIRMAR A SENHA (firebase/senha-recente.js) · v0.9.7
   Ações críticas (excluir conta, permissões, comandos do site, convidar ou mudar funcionários)
   pedem a senha de novo. Vale por MINUTOS_CONFIRMAR_SENHA minutos: as regras do banco
   conferem a hora em que a senha foi digitada (recente(), área 01b).
   A senha vai direto para o Firebase (reautenticação) e não fica guardada em lugar nenhum.
   ===================================================================== */
import { auth, pronto, mensagemErro } from "./firebase.js";
import { EmailAuthProvider, reauthenticateWithCredential } from "https://www.gstatic.com/firebasejs/12.14.0/firebase-auth.js";

export const MINUTOS_CONFIRMAR_SENHA = 15;    // ← MUDE AQUI junto com as regras (área 00)

// Abre um pop-up do site pedindo a senha (o navegador pode preencher)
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

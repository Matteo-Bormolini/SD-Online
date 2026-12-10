/* =====================================================================
   S.D — DENÚNCIAS (firebase/denuncias.js) · v0.9.6
   Botão "Denunciar" (componentes/denunciar): perfil do prestador, cartão da busca,
   orçamento e avaliações. O adm vê e resolve na aba Indicadores (perfil do adm).

   Banco: denuncias/{uid_alvoTipo_alvoId}  → 1 denúncia por pessoa para cada alvo
          (a mesma pessoa não consegue encher a fila repetindo o envio).
   LGPD: guarda só quem denunciou (uid), o alvo, o motivo, o texto e a data.
         Apagada 1 ano depois (apagarEm). Só o adm lê.
   ⚠ REGRAS DO BANCO: a coleção "denuncias" ainda NÃO existe nas regras publicadas.
     Até o Matteo publicar as regras novas, o envio é recusado e a tela oferece o
     e-mail da S.D (config.js → legal.email). Lista das mudanças: docs/regras-pendentes.md
   ===================================================================== */
import { db, auth, pronto, meusDados } from "./firebase.js";
import {
  doc, getDocs, setDoc, updateDoc, collection, query, orderBy, limit, serverTimestamp, Timestamp
} from "https://www.gstatic.com/firebasejs/12.14.0/firebase-firestore-lite.js";

/* ---------- 1. CONFIGURAÇÃO ← MUDE AQUI ---------- */
export const COLECAO_DENUNCIAS = "denuncias";
export const LIMITES = { texto: 1000, alvoNome: 120, diasGuardar: 365 };
// Motivos (a chave vai para o banco; o texto aparece na tela)
export const MOTIVOS = {
  golpe:      "Golpe ou tentativa de golpe",
  falso:      "Perfil falso ou dados de outra pessoa",
  ofensa:     "Ofensa, ameaça ou assédio",
  servico:    "Serviço não feito ou muito diferente do combinado",
  avaliacao:  "Avaliação falsa ou ofensiva",
  outro:      "Outro motivo"
};
export const ALVOS = ["prestador", "avaliacao"];
export const SITUACOES = { aberta: "Aberta", resolvida: "Resolvida", descartada: "Descartada" };

const DIA = 24 * 60 * 60 * 1000;
const idValido = (v) => /^[A-Za-z0-9_-]{1,80}$/.test(String(v || ""));

/* ---------- 2. ENVIAR (qualquer conta logada) ---------- */
export async function enviar({ alvoTipo, alvoId, alvoNome, motivo, texto }) {
  await pronto;
  const u = auth && auth.currentUser;
  if (!u) throw Object.assign(new Error("SEM_LOGIN"), { code: "SEM_LOGIN" });
  if (!ALVOS.includes(alvoTipo) || !idValido(alvoId) || !MOTIVOS[motivo]) throw Object.assign(new Error("DADOS"), { code: "invalid-argument" });
  const eu = await meusDados().catch(() => null);
  const id = `${u.uid}_${alvoTipo}_${alvoId}`;
  await setDoc(doc(db, COLECAO_DENUNCIAS, id), {
    de: u.uid, deTipo: String((eu && eu.tipo) || "").slice(0, 20),
    alvoTipo, alvoId: String(alvoId), alvoNome: String(alvoNome || "").slice(0, LIMITES.alvoNome),
    motivo, texto: String(texto || "").trim().slice(0, LIMITES.texto),
    pagina: String(location.pathname.split("/").slice(-2, -1)[0] || "").slice(0, 40),
    situacao: "aberta", criadoEm: serverTimestamp(),
    apagarEm: Timestamp.fromMillis(Date.now() + LIMITES.diasGuardar * DIA)
  });
  return id;
}

/* ---------- 3. ADM: LISTAR E RESOLVER ---------- */
export async function listar(max = 200) {
  await pronto;
  const r = await getDocs(query(collection(db, COLECAO_DENUNCIAS), orderBy("criadoEm", "desc"), limit(max)));
  return r.docs.map((d) => ({ id: d.id, ...d.data() }));
}
export async function resolver(id, situacao) {
  await pronto;
  if (!SITUACOES[situacao]) throw Object.assign(new Error("SITUACAO"), { code: "invalid-argument" });
  await updateDoc(doc(db, COLECAO_DENUNCIAS, id), { situacao, resolvidoEm: serverTimestamp() });
}

/* =====================================================================
   S.D — BAIXAR MEUS DADOS (firebase/meus-dados.js) · v0.9.7
   LGPD, art. 18 (acesso e portabilidade): a pessoa baixa, pelo próprio perfil, uma cópia
   de TUDO o que a S.D guarda sobre ela, num arquivo .json (abre no Bloco de Notas).
   Carregado só quando a pessoa clica em "Baixar meus dados" (componentes/perfil-base).

   O que entra (só o que as regras do banco já deixam a própria pessoa ler):
     perfil · cadastro pendente · cartão público (prestador) · contatos e orçamentos (como cliente
     e como prestador) · avisos do sino · fotos (com a imagem) · avaliações feitas e recebidas ·
     denúncias enviadas · limites do dia · ações feitas no painel (só adm).
   O que NÃO entra: senha (a S.D nunca tem a senha) e dados de outras pessoas além do que
   já aparece nos seus contatos. Registros da equipe sobre a sua conta: pedir por e-mail.
   Nada é enviado a ninguém: o arquivo é montado no próprio aparelho.
   ===================================================================== */
import { db, auth, pronto, meusDados, COLECAO } from "./firebase.js";
import { doc, getDoc, getDocs, collection, query, where } from "https://www.gstatic.com/firebasejs/12.14.0/firebase-firestore-lite.js";

// Datas do banco (Timestamp) viram texto ISO (ex.: 2026-12-11T14:30:00.000Z)
function limpar(v) {
  if (v && typeof v.toDate === "function") return v.toDate().toISOString();
  if (Array.isArray(v)) return v.map(limpar);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, limpar(x)]));
  return v;
}
const umDoc = async (colecao, id) => { const s = await getDoc(doc(db, colecao, id)); return s.exists() ? limpar({ id: s.id, ...s.data() }) : null; };
const varios = async (colecao, campo, valor) =>
  (await getDocs(query(collection(db, colecao), where(campo, "==", valor)))).docs.map((d) => limpar({ id: d.id, ...d.data() }));
// Cada parte separada: se uma falhar (ex.: conta suspensa), as outras entram e a falha fica anotada
async function parte(fn) { try { return await fn(); } catch (e) { return { naoLido: (e && e.code) || String(e) }; } }

export async function coletar() {
  await pronto;
  const u = auth && auth.currentUser;
  if (!u) throw Object.assign(new Error("SEM_LOGIN"), { code: "SEM_LOGIN" });
  const eu = await meusDados(true).catch(() => null);
  const tipo = eu ? eu.tipo : "";
  const email = (window.SD && window.SD.config && window.SD.config.legal && window.SD.config.legal.email) || "";
  const saida = {
    sobre: {
      site: "S.D Serviços Digitais",
      geradoEm: new Date().toISOString(),
      conta: u.email,
      aviso: "Cópia dos seus dados guardados pela S.D (LGPD, art. 18). Fotos vêm como texto (data:image/...). " +
             "A senha nunca é guardada pela S.D. Registros da equipe sobre a sua conta (ex.: suspensão): peça por e-mail" + (email ? ` (${email})` : "") + "."
    },
    perfil: eu ? limpar(eu) : null,
    cadastroPendente: await parte(() => umDoc(COLECAO.pendentes, u.uid)),
    limitesDoDia: await parte(() => umDoc(COLECAO.cotas, u.uid)),
    avisos: await parte(() => varios(COLECAO.avisos, "para", u.uid)),
    fotos: await parte(() => varios(COLECAO.fotos, "dono", u.uid)),
    denunciasEnviadas: await parte(() => varios(COLECAO.denuncias, "de", u.uid)),
    // v0.9.7: aparelhos com avisos no celular
    avisosNoCelular: await parte(() => umDoc(COLECAO.tokensPush, u.uid))
  };
  // v0.9.7: funcionário (equipe da empresa) · dono: funcionários, convites e registro do anti-spam
  if (tipo === "equipe-prestador" || tipo === "equipe-cnpj") {
    saida.equipe = await parte(() => umDoc(COLECAO.equipes, `${eu.empresaUid}_${u.uid}`));
    return saida;
  }
  if (tipo === "prestador" || tipo === "cliente-cnpj") {
    saida.funcionarios = await parte(() => varios(COLECAO.equipes, "empresaUid", u.uid));
    saida.convitesAbertos = await parte(() => varios(COLECAO.convites, "empresaUid", u.uid));
  }
  if (tipo === "prestador" || tipo === "cliente-cpf" || tipo === "cliente-cnpj") {
    saida.antiSpam = await parte(() => varios(COLECAO.contatosPar, tipo === "prestador" ? "prestadorUid" : "clienteUid", u.uid));
  }
  if (tipo === "prestador") {
    saida.cartaoPublico = await parte(() => umDoc(COLECAO.vitrine, u.uid));
    saida.contatosComoPrestador = await parte(() => varios(COLECAO.orcamentos, "prestadorUid", u.uid));
    saida.avaliacoesRecebidas = await parte(() => varios(COLECAO.avaliacoes, "prestadorUid", u.uid));
  } else if (tipo === "cliente-cpf" || tipo === "cliente-cnpj") {
    saida.contatosComoCliente = await parte(() => varios(COLECAO.orcamentos, "clienteUid", u.uid));
    saida.avaliacoesFeitas = await parte(async () => {
      const f = await umDoc(COLECAO.avaliacoesFeitas, u.uid);
      const ids = f && f.itens ? Object.keys(f.itens) : [];
      const lista = [];
      for (const id of ids) lista.push(await parte(() => umDoc(COLECAO.avaliacoes, id)));
      return { ligacaoComOsServicos: f, avaliacoes: lista };
    });
  } else if (tipo === "adm") {
    saida.acoesNoPainel = await parte(() => varios(COLECAO.registros, "por", u.uid));
  }
  return saida;
}

export async function baixar() {
  const dados = await coletar();
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(dados, null, 2)], { type: "application/json;charset=utf-8" }));
  a.download = `sd-meus-dados-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return dados;
}

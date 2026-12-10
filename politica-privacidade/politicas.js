/* =====================================================================
   S.D — POLÍTICAS E TERMOS (politica-privacidade/politicas.js) · v0.9.6
   Preenche os campos marcados com data-legal="..." nas páginas legais
   usando configuracoes/config.js → legal (UM lugar só para mudar):
     data-legal="data"        → data da versão em vigor (legal.versao)
     data-legal="responsavel" → nome do responsável
     data-legal="documento"   → CPF ou CNPJ
     data-legal="cidade"      → cidade/UF (também usada no foro)
     data-legal="email"       → e-mail de contato e de privacidade (vira link)
   v0.9.6: data-legal-se="chave" → trecho que só aparece quando legal[chave]
   tem valor (ex.: a linha "CPF ou CNPJ"; vem com hidden no HTML).
   Sem o config.js, fica o texto que já está no HTML.
   ===================================================================== */
(function () {
  "use strict";
  const SD = window.SD;
  const legal = SD && SD.config && SD.config.legal;
  if (!legal) return;

  // "2026-12-02" → "02/12/2026"
  const dataBr = (iso) => { const p = String(iso || "").split("-"); return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : ""; };

  // Trechos opcionais: aparecem só se o campo estiver preenchido no config.js
  document.querySelectorAll("[data-legal-se]").forEach((trecho) => {
    trecho.hidden = !legal[trecho.dataset.legalSe];
  });

  document.querySelectorAll("[data-legal]").forEach((campo) => {
    const chave = campo.dataset.legal;
    if (chave === "data") {
      if (!legal.versao) return;
      campo.textContent = dataBr(legal.versao);
      campo.setAttribute("datetime", legal.versao);
      return;
    }
    const valor = legal[chave];
    if (!valor) return;
    // E-mail já definido (sem colchetes) → link para escrever
    if (chave === "email" && /^[^\s@[\]]+@[^\s@[\]]+\.[^\s@[\]]+$/.test(valor)) {
      const link = document.createElement("a");
      link.href = "mailto:" + valor;
      link.textContent = valor;
      campo.replaceChildren(link);
      return;
    }
    campo.textContent = valor;
  });
})();

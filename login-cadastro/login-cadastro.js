/* =====================================================================
   S.D — LOGIN E CADASTRO (login-cadastro/login-cadastro.js)
   "Fazer login" e "Criar conta" (Cliente CPF, Cliente CNPJ, Prestador).
   NavBar, Rodapé, cores e campos seguem o padrão do site.

   Endereço: componentes/endereco (CEP primeiro, preenche rua, bairro,
   cidade e UF sozinho). Senha: regra única em componentes/senha.
   Recuperação de acesso (pop-ups): login-cadastro/recuperacao.js.

   LOGIN REAL (desde 11/11/2026): firebase/firebase.js (window.SDFirebase).
     - Entrar: só com E-MAIL + senha (MVP). CPF/CNPJ voltam depois.
     - Criar conta: cria o login, salva o perfil e reserva o CPF/CNPJ
       (1 conta por documento). Envia o e-mail de confirmação.
   CARREGANDO: enquanto o Firebase confere a conta, o botão mostra a
   rodinha e o texto "Entrando…" / "Criando conta…" (base.css: .carregando).
   ===================================================================== */
(function () {
  "use strict";
  const SD = window.SD, U = window.SDUtil, SENHA = window.SDSenha, END = window.SDEndereco, ID = window.SDIdentificadores;
  if (!SD || !U || !SENHA || !END || !ID) { console.error("[S.D] login-cadastro.js: carregue config.js, utilidades, senha, endereco e identificadores antes."); return; }
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);
  const parametros = new URLSearchParams(location.search);

  /* ---------- 1. CONFIGURAÇÃO DOS 3 CADASTROS (edite rótulos e campos aqui) ---------- */
  const CAMPOS_SENHA = [
    { chave: "senha", rotulo: "Senha", obrigatorio: true, senha: true, dica: SENHA.DICA, auto: "new-password", medidor: true },
    { chave: "senha2", rotulo: "Confirmação de senha", obrigatorio: true, senha: true, auto: "new-password" }
  ];
  // E-mail: obrigatório em todos (usado para entrar e para receber o link de nova senha)
  const CAMPO_EMAIL = { chave: "email", rotulo: "E-mail", obrigatorio: true, tipo: "email", auto: "email", ph: "seu@email.com" };
  // Marca a posição do bloco de endereço (montado por componentes/endereco)
  const ENDERECO = { endereco: true };

  // perfil = tipo de usuário usado em todo o site (seguranca/acesso.js)
  const TIPOS = {
    cpf: {
      perfil: "cliente-cpf",
      titulo: "Cadastro – Cliente CPF",
      sub: "Pessoa física (casas e apartamentos)",
      botao: "Criar conta de Cliente CPF",
      // Sem "Nome de login": e-mail, CPF ou CNPJ já identificam a conta (decisão de 06/11/2026)
      campos: [
        { chave: "nome", rotulo: "Nome completo", obrigatorio: true, largo: true, auto: "name", max: 120 },
        { chave: "cpf", rotulo: "CPF", obrigatorio: true, mascara: "cpf", ph: "000.000.000-00" },
        { chave: "tel", rotulo: "Telefone", obrigatorio: true, mascara: "tel", ph: "(00) 00000-0000", tipo: "tel", auto: "tel" },
        { ...CAMPO_EMAIL, largo: true },
        ENDERECO,
        ...CAMPOS_SENHA
      ],
      // v0.9.8: texto igual ao que acontece (o 1º nome e a cidade sempre vão para o prestador que você chamar; a caixa libera só o bairro)
      privTexto: "Autorizo que o prestador que eu chamar veja também o meu bairro.",
      privNota: "O prestador que você chamar vê só o seu primeiro nome e a cidade (e o bairro, se marcar acima). CPF, telefone, e-mail e endereço completo nunca aparecem para outros usuários. Você muda isso quando quiser em Meu perfil."
    },
    cnpj: {
      perfil: "cliente-cnpj",
      titulo: "Cadastro – Cliente CNPJ",
      sub: "Empresas e condomínios",
      botao: "Criar conta de Cliente CNPJ",
      campos: [
        { chave: "cnpj", rotulo: "CNPJ", obrigatorio: true, mascara: "cnpj", ph: "00.000.000/0000-00" },
        { chave: "nome", rotulo: "Nome da empresa / condomínio", auto: "organization", max: 150 },
        { chave: "resp", rotulo: "Responsável principal", dica: "Opcional – pode mudar com o tempo", max: 120 },
        { chave: "tel", rotulo: "Telefone", obrigatorio: true, mascara: "tel", ph: "(00) 00000-0000", tipo: "tel", auto: "tel" },
        { ...CAMPO_EMAIL, largo: true },
        ENDERECO,
        ...CAMPOS_SENHA
      ],
      // v0.9.8: sem caixa "Autorizo exibir" (era gravada e não mudava nada). Só a nota com o que aparece de verdade.
      privNota: "O prestador que você chamar vê só o nome da empresa/condomínio, o bairro e a cidade. CNPJ, telefone, e-mail, endereço completo e responsável nunca aparecem para outros usuários. Outros clientes não veem seus dados."
    },
    prest: {
      perfil: "prestador",
      titulo: "Cadastro – Prestador",
      sub: "Atende casas, condomínios e empresas",
      botao: "Criar conta de Prestador",
      campos: [
        { chave: "cnpj", rotulo: "CNPJ", obrigatorio: true, mascara: "cnpj", ph: "00.000.000/0000-00" },
        { chave: "nome", rotulo: "Nome da empresa", auto: "organization", max: 150 },
        { chave: "resp", rotulo: "Responsável principal", dica: "Opcional – pode mudar com o tempo", max: 120 },
        { chave: "tel", rotulo: "Telefone", obrigatorio: true, mascara: "tel", ph: "(00) 00000-0000", tipo: "tel", auto: "tel" },
        { ...CAMPO_EMAIL, largo: true },
        ENDERECO,
        ...CAMPOS_SENHA
      ],
      // v0.9.8 parte 2: o prestador AUTORIZA mostrar o WhatsApp (caixa desmarcada = não mostra).
      //   Sem autorizar, o cliente usa "Pedir contato" (o prestador recebe um aviso e responde pela S.D).
      //   A caixa grava interruptores["mostrar-contatos"] (o mesmo botão "Mostrar meus contatos" do perfil).
      privTexto: "Autorizo mostrar meu WhatsApp (telefone principal) aos clientes com conta na S.D.",
      privNota: "Sem marcar, seu WhatsApp não aparece: o cliente usa \"Pedir contato\", você recebe um aviso e responde pela S.D. Você muda isso quando quiser em Meu perfil (Mostrar meus contatos). Seu cartão aparece só para clientes com conta: nome da empresa, serviços, bairro, cidade e fotos. O ponto no mapa só com \"Localização\" ligada. CNPJ, e-mail, endereço completo e responsável nunca aparecem."
    }
  };

  // v0.9.6: "?categoria=" vindo da Home (cartões de serviço). Só ids da lista oficial (config.js).
  const categoriaPedida = () => {
    const id = parametros.get("categoria");
    return (SD.config.categorias || []).find((c) => c.id === id) || null;
  };

  // "?perfil=" aceito na URL → cadastro que abre
  const PERFIL_URL = { prestador: "prest", cpf: "cpf", "cliente-cpf": "cpf", cliente_cpf: "cpf", cnpj: "cnpj", "cliente-cnpj": "cnpj", cliente_cnpj: "cnpj" };

  // firebase/firebase.js carrega por último (type="module"): espera até 8 s por ele
  const firebase = () => (window.SDFirebase ? Promise.resolve(window.SDFirebase) : new Promise((ok) => {
    const t = setTimeout(() => ok(window.SDFirebase), 8000);
    document.addEventListener("sd:firebase-pronto", () => { clearTimeout(t); ok(window.SDFirebase); }, { once: true });
  }));

  /* ---------- 2. ESTADO DA TELA ---------- */
  const estado = { loginAberto: true, criarAberto: true, tipoAberto: null };   // tipoAberto: cpf | cnpj | prest | null

  // Conferir CPF/CNPJ? Vem do botão do adm (configuracoes/site no banco).
  // Começa LIGADO (padrão seguro) até o banco responder.
  let conferirDocumentos = true;
  firebase().then((F) => F && F.ativo && F.configSite()).then((c) => { if (c) conferirDocumentos = c.conferirDocumentos !== false; }).catch(() => {});

  /* ---------- 3. UTILIDADES ---------- */
  const ICONE_OLHO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
  const ICONE_OLHO_RISCADO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';

  // Cria elemento: el("div", { class: "x" }, [filhos ou texto])
  function el(tag, atributos = {}, filhos = []) {
    const elemento = document.createElement(tag);
    for (const [nome, valor] of Object.entries(atributos)) {
      if (valor === undefined || valor === null || valor === false) continue;
      elemento.setAttribute(nome, valor === true ? "" : valor);
    }
    for (const filho of [].concat(filhos)) elemento.append(filho instanceof Node ? filho : document.createTextNode(filho));
    return elemento;
  }

  // Aplica um padrão como "000.000.000-00" aos dígitos digitados
  function formatar(digitos, padrao) {
    let saida = "", i = 0;
    for (const c of padrao) {
      if (i >= digitos.length) break;
      if (c === "0") { saida += digitos[i]; i++; } else saida += c;
    }
    return saida;
  }
  function aplicarMascara(tipo, valor) {
    const d = U.soDigitos(valor);
    if (tipo === "cpf") return formatar(d.slice(0, 11), "000.000.000-00");
    if (tipo === "cnpj") return U.formatarCnpj(valor);          // aceita o CNPJ alfanumérico
    if (tipo === "tel") return U.formatarTelefone(d);
    return valor;
  }

  // Botão de ver/ocultar senha
  function ligarOlho(botao, campo) {
    botao.innerHTML = ICONE_OLHO;
    botao.addEventListener("click", () => {
      const mostrar = campo.type === "password";
      campo.type = mostrar ? "text" : "password";
      botao.innerHTML = mostrar ? ICONE_OLHO_RISCADO : ICONE_OLHO;
      botao.setAttribute("aria-label", mostrar ? "Ocultar senha" : "Mostrar senha");
      botao.setAttribute("aria-pressed", String(mostrar));
    });
  }

  // Erros dos campos (usa .campo-erro do formulario.css)
  function mostrarErro(input, mensagem) {
    const span = document.getElementById(input.getAttribute("aria-describedby").split(" ").pop());
    input.setAttribute("aria-invalid", "true");
    span.textContent = mensagem;
  }
  function limparErro(input) {
    const ids = (input.getAttribute("aria-describedby") || "").split(" ");
    const span = document.getElementById(ids[ids.length - 1]);
    input.removeAttribute("aria-invalid");
    if (span && span.classList.contains("campo-erro")) span.textContent = "";
  }

  /* ---------- 4. MONTA OS 3 FORMULÁRIOS DE CADASTRO ---------- */
  const enderecos = {};      // id do cadastro → controle do bloco de endereço

  function montarCadastros() {
    const destino = $("#cadastros");
    for (const [id, tipo] of Object.entries(TIPOS)) {
      const grade = el("div", { class: "form-grade" });

      for (const c of tipo.campos) {
        // Bloco de endereço (CEP primeiro; só o complemento é opcional)
        if (c.endereco) {
          const fs = el("fieldset", { class: "largura-total" });
          grade.append(fs);
          enderecos[id] = END.montarFormulario(fs, {
            prefixo: `${id}-end`, obrigatorio: true, legenda: "Endereço",
            idErro: (chave) => `${id}-end-${chave}-erro`,
            nota: "Digite o CEP: rua, bairro, cidade e UF são preenchidos sozinhos."
          });
          Object.values(enderecos[id].campos).forEach((campo) => campo.addEventListener("input", () => limparErro(campo)));
          continue;
        }
        const idCampo = `${id}-${c.chave}`;
        const descricao = [c.dica ? `${idCampo}-dica` : null, `${idCampo}-erro`].filter(Boolean).join(" ");
        const input = el("input", {
          id: idCampo, name: c.chave,
          type: c.senha ? "password" : (c.tipo || "text"),
          placeholder: c.ph, autocomplete: c.auto || "off",
          inputmode: c.mascara === "cnpj" ? "text" : (c.mascara ? "numeric" : (c.tipo === "email" ? "email" : undefined)),
          autocapitalize: c.mascara === "cnpj" ? "characters" : undefined,
          maxlength: c.senha ? SENHA.REGRA.maximo : (c.tipo === "email" ? 254 : c.max),   // tamanhos = firebase/firestore.rules (LIMITES)
          required: c.obrigatorio || undefined,
          "aria-describedby": descricao
        });
        if (c.mascara) input.addEventListener("input", () => { input.value = aplicarMascara(c.mascara, input.value); });
        input.addEventListener("input", () => limparErro(input));
        // v0.9.6: erro aparece ao sair do campo (CPF, CNPJ, telefone, e-mail…)
        if (c.mascara || c.tipo === "email") input.addEventListener("blur", () => {
          const valor = input.value.trim();
          if (!valor) return;
          const texto = erroDoCampo(c, valor);
          if (texto) mostrarErro(input, texto);
        });

        const rotulo = el("label", { for: idCampo }, [c.rotulo]);
        if (c.obrigatorio) rotulo.append(el("span", { class: "obrigatorio", "aria-hidden": "true" }, [" *"]));

        let caixa = input;
        if (c.senha) {
          const olho = el("button", { type: "button", class: "btn-olho", "aria-label": "Mostrar senha", "aria-pressed": "false" });
          caixa = el("div", { class: "senha-caixa" }, [input, olho]);
          ligarOlho(olho, input);
        }

        const bloco = el("div", { class: c.largo ? "campo largura-total" : "campo" }, [rotulo, caixa]);
        if (c.dica) bloco.append(el("span", { class: "nota", id: `${idCampo}-dica` }, [c.dica]));
        if (c.medidor) {
          const medidor = el("div");
          bloco.append(medidor);
          SENHA.ligarMedidor(input, medidor, () => contextoSenha(id));
        }
        bloco.append(el("span", { class: "campo-erro", id: `${idCampo}-erro` }));
        grade.append(bloco);
      }

      // Privacidade: caixa só onde ela muda algo (CPF: bairro · Prestador: WhatsApp). CNPJ: só a nota (v0.9.8)
      const privacidade = el("div", { class: "privacidade" }, [
        ...(tipo.privTexto ? [el("div", { class: "campo campo-check" }, [
          el("input", { id: `${id}-priv`, name: "autorizacao", type: "checkbox" }),
          el("label", { for: `${id}-priv` }, [tipo.privTexto])
        ])] : []),
        el("p", { class: "nota" }, [tipo.privNota])
      ]);

      // Botões liga/desliga (ex.: "Mostrar meus contatos" no cadastro do Prestador)
      if (tipo.interruptores && window.SD_INTERRUPTORES_LIGAR) {
        const caixa = el("div", { class: "cadastro-interruptores" });
        tipo.interruptores.forEach((idBotao) => caixa.append(el("button", { type: "button", class: "interruptor", "data-interruptor": idBotao })));
        privacidade.append(caixa);
        window.SD_INTERRUPTORES_LIGAR(caixa);
      }

      // Aceite dos Termos (v0.9.3): obrigatório. Os links abrem em outra aba (o formulário não se perde).
      // A versão e a hora do aceite são gravadas pelo firebase.js (cadastrar) → usuarios.aceite
      const linkDoc = (pagina, texto) => el("a", { class: "link", href: SD.urlPagina(pagina), target: "_blank", rel: "noopener" }, [texto]);
      const caixaAceite = el("input", { id: `${id}-aceite`, name: "aceite", type: "checkbox", required: true, "aria-describedby": `${id}-aceite-erro` });
      caixaAceite.addEventListener("change", () => limparErro(caixaAceite));
      const aceite = el("div", { class: "aceite-termos" }, [
        el("div", { class: "campo campo-check" }, [
          caixaAceite,
          el("label", { for: `${id}-aceite` }, ["Li e aceito os ", linkDoc("termos", "Termos de Uso"), ", li a ", linkDoc("privacidade", "Política de Privacidade"),
            " e declaro ter 18 anos ou mais.", el("span", { class: "obrigatorio", "aria-hidden": "true" }, [" *"])])
        ]),
        el("span", { class: "campo-erro", id: `${id}-aceite-erro` })
      ]);

      // v0.9.7 · ANTI-ROBÔ sem Google: campo-isca escondido de pessoas e leitores de tela (robôs costumam preencher tudo)
      const isca = el("div", { class: "campo-isca", "aria-hidden": "true" }, [
        el("label", { for: `${id}-isca` }, ["Não preencha este campo"]),
        el("input", { id: `${id}-isca`, name: "sd_campo_vazio", type: "text", tabindex: "-1", autocomplete: "off" })
      ]);
      const msg = el("div", { class: "mensagem", role: "alert" });
      const form = el("form", { novalidate: true }, [grade, isca, privacidade, aceite, msg, el("button", { type: "submit", class: "btn btn-grande" }, [tipo.botao])]);
      form.addEventListener("submit", (e) => { e.preventDefault(); enviarCadastro(id, form, msg); });

      const subtitulo = el("p", { class: "login-texto" }, [tipo.sub]);
      destino.append(el("div", { id: `cadastro-${id}`, class: "cadastro", hidden: true }, [el("h3", {}, [tipo.titulo]), subtitulo, form]));
    }
  }

  /* ---------- 5. VALIDAÇÃO E ENVIO DO CADASTRO ---------- */
  // Dados da pessoa que a senha NÃO pode conter (nome, e-mail, documento)
  function contextoSenha(id) {
    const v = (chave) => { const e = document.getElementById(`${id}-${chave}`); return e ? e.value.trim() : ""; };
    return { nome: v("nome") + " " + v("resp"), email: v("email"), documento: v("cpf") || v("cnpj") };
  }

  // v0.9.6: confere UM campo e devolve o texto do erro ("" = certo). A mesma regra vale ao
  // sair do campo (a pessoa vê o erro na hora, sem precisar preencher tudo) e no "Criar conta".
  function erroDoCampo(c, valor) {
    if (c.obrigatorio && !valor) return "Campo obrigatório.";
    if (!valor) return "";
    // Modo teste do adm (conferirDocumentos desligado): só confere o tamanho
    if (c.mascara === "cpf") {
      if (U.soDigitos(valor).length !== 11) return "CPF incompleto.";
      if (conferirDocumentos && !U.cpfValido(valor)) return "CPF inválido. Confira os números.";
    }
    if (c.mascara === "cnpj") {
      if (!/^[0-9A-Z]{12}\d{2}$/.test(U.normalizarCnpj(valor))) return "CNPJ incompleto.";
      if (conferirDocumentos && !U.cnpjValido(valor)) return "CNPJ inválido. Confira os caracteres.";
    }
    if (c.mascara === "tel" && !U.telefoneValido(valor)) return "Telefone incompleto.";
    if (c.tipo === "email" && !U.emailValido(valor)) return "E-mail inválido.";
    return "";
  }

  // v0.9.7 · ANTI-ROBÔ: campo-isca preenchido ou formulário enviado rápido demais (menos de X segundos
  // depois de a página abrir) = provável robô. Não chama o servidor e mostra uma mensagem genérica.
  // O servidor também limita: o Firebase aceita até 100 contas novas por hora de cada endereço de internet,
  // e o perfil só nasce depois de confirmar o e-mail.
  const SEGUNDOS_MINIMOS_CADASTRO = 4;                     // ← MUDE AQUI
  const paginaAbertaEm = Date.now();
  function pareceRobo(id) {
    const isca = document.getElementById(`${id}-isca`);
    return (isca && isca.value !== "") || Date.now() - paginaAbertaEm < SEGUNDOS_MINIMOS_CADASTRO * 1000;
  }

  function enviarCadastro(id, form, msg) {
    const tipo = TIPOS[id];
    if (pareceRobo(id)) {
      U.mostrarMensagem(msg, "erro", "Não foi possível criar a conta agora. Confira os dados e tente de novo em alguns segundos.");
      return;
    }
    const pegar = (chave) => document.getElementById(`${id}-${chave}`);
    let primeiroErro = null;
    const erro = (input, texto) => { mostrarErro(input, texto); primeiroErro = primeiroErro || input; };

    for (const c of tipo.campos) {
      if (c.endereco) continue;
      const input = pegar(c.chave), valor = input.value.trim();
      limparErro(input);
      const texto = erroDoCampo(c, valor);
      if (texto) erro(input, texto);
    }

    // Endereço (componentes/endereco)
    const endereco = enderecos[id];
    if (endereco) {
      Object.values(endereco.campos).forEach(limparErro);
      END.validar(endereco.ler(), true, (chave, texto) => erro(endereco.campos[chave], texto));
    }

    // Senha (regra única: componentes/senha)
    const senha = pegar("senha"), senha2 = pegar("senha2");
    if (senha.value) {
      const r = SENHA.avaliar(senha.value, contextoSenha(id));
      if (!r.ok) erro(senha, r.erros[0]);
    }
    if (senha2.value && senha2.value !== senha.value) erro(senha2, "As senhas não conferem.");

    // Aceite dos Termos de Uso (obrigatório para criar a conta)
    const aceite = pegar("aceite");
    limparErro(aceite);
    if (!aceite.checked) erro(aceite, "Para criar a conta, marque que leu e aceita os Termos de Uso.");

    if (primeiroErro) {
      U.mostrarMensagem(msg, "erro", "Confira os campos destacados.");
      primeiroErro.focus();
      return;
    }
    U.limparMensagem(msg);

    criarContaReal(id, form, msg);
  }

  // Monta os dados do perfil (mesmos nomes usados nas páginas de perfil)
  function dadosDoCadastro(id) {
    const tipo = TIPOS[id];
    const v = (chave) => { const e = document.getElementById(`${id}-${chave}`); return e ? e.value.trim() : ""; };
    const caixaPriv = document.getElementById(`${id}-priv`);           // CPF (bairro) e Prestador (WhatsApp) · v0.9.8
    const autorizou = !!(caixaPriv && caixaPriv.checked);
    const dados = {
      tipo: tipo.perfil,
      email: v("email").toLowerCase(),
      senha: document.getElementById(`${id}-senha`).value,
      documento: id === "cpf" ? U.soDigitos(v("cpf")) : U.normalizarCnpj(v("cnpj")),
      telefones: [{ numero: U.soDigitos(v("tel")), principal: true }],
      ...enderecos[id].ler(),
      interruptores: {},
      aceite: document.getElementById(`${id}-aceite`).checked   // true → firebase.js grava versão + hora
    };
    if (id === "cpf") {
      dados.nome = v("nome");
      dados.compartilharDados = autorizou;           // prestador vê também o bairro (1º nome e cidade sempre)
      dados.compartilharDadosEm = new Date().toISOString();
    } else {
      dados.razaoSocial = v("nome");
      dados.responsavelNome = v("resp");
      // v0.9.8: "autorizacaoExibir" não é mais gravado (não mudava nada). Contas antigas podem ter o campo: as regras aceitam.
      // v0.9.8 parte 2: Prestador → a caixa decide se o WhatsApp aparece (desmarcada = "Pedir contato")
      if (id === "prest") dados.interruptores["mostrar-contatos"] = autorizou;
    }
    // Botões liga/desliga do cadastro (ex.: "Mostrar meus contatos")
    (tipo.interruptores || []).forEach((idBotao) => {
      const b = document.querySelector(`#cadastro-${id} [data-interruptor="${idBotao}"]`);
      dados.interruptores[idBotao] = b ? b.getAttribute("aria-checked") === "true" : true;
    });
    return dados;
  }

  async function criarContaReal(id, form, msg) {
    const F = await firebase();
    if (!F || !F.ativo) { U.mostrarMensagem(msg, "atencao", "O cadastro ainda não está disponível: o Firebase não foi configurado."); return; }
    const botao = form.querySelector('[type="submit"]');
    const parar = U.carregando(botao, "Criando conta…");
    U.mostrarMensagem(msg, "info", "Criando sua conta…");
    try {
      const dados = dadosDoCadastro(id);
      // Prestador: consulta o CNPJ na Receita (API pública). Só BLOQUEIA CNPJ baixado/inapto/suspenso.
      // O resto (não achou, nome diferente, API fora do ar) entra e fica para o adm conferir antes do selo.
      if (id === "prest") {
        if (conferirDocumentos && window.SDConsultaCnpj) {
          U.mostrarMensagem(msg, "info", "Consultando o CNPJ na Receita Federal…");
          const consulta = await window.SDConsultaCnpj.consultar(dados.documento, dados.razaoSocial);
          if (consulta.resultado === "inativo") {
            parar();
            const campo = document.getElementById("prest-cnpj");
            const texto = `Este CNPJ está com situação "${consulta.situacao}" na Receita Federal. Só CNPJ ativo pode se cadastrar como prestador.`;
            mostrarErro(campo, texto); campo.focus();
            U.mostrarMensagem(msg, "erro", texto);
            return;
          }
          dados.cnpjConsulta = consulta;
        } else {
          dados.cnpjConsulta = { resultado: "modo-teste", consultadoEm: new Date().toISOString() };
        }
        U.mostrarMensagem(msg, "info", "Criando sua conta…");
      }
      await F.cadastrar(dados);
      document.getElementById(`${id}-senha`).value = "";
      document.getElementById(`${id}-senha2`).value = "";
      // Passo 1 concluído: volta a esta página com o aviso "confirme o e-mail" (passo 2)
      const url = new URL(location.href);
      url.search = "";
      url.searchParams.set("conta", "pendente");
      if (parametros.get("destino")) url.searchParams.set("destino", parametros.get("destino"));
      if (categoriaPedida()) url.searchParams.set("categoria", categoriaPedida().id);   // v0.9.6
      location.href = url.href;
    } catch (e) {
      parar();
      const campo = e.code === "auth/email-already-in-use" ? document.getElementById(`${id}-email`)
        : e.code === "DOCUMENTO_EM_USO" ? document.getElementById(`${id}-${id === "cpf" ? "cpf" : "cnpj"}`)
        : (e.code === "auth/weak-password" || e.code === "auth/password-does-not-meet-requirements") ? document.getElementById(`${id}-senha`) : null;
      if (campo) { mostrarErro(campo, F.mensagemErro(e)); campo.focus(); }
      U.mostrarMensagem(msg, "erro", F.mensagemErro(e));
    }
  }

  const SD_ACESSO_NOME = (perfil) => (window.SD_ACESSO ? window.SD_ACESSO.nomePerfil(perfil) : perfil);

  /* ---------- 6. FAZER LOGIN ---------- */
  function enviarLogin(e) {
    e.preventDefault();
    const id = $("#login-id"), senha = $("#login-senha"), msg = $("#msg-login");
    [id, senha].forEach(limparErro);
    U.limparMensagem(msg);
    // MVP: só e-mail (servicos/identificadores.js; CPF/CNPJ voltam depois)
    const identificador = ID.identificar(id.value, ["email"]);
    if (!id.value.trim()) mostrarErro(id, "Informe seu e-mail.");
    else if (!identificador.valido) mostrarErro(id, "Digite um e-mail válido.");
    if (!senha.value) mostrarErro(senha, "Informe a senha.");
    if (!identificador.valido || !senha.value) {
      U.mostrarMensagem(msg, "erro", "Preencha os campos destacados.");
      (identificador.valido ? senha : id).focus();
      return;
    }
    entrarReal(identificador.valor, senha, msg);
  }

  // Login REAL (Firebase)
  async function entrarReal(email, senha, msg) {
    const F = await firebase();
    if (!F || !F.ativo) { U.mostrarMensagem(msg, "atencao", "O login ainda não está disponível: o Firebase não foi configurado."); return; }
    const botao = $('#form-login [type="submit"]');
    const parar = U.carregando(botao, "Entrando…");
    U.mostrarMensagem(msg, "info", "Conferindo seus dados…");
    try {
      const r = await F.entrar(email, senha.value, $("#login-manter").checked);
      senha.value = "";
      U.mostrarMensagem(msg, "sucesso", "Tudo certo! Abrindo sua conta…");
      irParaDestino(r.tipo);                         // o botão continua girando até a próxima página abrir
    } catch (e) {
      parar();
      if (e.code === "EMAIL_NAO_CONFIRMADO") {          // cadastro esperando o e-mail
        senha.value = "";
        U.mostrarMensagem(msg, "atencao", F.mensagemErro(e));
        avisoCadastroPendente();
        return;
      }
      U.mostrarMensagem(msg, "erro", F.mensagemErro(e));
      senha.focus();
    }
  }

  // Leva para o destino pedido (se o tipo de conta puder ver) ou para o início
  function irParaDestino(perfil) {
    const destino = parametros.get("destino");
    const item = SD.config.menu.find((m) => m.id === destino);
    const permitido = item && window.SD_ACESSO && window.SD_ACESSO.pode(perfil, item.id);
    if (!permitido) { location.href = SD.urlPagina("inicio"); return; }
    // v0.9.6: veio de um cartão de serviço da Home → abre a busca já nesse serviço
    const cat = destino === "clientes" ? categoriaPedida() : null;
    location.href = SD.caminho(item.href) + (cat ? `?categoria=${encodeURIComponent(cat.id)}` : "");
  }

  /* ---------- 7. ATUALIZA O QUE APARECE ---------- */
  function atualizarTela() {
    $("#btn-abrir-login").setAttribute("aria-expanded", String(estado.loginAberto));
    $("#form-login").hidden = !estado.loginAberto;
    $("#btn-abrir-criar").setAttribute("aria-expanded", String(estado.criarAberto));
    $("#corpo-criar").hidden = !estado.criarAberto;
    $$(".tipo-conta").forEach((b) => b.setAttribute("aria-expanded", String(estado.tipoAberto === b.dataset.tipo)));
    for (const id of Object.keys(TIPOS)) $(`#cadastro-${id}`).hidden = estado.tipoAberto !== id;
  }

  // Já está logado? Mostra atalhos em vez dos formulários.
  function mostrarJaConectado() {
    if (!SD.logado()) return false;
    const nome = document.body.dataset.nome;
    $("#texto-conectado").textContent = `Conectado como ${SD_ACESSO_NOME(SD.tipoUsuario())}${nome ? ` (${nome})` : ""}. Para entrar com outra conta, saia primeiro.`;
    $("#btn-ir-inicio").href = SD.urlPagina("inicio");
    $("#btn-ir-perfil").href = SD.urlPerfil();
    $("#btn-sair-conta").href = SD.urlPagina("sair");
    $("#ja-conectado").hidden = false;
    $("#login-colunas").hidden = true;
    avisoConfirmarEmail();
    return true;
  }

  // Conta criada agora / e-mail ainda não confirmado → aviso + botão de reenviar
  async function avisoConfirmarEmail() {
    const caixa = $("#aviso-verificacao"), botao = $("#btn-reenviar-verificacao");
    if (parametros.get("conta") === "criada") U.mostrarMensagem($("#aviso"), "sucesso", "Conta criada! Seja bem-vindo(a) à S.D.");
    const F = await firebase();
    if (!F || !F.ativo || await F.emailConfirmado()) return;
    const email = F.emailAtual();
    if (!email) return;
    U.mostrarMensagem(caixa, "atencao", `Enviamos um link de confirmação para ${email}. Abra o e-mail e clique no link (confira também o spam).`);
    botao.hidden = false;
    botao.onclick = async () => {
      botao.disabled = true;
      try { await F.reenviarVerificacao(); U.mostrarMensagem(caixa, "sucesso", `E-mail de confirmação enviado de novo para ${email}.`); }
      catch (e) { U.mostrarMensagem(caixa, "erro", F.mensagemErro(e)); }
      setTimeout(() => { botao.disabled = false; }, 60000);       // espera 1 min para pedir de novo
    };
  }

  // Cadastro esperando o e-mail (passo 2 de 2) → cartão "Falta 1 passo" + "Já cliquei no link" + "Reenviar"
  // v0.9.8: cartão próprio (#cadastro-pendente), fora do "Já conectado" (antes ficava escondido)
  async function avisoCadastroPendente() {
    const F = await firebase();
    if (!F || !F.ativo || !F.estadoCadastro) return;
    const est = await F.estadoCadastro();
    if (!est.logado || est.perfil || !est.pendente) return;
    const cartao = $("#cadastro-pendente"), caixa = $("#aviso-pendente");
    const reenviar = $("#btn-reenviar-pendente"), jaConfirmei = $("#btn-ja-confirmei");
    if (!cartao || !caixa || !reenviar || !jaConfirmei) return;
    U.mostrarMensagem(caixa, "atencao", `Enviamos um link para ${est.email}. Abra o e-mail e clique no link para concluir o cadastro (confira também o spam). Depois volte aqui e toque em "Já cliquei no link".`);
    cartao.hidden = false;
    $("#login-colunas").hidden = true;               // os formulários voltam ao sair (link "Sair e usar outro e-mail")
    U.limparMensagem($("#aviso"));                   // tira o "Entre na sua conta…" de cima
    if (parametros.get("conta") === "pendente") $("#titulo-pendente").focus();   // leitor de tela e celular: vai direto ao aviso
    reenviar.onclick = async () => {
      reenviar.disabled = true;
      try { await F.reenviarVerificacao(); U.mostrarMensagem(caixa, "sucesso", `E-mail de confirmação enviado de novo para ${est.email}.`); }
      catch (e) { U.mostrarMensagem(caixa, "erro", F.mensagemErro(e)); }
      setTimeout(() => { reenviar.disabled = false; }, 60000);    // espera 1 min para pedir de novo
    };
    // "Já cliquei no link" (link aberto neste ou em outro aparelho). Sem o link aberto, NÃO conclui (firebase.js + regras).
    jaConfirmei.onclick = async () => {
      const parar = U.carregando(jaConfirmei, "Conferindo…");
      try {
        const r = await F.concluirCadastro();
        U.mostrarMensagem(caixa, "sucesso", "Cadastro concluído! Abrindo sua conta…");
        irParaDestino(r.tipo);
      } catch (e) {
        parar();
        U.mostrarMensagem(caixa, e.code === "EMAIL_NAO_CONFIRMADO" ? "atencao" : "erro", F.mensagemErro(e));
      }
    };
  }

  // Abre a parte certa conforme o endereço (links da Home e da NavBar)
  function lerEndereco() {
    if (parametros.get("acao") === "criar-conta") {
      estado.loginAberto = false;          // economiza tela: mostra só o cadastro
      estado.criarAberto = true;
      estado.tipoAberto = PERFIL_URL[parametros.get("perfil")] || null;   // "cliente" sozinho: a pessoa escolhe CPF ou CNPJ
    }
    if (parametros.get("sair") === "1") U.mostrarMensagem($("#aviso"), "sucesso", "Você saiu da sua conta.");
    else if (parametros.get("conta") === "suspensa") U.mostrarMensagem($("#aviso"), "erro", "Esta conta está suspensa. Fale com o Suporte para saber o motivo e como reativar.");   // v0.9.4
    // v0.9.7: sessão encerrada em outro aparelho / pela equipe · adm entra de novo a cada 30 dias
    else if (parametros.get("conta") === "sessao") U.mostrarMensagem($("#aviso"), "atencao", "Sua sessão neste aparelho foi encerrada (\"Sair dos outros aparelhos\" ou pela equipe da S.D). Entre de novo. Se não foi você, troque a senha.");
    else if (parametros.get("conta") === "sessao-adm") U.mostrarMensagem($("#aviso"), "atencao", "Por segurança, contas de administrador entram de novo com a senha a cada 30 dias.");
    else if (parametros.has("destino") && categoriaPedida() && parametros.get("conta") !== "pendente") {
      // v0.9.6: veio de um cartão de serviço da Home
      U.mostrarMensagem($("#aviso"), "info", `Para ver os prestadores de ${categoriaPedida().nome} perto de você, entre ou crie sua conta grátis.`);
    }
    else if (parametros.has("destino")) U.mostrarMensagem($("#aviso"), "info", "Entre na sua conta para acessar essa área.");
  }

  /* ---------- 8. INÍCIO ---------- */
  function iniciar() {
    if (mostrarJaConectado()) return;

    montarCadastros();
    ligarOlho($('[data-alvo="login-senha"]'), $("#login-senha"));
    $("#form-login").addEventListener("submit", enviarLogin);
    $("#login-id").addEventListener("input", (e) => limparErro(e.target));
    $("#login-senha").addEventListener("input", (e) => limparErro(e.target));

    $("#btn-abrir-login").addEventListener("click", () => { estado.loginAberto = !estado.loginAberto; atualizarTela(); });
    $("#btn-abrir-criar").addEventListener("click", () => { estado.criarAberto = !estado.criarAberto; atualizarTela(); });
    // Tipos de conta: clicar abre; clicar no mesmo recolhe; clicar em outro troca
    $$(".tipo-conta").forEach((b) => b.addEventListener("click", () => {
      estado.tipoAberto = estado.tipoAberto === b.dataset.tipo ? null : b.dataset.tipo;
      atualizarTela();
    }));
    // Recuperação de acesso ("Esqueceu a senha/login?"): login-cadastro/recuperacao.js

    lerEndereco();
    atualizarTela();
    avisoCadastroPendente();
    if (parametros.get("acao") === "criar-conta") requestAnimationFrame(() => $("#cartao-criar").scrollIntoView({ block: "start" }));
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();

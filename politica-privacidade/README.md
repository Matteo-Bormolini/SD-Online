# Termos de Uso e Política de Privacidade

Os 2 documentos legais da S.D, em linguagem simples.

## Para que serve
- Dizer as regras de uso, o que a S.D faz e não faz e os limites de responsabilidade (**Termos de Uso**).
- Dizer quais dados a S.D usa, quem vê, por quanto tempo e como pedir (**Política de Privacidade**, LGPD).

## Páginas (v0.9.3: 1 documento em cada)
| Arquivo | O que é |
|---|---|
| `index.html` | Menu "Políticas": atalhos para os 2 documentos. |
| `termos.html` | **Termos de Uso** (12 seções; a 8, Limitação de responsabilidade, fica em destaque). Juntou o antigo "Termo de responsabilidade". |
| `privacidade.html` | **Política de Privacidade** (12 seções, com tabelas de dados, controles, serviços externos, prazos e cookies). Juntou a antiga "Política da empresa". |
| `politicas.css` | Visual: sumário, seções, destaque e tabelas (no celular cada linha vira um bloco). |
| `politicas.js` | Preenche nome, CPF/CNPJ, cidade, e-mail e data a partir de `configuracoes/config.js` → `legal`. Trecho com `data-legal-se="documento"` só aparece se o campo tiver valor (v0.9.6). |

Rodapé: **Termos de Uso** · **Política de Privacidade** (`configuracoes/config.js` → `rodapeDocumentos`).

## Como mudar
- **Dados do responsável e e-mail:** só em `configuracoes/config.js` → `legal`. Aparecem nas 2 páginas e no Suporte (e-mail). `documento` vazio = sem a linha "CPF ou CNPJ" (v0.9.6: sem CPF).
- **Mudou o texto de forma importante?** Troque a data em `legal.versao` (AAAA-MM-DD) **e** avise nos Comunicados. Toda conta logada verá o pop-up para aceitar de novo.
- Mudou um dado, uma tela ou um serviço externo do site? Atualize a tabela certa da Privacidade.

## Aceite (v0.9.3)
- **Cadastro:** caixa obrigatória "Li e aceito os Termos de Uso, li a Política de Privacidade e declaro ter 18 anos ou mais".
- **Contas que já existem / versão nova:** pop-up em todas as páginas (menos estas), até aceitar ou sair.
- Gravado no perfil: `usuarios.aceite = { versao, em }` (hora do servidor). Ninguém apaga; o adm não muda o de outra conta.

## Situação
✅ pronto · 🟠 pronto, falta teste real · ⬜ a fazer

- 🟠 Textos dos 2 documentos e aceite (cadastro + pop-up) — v0.9.3. Testado com banco falso; falta testar com as regras publicadas.
- ✅ Campos `[ ]` preenchidos (v0.9.6): Matteo Carrion Bormolini · Indaiatuba/SP · sd.online.suporte@gmail.com · sem CPF.
- ⬜ Trocar pelo e-mail próprio da S.D quando existir (só `legal.email`).
- ✅ Sem revisão de advogado (decisão do Matteo, 15/12/2026). Os textos seguem a LGPD e dizem só o que o site faz.
- ✅ v0.9.8: página Segurança corrigida (bairro e cidade aparecem sempre no cartão; o ponto no mapa só com "Localização").

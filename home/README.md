# Início (Home)

A primeira página do site.

## Quem vê
- **Visitante (v0.9.6):** a página responde em 3 segundos **o que é** (título "Encontre prestadores de serviço perto de você"), **para que serve** (pedir orçamentos, comparar e combinar direto) e **como começar** ("Comece escolhendo o serviço"). Os 9 tipos de serviço são cartões clicáveis (o mesmo cartão do cliente logado) que levam ao login com `?destino=clientes&categoria=<id>`; depois de entrar (ou de concluir o cadastro na mesma aba), o cliente cai na busca **já no serviço escolhido**. Prestador que entra por um cartão vai para o Início. Saíram: prévia borrada com cadeado, etiquetas soltas de serviço e "Destaques pagos" no topo. Ordem: Topo (o que é + serviços) → Como funciona (Escolha o serviço · Peça orçamentos · Compare e combine) → Para clientes / Para prestadores → Pronto para resolver?
- **Pesquisa da página inicial (v0.9.5):** **desligada** por padrão. Hoje ela não entende o pedido (sem IA/machine learning) e sempre abre a mesma página. O adm liga em **Meu perfil → Administração → Pesquisa página inicial**. Desligada: o cliente escolhe nas caixas de Serviços; o adm vê um aviso dizendo onde ligar.
- **Cliente (CPF ou CNPJ):** Olá → **Comunicados da S.D** → **Anúncios** (etiqueta "Anúncio" sempre, v0.8.5) → Serviços → Prestadores perto de você. Comunicados e anúncios usam o **mesmo visual da Home do prestador** (`home-prestador.js`, visão "cliente").
- **Adm (v0.8.5):** vê **tudo**: "O que os clientes veem" (comunicados e anúncios) e "O que os prestadores veem" (comunicados, divulgações, eventos e grupos), depois Serviços e Prestadores. Barra **Ver como** no topo (Visitante · Cliente CPF · Cliente CNPJ · Prestador). Lembra a escolha nesta aba.
  - **Espelho:** a prévia do adm **sempre lê o banco na hora** (não usa leitura guardada) e usa as mesmas regras de separar e a mesma ordem do cliente e do prestador. Se a leitura falhar, aparece o **motivo** na tela (ex.: o Firebase deste navegador está com outra conta) + "Tentar de novo".
- **Mais leve (v0.8.5):** para clientes e prestadores, a Home mostra na hora a última leitura guardada neste navegador (até 24 h, só divulgações, sem dados pessoais) e atualiza em seguida com o banco. Se a atualização falhar: aviso "Não foi possível atualizar agora. Mostrando a última leitura." + "Tentar de novo".
- **Prestador:** Home própria (v0.8.2) — comunicados, divulgações, eventos e grupos. **Nunca** vê dados de outros prestadores.
- **Indicação (v0.9.6):** cliente tem **Indicar a S.D** e prestador tem **Divulgar meu trabalho** — abrem o WhatsApp com a mensagem pronta + o link (`config.js → indicar` e `enderecoPublico`).
- **Google e WhatsApp (v0.9.6):** título, descrição, prévia do link (`og:`) e dados da organização (JSON-LD) no `<head>`; ver `docs/divulgacao-sem-custo.md`.

## Arquivos
| Arquivo | Para que serve |
|---|---|
| `index.html` / `home.css` / `home.js` | Página inicial: decide a visão (visitante, cliente ou prestador). |
| `home-prestador.js` / `home-prestador.css` | **v0.8.2** Home do prestador: seções, cartões, faixas rolantes e pop-up de detalhes. CSS só dentro de `.home-prestador` (classes `hp-`). |

## Home do prestador (v0.8.2 · US46)
Página **só informativa e de divulgação** (conceito interno: Comunidade e Networking Profissional).
Contatos, orçamentos e serviços ficam em **Seus Serviços** (v0.8.7; botão no topo da Home).

| Seção | O que mostra | Quando aparece |
|---|---|---|
| Comunicados da S.D | Avisos da plataforma para **todos os usuários** (público `todos`; discretos; "Importante" com borda amarela) | Se houver comunicado publicado para todos |
| Divulgações (v0.8.5) | Comunicados **só para prestadores** (todos os prestadores ou da área), com a etiqueta do público | Se houver comunicado publicado para prestadores |
| Agenda de eventos | Eventos **gerais** e da **área do prestador** (atividade principal ou secundária), do mais próximo ao mais distante. "Ver detalhes" abre um pop-up | Se houver evento publicado que ainda não passou |
| Grupos e comunidades | Grupos externos com botões das redes (WhatsApp, Telegram, Instagram, Facebook, YouTube, LinkedIn, Site) | Se houver grupo publicado |

- Sem nada publicado: uma mensagem discreta. Sem conexão: mensagem + "Tentar de novo".
- **Cartões rolam para o lado** (toque, setas no computador, teclado ← → Home End). A página nunca rola para o lado.
- Cartões por tela: celular 1 (com o próximo aparecendo) · tablet 2 · computador 3 · TV 4. Sem rolagem automática.
- Links externos: nova aba, `noopener noreferrer`, com o domínio escrito no pop-up.
- **Dados:** `firebase/divulgacoes.js` (coleção `divulgacoes`). Quem cadastra é o **adm**, pela aba Divulgações (modelo dos campos para o console: `docs/guia-tecnico.md`, seção 13). Sem dados fictícios no site.
- Etiqueta de público: "Todos os prestadores" ou "Para a sua área · Marcenaria". Exemplos criados pelo adm mostram "Exemplo ilustrativo" (v0.8.3).
- **Quem cadastra:** Perfil do adm → aba **Divulgações** (v0.8.3).

## Situação
✅ pronto · 🟠 pronto, falta teste real · ⬜ a fazer

- ✅ Home de visitante e de cliente (cliente vê prestadores reais perto dele; sem números fictícios — v0.7.9).
- 🟠 Home do visitante em 3 segundos + cartão de serviço → login → busca no serviço (v0.9.6) — testado com banco falso (PC, tablet, celular 320–375 px, claro e escuro); falta conferir no site publicado.
- ✅ Comunicados e anúncios da Home dos clientes: conferidos com contas reais de cliente (25/11/2026).
- ✅ Home do prestador: testada no site publicado (26/11) — o adm cadastrou eventos pela aba Divulgações; o prestador de Elétrica viu o evento de Elétrica e não o de Marcenaria.
- 🟠 Barra **Ver como** do adm: falta 1 conferência depois da correção de 25/11 (ver `componentes/ver-como/README.md`).
- 🟠 Pesquisa desligada pelo comando do adm (v0.9.5) — testado com banco falso; falta publicar as regras v0.9.5.
- ⬜ Pesquisa que entende o pedido (IA/machine learning) e leva direto aos prestadores certos — depois do MVP.
- ⬜ Na última versão antes do MVP: apagar pela aba Divulgações os **exemplos ilustrativos** (e as imagens `fotos/divulgacoes/exemplo-*.webp`) e os eventos de teste ("TESTE Claude… (apagar)").
- ⬜ Depois do MVP (US64–US67): divulgação paga, capacitação, "Confirmar que vou". Ver `docs/backlog.md`.
- ✅ v0.9.6 parte 5: título "O profissional certo, perto de você." (sem manutenção e sem cidade) e bloco **Por que a S.D?** (2 motivos). Logo oficial na barra e no rodapé; ícone do app na aba.

**Para finalizar a página:** fazer a conferência do "Ver como" e, na última versão antes do MVP, apagar os exemplos e os testes.

# Avisos — sino da NavBar (v0.8.0)

Carregado **sozinho** por `firebase/pedidos.js`. Mostra os avisos da coleção `avisos` (apagados em 30 dias) e os lembretes do cliente (orçamentos sem "Fechei com este" no 3º, 7º e 15º dia). Clicar abre o perfil na aba Serviços.

- **Apagar lidos (v0.9.5):** botão no topo do painel. Pede confirmação ("Apagar 2 avisos lidos? Não dá para desfazer.") e apaga do banco **só os já lidos** (regras área 60: quem recebe pode apagar o próprio aviso). Os lembretes não são apagados: somem quando o orçamento é resolvido. Se algum falhar, avisa e mostra de novo.
- Textos de cada tipo: bloco `1. TEXTO DE CADA TIPO` de `avisos.js`.
- E-mail e notificação no celular: **pago** (pausado). Hoje o aviso aparece quando a pessoa abre o site.

Arquivos: `avisos.js`, `avisos.css` (prefixo `sino-`).

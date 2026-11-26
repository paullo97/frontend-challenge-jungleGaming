# Arquitetura

## Rotas

| Rota | Acesso | Responsabilidade |
| --- | --- | --- |
| `/` | Público | Início e mercado; filtros, busca, ordenação, paginação e modal de autenticação via `?auth=login` ou `?auth=register`. |
| `/nft/$nftId` | Público | Detalhes da obra, edições, avaliações, favoritos e inclusão no carrinho. |
| `/profile` | Sessão exigida | Dados do perfil, avatar e alteração de senha. |
| `/profile/wallets` | Sessão exigida | Cadastro e gerenciamento das carteiras. |
| `/cart` | Sessão exigida | Quantidades, remoção, cupom e resumo do pedido. |
| `/checkout` | Sessão exigida | Dados do colecionador, seleção de carteira e pagamento simulado. |
| `/order-confirmation?orderId=...` | Público, conteúdo associado ao pedido autenticado | Recibo isolado, sem barra superior e rodapé. |
| Qualquer outra rota | Público | Tela 404. |

As rotas privadas carregam a sessão pelo TanStack Query e redirecionam para `/?auth=login` quando ela não existe ou expirou. O TanStack Router mantém filtros e paginação do catálogo na URL para suportar refresh e histórico do navegador.

As ilustrações originais continuam em PNG em `src/img`; a interface usa derivados WebP locais. DM Sans e Manrope são servidas de `public/fonts` com suas licenças OFL e sem requisições a Google Fonts.

## Dados e contratos

- A camada de interface usa Axios para chamadas REST. O TanStack Query mantém em cache sessão, catálogo, perfil e carteiras; as mutations atualizam ou invalidam as consultas relacionadas.
- O MSW fornece os handlers REST para sessão, catálogo, favoritos, carrinho, cotações, perfil, senha, carteiras e pedidos. Usuários de demonstração, sessão, perfil, carteiras, carrinho, favoritos, cotações e pedidos são isolados por `userId` no `localStorage`.
- A senha existe apenas no mock de autenticação e é representada por um derivado PBKDF2. Isso é uma simulação local, não autenticação pronta para produção.
- `POST /api/orders` recebe o pedido da tela de pagamento. A chave estável do pedido evita duplicação durante retentativas; cenários `payment-error` e `payment-timeout` retornam recusa ou timeout simulados. No timeout, o mock persiste o pedido pendente e a repetição do mesmo ID confirma esse pedido.

## Socket.IO e reconciliação

O app usa `socket.io-client` com transporte WebSocket (`/socket.io`). O cliente é importado depois que o worker MSW inicia, para que o interceptor seja instalado antes de `socket.io-client` capturar o construtor WebSocket. O handler usa `@mswjs/socket.io-binding` para tratar eventos Socket.IO sobre a conexão WebSocket interceptada.

- `client:subscribe`: `{ userId, scenario, orderId? }` registra a sessão e, quando aplicável, o pedido que será observado.
- `nft.updated`: `{ id, version, price?, available? }` atualiza o cache de catálogo/detalhe e uma cópia de reconciliação local. Versões repetidas ou antigas são descartadas.
- `order.updated`: `{ id, userId, version, status, transactionId? }` atualiza o pedido local apenas quando pertence ao usuário ativo e tem uma versão superior à salva.
- Ao reconectar, o cliente reenvia a inscrição e solicita novamente os pedidos pendentes. O refresh também cria uma conexão nova e reinscreve a sessão.

O adaptador usado é uma ponte de protocolo para os mocks, não um servidor Socket.IO completo. O README do pacote limita a conexão simulada ao namespace padrão e eventos textuais; recursos como namespaces customizados, ACKs, anexos binários e salas não são usados. Em produção, configure o endereço Socket.IO real em `VITE_SOCKET_URL` e substitua o transporte simulado por um servidor.

## Carrinho e checkout

Favoritos, carrinho e cupom usam os endpoints REST mockados e persistem por usuário entre refreshs e login/logout. A alteração de favorito é otimista na interface e volta ao valor anterior quando a API falha. O carrinho preserva os itens do visitante ao autenticar. A finalização exige perfil preenchido e ao menos uma carteira salva. O endpoint mock de pedidos confirma, recusa ou deixa o pedido pendente de acordo com o cenário, sem transferência de ativo ou valor real. O recibo lê o pedido salvo do usuário autenticado.

## Testes

Playwright executa 30 cenários em três projetos Chromium: desktop (1440 px), tablet (768 px) e mobile (390 px), totalizando 90 execuções. A suíte cobre filtros e histórico do catálogo, acesso a detalhes, conta e sessão, perfil/avatar/senha/carteiras, favoritos com rollback, carrinho/cupom, contratos REST, bloqueios e retentativas do checkout, pedido confirmado, eventos Socket.IO, estados de carregamento/erro e regressão visual. As 12 baselines de início, detalhe, carrinho e pagamento (quatro telas em cada viewport) estão em `tests/e2e/visual.spec.ts-snapshots/`.

Os testes iniciam o Vite em uma porta própria e limpam o estado do navegador a cada caso. O relatório HTML e traces de falha são gravados em `playwright-report/` e `test-results/`.

## Limitações conhecidas

Os provedores sociais, newsletter, redes sociais, suporte e links editoriais são elementos de demonstração. A galeria do detalhe reutiliza a imagem principal nas miniaturas. O checkout permite selecionar carteira, rede e método de pagamento e simula recusa/timeout, mas não simula conexão ou desconexão de um provedor de carteira. Os testes cobrem eventos Socket.IO e cotação REST desatualizada separadamente; ainda não exercitam a alteração de preço durante um checkout ativo nem a reconexão de um pedido pendente. O mock de timeout valida a retentativa idempotente, mas não substitui reconciliação com uma blockchain ou provedor real.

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

### Contratos REST

Todas as respostas usam JSON. Respostas de erro seguem `{ error: { code, message, field? } }`; os códigos representam validação 400, sessão não autenticada 401, recusa/transição inválida 402/409/504 e recurso inexistente 404.

| Área | Contratos principais |
| --- | --- |
| Sessão | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/session`, `POST /api/auth/logout` |
| Catálogo | `GET /api/nfts?q=&category=&sort=&page=&min=&max=&available=&auction=`, `GET /api/nfts/:nftId` |
| Favoritos | `GET /api/favorites`, `POST /api/favorites`, `DELETE /api/favorites/:nftId` |
| Carrinho | `GET /api/cart`, `POST /api/cart/items`, `PATCH /api/cart/items/:nftId`, `DELETE /api/cart/items/:nftId` |
| Cotação | `POST /api/quote` recebe itens e cupom e devolve subtotal, desconto, taxa de rede e total em ETH como strings |
| Pedidos | `GET /api/orders`, `GET /api/orders/:orderId`, `POST /api/orders` com `Idempotency-Key` |
| Perfil | `GET /api/profile`, `PUT /api/profile`, `PUT /api/profile/password` |
| Carteiras | `GET /api/wallets`, `POST /api/wallets`, `PATCH /api/wallets/:walletId`, `DELETE /api/wallets/:walletId` |

O preço e a cotação trafegam em strings decimais e os cálculos usam `BigInt` em milésimos de ETH para evitar perda de precisão. Quantidades são inteiros positivos. `POST /api/orders` valida a cotação atual, cupom, disponibilidade e o fingerprint do pedido. Reutilizar uma chave de idempotência com conteúdo diferente devolve 409; repetir o mesmo conteúdo retorna o mesmo pedido ou mantém o estado pendente.

### Sessão e isolamento

A sessão é recuperada pelo `GET /api/auth/session` no TanStack Query. Logout cancela consultas privadas, remove dados privados do cache, limpa a sessão de memória e encerra a conexão Socket.IO da sessão anterior. Usuários, perfil, carteiras, carrinho, cupom, favoritos, cotações e pedidos são persistidos em chaves separadas por `userId` no `localStorage`. Itens de visitante têm uma chave separada e são migrados ao primeiro login/cadastro.

A senha existe apenas no mock e é armazenada como derivado PBKDF2 com salt, não como texto puro. Isso é uma simulação local, não substitui autenticação segura de servidor.

### Carrinho e cache

O carrinho persistido é a fonte de item/quantidade enquanto o usuário navega. O TanStack Query mantém sessão por 60 segundos, catálogo por 30 segundos e detalhes por 60 segundos. A cotação tem `staleTime: 0` e não faz retry automático. Mutations de perfil, carteira e favoritos atualizam ou invalidam as consultas relacionadas. Logout usa `gcTime: 0` para as mutations e remove consultas privadas.

O filtro e a página do catálogo ficam na URL. A chave da consulta inclui todos os parâmetros para evitar mistura entre resultados. Quando o carrinho muda, o desconto e o total são recalculados por uma nova cotação REST.

## Socket.IO e reconciliação

O app usa `socket.io-client` com transporte WebSocket (`/socket.io`). O cliente é importado depois que o worker MSW inicia, para que o interceptor seja instalado antes de `socket.io-client` capturar o construtor WebSocket. O handler usa `@mswjs/socket.io-binding` para tratar eventos Socket.IO sobre a conexão WebSocket interceptada.

- `client:subscribe`: `{ userId, scenario, orderId? }` registra a sessão e, quando aplicável, o pedido que será observado.
- `nft.updated`: `{ id, version, price?, available? }` atualiza o cache de catálogo/detalhe e uma cópia de reconciliação local. Versões repetidas ou antigas são descartadas.
- `order.updated`: `{ id, userId, version, status, transactionId? }` atualiza o pedido local apenas quando pertence ao usuário ativo e tem uma versão superior à salva.
- Ao reconectar, o cliente reenvia a inscrição e solicita novamente os pedidos pendentes. O refresh também cria uma conexão nova e reinscreve a sessão.

O adaptador usado é uma ponte de protocolo para os mocks, não um servidor Socket.IO completo. O README do pacote limita a conexão simulada ao namespace padrão e eventos textuais; recursos como namespaces customizados, ACKs, anexos binários e salas não são usados. Em produção, configure o endereço Socket.IO real em `VITE_SOCKET_URL` e substitua o transporte simulado por um servidor.

Os eventos são aplicados pelo `socket.io-client`, não por setters diretos da UI. Ao conectar, o cliente reenvia `client:subscribe`, invalida/refaz consultas REST do catálogo e consulta cada pedido pendente pela API. Qualquer consulta antiga não deve sobrescrever uma versão mais nova: o cliente mantém mapas de versão por NFT e pedido. Eventos de outro `userId` são ignorados. O listener é removido e o socket é desconectado no teardown da ponte ou na troca de sessão.

## Carrinho e checkout

Favoritos, carrinho e cupom usam os endpoints REST mockados e persistem por usuário entre refreshs e login/logout. A alteração de favorito é otimista na interface e volta ao valor anterior quando a API falha. O carrinho preserva os itens do visitante ao autenticar. A finalização exige perfil preenchido e ao menos uma carteira salva. O endpoint mock de pedidos confirma, recusa ou deixa o pedido pendente de acordo com o cenário, sem transferência de ativo ou valor real. O recibo lê o pedido salvo do usuário autenticado.

## Testes

Playwright executa 30 cenários em três projetos Chromium: desktop (1440 px), tablet (768 px) e mobile (390 px), totalizando 90 execuções. A suíte cobre filtros e histórico do catálogo, acesso a detalhes, conta e sessão, perfil/avatar/senha/carteiras, favoritos com rollback, carrinho/cupom, contratos REST, bloqueios e retentativas do checkout, pedido confirmado, eventos Socket.IO, estados de carregamento/erro e regressão visual. As 12 baselines de início, detalhe, carrinho e pagamento (quatro telas em cada viewport) estão em `tests/e2e/visual.spec.ts-snapshots/`.

Os testes iniciam o Vite em uma porta própria e limpam o estado do navegador a cada caso. O relatório HTML e traces de falha são gravados em `playwright-report/` e `test-results/`.

## Limitações conhecidas

Os provedores sociais, newsletter, redes sociais, suporte e links editoriais são elementos de demonstração. A galeria do detalhe reutiliza a imagem principal nas miniaturas. O checkout permite selecionar carteira, rede e método de pagamento e simula recusa/timeout, mas não simula conexão ou desconexão de um provedor de carteira. Os testes cobrem eventos Socket.IO e cotação REST desatualizada separadamente; ainda não exercitam a alteração de preço durante um checkout ativo nem a reconexão de um pedido pendente. O mock de timeout valida a retentativa idempotente, mas não substitui reconciliação com uma blockchain ou provedor real.

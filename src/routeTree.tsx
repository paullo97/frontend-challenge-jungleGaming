import {
  createRootRouteWithContext,
  createRoute,
  redirect,
} from "@tanstack/react-router";
import type { QueryClient } from "@tanstack/react-query";
import { HomePage } from "./views/HomePage";
import { ProfilePage } from "./views/ProfilePage";
import { WalletsPage } from "./views/WalletsPage";
import { NFTDetailsPage } from "./views/NFTDetailsPage";
import { CartPage } from "./views/CartPage";
import { CheckoutPage } from "./views/CheckoutPage";
import { OrderConfirmationPage } from "./views/OrderConfirmationPage";
import { NotFoundPage } from "./views/NotFoundPage";
import type { AuthMode } from "./components/auth/auth.types";
import { sessionQueryKey } from "./features/auth/auth.queries";
import { getSession } from "./features/auth/auth.api";
import { RootLayout } from "./components/layout/RootLayout";
import type { CatalogParams } from "./features/catalog/catalog.types";

async function requireSession(context: { queryClient: QueryClient }) {
  const session = await context.queryClient.query({
    queryKey: sessionQueryKey,
    queryFn: getSession,
    staleTime: 0,
  });
  if (!session) {
    throw redirect({ to: "/", search: { auth: "login" } });
  }
}

const rootRoute = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: RootLayout,
  notFoundComponent: NotFoundPage,
});
export const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  validateSearch: (search: Record<string, unknown>): { auth?: AuthMode; returnNftId?: string } & CatalogParams => ({
    auth: search.auth === "login" || search.auth === "register" ? search.auth : undefined,
    returnNftId: typeof search.returnNftId === 'string' ? search.returnNftId : undefined,
    q: typeof search.q === 'string' ? search.q : undefined,
    category: typeof search.category === 'string' ? search.category : undefined,
    sort: search.sort === 'price-asc' || search.sort === 'price-desc' ? search.sort : undefined,
    page: Number.isFinite(Number(search.page)) && Number(search.page) > 1 ? Math.floor(Number(search.page)) : undefined,
    min: typeof search.min === 'string' ? search.min : undefined,
    max: typeof search.max === 'string' ? search.max : undefined,
    available: search.available === true || search.available === 'true' ? true : undefined,
    auction: search.auction === true || search.auction === 'true' ? true : undefined,
  }),
  component: HomePage,
});

export const profileRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/profile",
  beforeLoad: ({ context }) => requireSession(context),
  component: ProfilePage,
});

export const walletsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/profile/wallets",
  beforeLoad: ({ context }) => requireSession(context),
  component: WalletsPage,
});

export const nftDetailsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/nft/$nftId",
  component: NFTDetailsPage,
});

export const cartRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/cart",
  beforeLoad: ({ context }) => requireSession(context),
  component: CartPage,
});

export const checkoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/checkout",
  beforeLoad: ({ context }) => requireSession(context),
  component: CheckoutPage,
});

export const orderConfirmationRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/order-confirmation",
  validateSearch: (search: Record<string, unknown>): { orderId?: string } => ({ orderId: typeof search.orderId === 'string' ? search.orderId : undefined }),
  component: OrderConfirmationPage,
});

export const routeTree = rootRoute.addChildren([homeRoute, profileRoute, walletsRoute, nftDetailsRoute, cartRoute, checkoutRoute, orderConfirmationRoute]);

import {
  createRootRouteWithContext,
  createRoute,
  redirect,
} from "@tanstack/react-router";
import type { QueryClient } from "@tanstack/react-query";
import { lazyRouteComponent } from "@tanstack/react-router";
import { HomePage } from "./views/HomePage";
import { NFTDetailsPage } from "./views/NFTDetailsPage";
import type { AuthMode } from "./components/auth/auth.types";
import { sessionQueryKey } from "./features/auth/auth.queries";
import { getSession } from "./features/auth/auth.api";
import { RootLayout } from "./components/layout/RootLayout";
import type { CatalogParams } from "./features/catalog/catalog.types";

async function requireSession(context: { queryClient: QueryClient }, location: { pathname: string; searchStr: string }) {
  const session = await context.queryClient.query({
    queryKey: sessionQueryKey,
    queryFn: getSession,
    staleTime: 0,
  });
  if (!session) {
    const returnTo = `${location.pathname}${location.searchStr}`
    throw redirect({ to: "/", search: { auth: "login", returnTo } });
  }
}

const rootRoute = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: RootLayout,
  notFoundComponent: lazyRouteComponent(() => import("./views/NotFoundPage"), "NotFoundPage"),
});
export const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  validateSearch: (
    search: Record<string, unknown>,
  ): { auth?: AuthMode; returnNftId?: string; returnTo?: string } & CatalogParams => ({
    auth:
      search.auth === "login" || search.auth === "register"
        ? search.auth
        : undefined,
    returnNftId:
      typeof search.returnNftId === "string" ? search.returnNftId : undefined,
    returnTo: typeof search.returnTo === 'string' && search.returnTo.startsWith('/') && !search.returnTo.startsWith('//') ? search.returnTo : undefined,
    q: typeof search.q === "string" ? search.q : undefined,
    category: typeof search.category === "string" ? search.category : undefined,
    sort:
      search.sort === "price-asc" || search.sort === "price-desc"
        ? search.sort
        : undefined,
    page:
      Number.isFinite(Number(search.page)) && Number(search.page) > 1
        ? Math.floor(Number(search.page))
        : undefined,
    min: typeof search.min === "string" ? search.min : undefined,
    max: typeof search.max === "string" ? search.max : undefined,
    available:
      search.available === true || search.available === "true"
        ? true
        : undefined,
    auction:
      search.auction === true || search.auction === "true" ? true : undefined,
  }),
  component: HomePage,
});

export const profileRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/profile",
  beforeLoad: ({ context, location }) => requireSession(context, location),
  component: lazyRouteComponent(() => import("./views/ProfilePage"), "ProfilePage"),
});

export const walletsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/profile/wallets",
  beforeLoad: ({ context, location }) => requireSession(context, location),
  component: lazyRouteComponent(() => import("./views/WalletsPage"), "WalletsPage"),
});

export const nftDetailsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/nft/$nftId",
  component: NFTDetailsPage,
});

export const cartRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/cart",
  beforeLoad: ({ context, location }) => requireSession(context, location),
  component: lazyRouteComponent(() => import("./views/CartPage"), "CartPage"),
});

export const checkoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/checkout",
  beforeLoad: ({ context, location }) => requireSession(context, location),
  component: lazyRouteComponent(() => import("./views/CheckoutPage"), "CheckoutPage"),
});

export const orderConfirmationRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/order-confirmation",
  validateSearch: (search: Record<string, unknown>): { orderId?: string } => ({
    orderId: typeof search.orderId === "string" ? search.orderId : undefined,
  }),
  component: lazyRouteComponent(() => import("./views/OrderConfirmationPage"), "OrderConfirmationPage"),
});

export const routeTree = rootRoute.addChildren([
  homeRoute,
  profileRoute,
  walletsRoute,
  nftDetailsRoute,
  cartRoute,
  checkoutRoute,
  orderConfirmationRoute,
]);

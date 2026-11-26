import {
  createRootRouteWithContext,
  createRoute,
  redirect,
} from "@tanstack/react-router";
import type { QueryClient } from "@tanstack/react-query";
import { HomePage } from "./views/HomePage";
import { ProfilePage } from "./views/ProfilePage";
import { NotFoundPage } from "./views/NotFoundPage";
import type { AuthMode } from "./components/auth/auth.types";
import { sessionQueryKey } from "./features/auth/auth.queries";
import { getSession } from "./features/auth/auth.api";
import { RootLayout } from "./components/layout/RootLayout";

const rootRoute = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: RootLayout,
  notFoundComponent: NotFoundPage,
});
export const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  validateSearch: (search: Record<string, unknown>): { auth?: AuthMode } => ({
    auth:
      search.auth === "login" || search.auth === "register"
        ? search.auth
        : undefined,
  }),
  component: HomePage,
});

export const profileRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/profile",
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.query({
      queryKey: sessionQueryKey,
      queryFn: getSession,
      staleTime: 0, // Pra pedir uma verificação atual!!!!!11!
    })

    if (!session) {
      throw redirect({
        to: "/",
        search: { auth: "login" },
      });
    }
  },
  component: ProfilePage,
});
export const routeTree = rootRoute.addChildren([homeRoute, profileRoute]);

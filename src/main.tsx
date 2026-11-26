import ReactDOM from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider, createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree";
import { setApiReady } from "./lib/api";
import "./styles.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
  },
});
const router = createRouter({ routeTree, context: { queryClient } });
declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

const apiReady =
  import.meta.env.DEV || import.meta.env.VITE_ENABLE_MOCKS === "true"
    ? new Promise<void>((resolve, reject) => {
        window.setTimeout(() => {
          void import("./mocks/browser")
            .then(({ worker }) =>
              worker.start({ onUnhandledRequest: "bypass" }),
            )
            .then(() => resolve(), reject);
        }, 0);
      })
    : Promise.resolve();

setApiReady(apiReady);
void apiReady.catch((error: unknown) => {
  console.error("Não foi possível iniciar os mocks da API.", error);
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={queryClient}>
    <RouterProvider router={router} />
  </QueryClientProvider>,
);

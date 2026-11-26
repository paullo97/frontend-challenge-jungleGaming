import { HeroSection } from "../components/home/HeroSection.tsx";
import { FeaturedCollection } from "../components/home/FeaturedCollection";
import { HomeHighlights } from "../components/home/HomeHighlights";
import { AuthDialog } from "../components/auth/AuthDialog";
import type { AuthMode } from "../components/auth/auth.types";
import { useNavigate, useSearch } from "@tanstack/react-router";
import type { CatalogParams } from "../features/catalog/catalog.types";

export function HomePage() {
  const search = useSearch({ from: "/" });
  const { auth } = search;
  const navigate = useNavigate({ from: "/" });

  const catalogFilters: CatalogParams = {
    q: search.q,
    category: search.category,
    sort: search.sort,
    page: search.page,
    min: search.min,
    max: search.max,
    available: search.available,
    auction: search.auction,
  }

  const updateAuthMode = (mode: AuthMode | undefined, replace = false) => {
    void navigate({
      search: (previous) => ({ ...previous, auth: mode }),
      replace,
    });
  };

  const handleAuthSuccess = () => {
    if (search.returnNftId) {
      void navigate({ to: '/nft/$nftId', params: { nftId: search.returnNftId } });
    } else {
      void navigate({ to: "/profile" });
    }
  };

  const updateCatalogFilters = (changes: Partial<CatalogParams>) => {
    void navigate({ search: (previous) => ({ ...previous, ...changes, page: changes.page && changes.page > 1 ? changes.page : undefined }) });
  };

  return (
    <main className="mx-auto max-w-[1440px] px-[6.4%] max-sm:px-[18px]">
      <HeroSection />
      <FeaturedCollection filters={catalogFilters} onChange={updateCatalogFilters} />
      <HomeHighlights />
      <AuthDialog
        open={auth !== undefined}
        mode={auth ?? "login"}
        onModeChange={(mode) => updateAuthMode(mode)}
        onOpenChange={(open) => {
          if (!open) updateAuthMode(undefined, true);
        }}
        onRegisterSuccess={() => handleAuthSuccess()}
        onLoginSuccess={() => handleAuthSuccess()}
      />
    </main>
  );
}

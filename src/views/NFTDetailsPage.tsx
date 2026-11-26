import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Heart,
  Minus,
  Plus,
  Share2,
  ShoppingCart,
  Star,
  ZoomIn,
} from "lucide-react";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { NFTCard } from "../components/home/NFTCard";
import { useAuthSession } from "../features/auth/auth.queries";
import { nfts } from "../features/catalog/catalog.data";
import { useNFT } from "../features/catalog/catalog.queries";
import type { NFTItem } from "../features/catalog/catalog.types";
import { addFavorite, getFavorites, removeFavorite } from "../features/catalog/favorites.api";
import { addCartItem } from "../features/cart/cart.api";
import { formatETH, multiplyETH } from "../features/cart/eth";
import {
  guestCartStorageKey,
  readCart,
  writeCart,
} from "../features/cart/cart.storage";

function Price({ item }: { item: NFTItem }) {
  return <span>{item.price.replace(".", ",")} ETH</span>;
}

export function NFTDetailsPage() {
  const { nftId } = useParams({ from: "/nft/$nftId" });
  const { data: session, isPending: sessionPending } = useAuthSession();
  const navigate = useNavigate();
  const query = useNFT(nftId);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [tab, setTab] = useState<"details" | "reviews">("details");
  const [favorite, setFavorite] = useState(false);
  const [favoriteBusy, setFavoriteBusy] = useState(true);
  const [notice, setNotice] = useState("");
  const item = query.data;
  const images = item ? [item.image, item.image, item.image, item.image] : [];

  useEffect(() => {
    setSelectedImage(0);
    setQuantity(1);
    setNotice("");
    if (sessionPending) {
      setFavoriteBusy(true);
      return;
    }
    if (!session || !item) {
      setFavorite(false);
      setFavoriteBusy(false);
      return;
    }
    let active = true;
    setFavoriteBusy(true);
    void getFavorites()
      .then((saved) => {
        if (active) setFavorite(saved.includes(item.id));
      })
      .catch(() => {
        if (active) {
          setFavorite(false);
          setNotice("Não foi possível carregar seus favoritos.");
        }
      })
      .finally(() => {
        if (active) setFavoriteBusy(false);
      });
    return () => {
      active = false;
    };
  }, [item, session, sessionPending]);

  function toggleFavorite() {
    if (!item || sessionPending || favoriteBusy) return;
    if (!session) {
      void navigate({
        to: "/",
        search: { auth: "login", returnNftId: item.id },
      });
      return;
    }
    const previousFavorite = favorite;
    setFavorite(!previousFavorite);
    setFavoriteBusy(true);
    setNotice("");
    const request = previousFavorite
      ? removeFavorite(item.id)
      : addFavorite(item.id);
    void request
      .catch(() => {
        setFavorite(previousFavorite);
        setNotice("Não foi possível atualizar seus favoritos. Tente novamente.");
      })
      .finally(() => setFavoriteBusy(false));
  }

  function addToCart() {
    if (!item) return;
    if (!session) {
      const guestCart = readCart("guest");
      const existing = guestCart.find((line) => line.nftId === item.id);
      const nextQuantity = Math.min(
        item.available,
        (existing?.quantity ?? 0) + quantity,
      );
      const nextCart = existing
        ? guestCart.map((line) =>
            line.nftId === item.id
              ? { ...line, quantity: nextQuantity }
              : line,
          )
        : [...guestCart, { nftId: item.id, quantity: nextQuantity }];
      localStorage.setItem(guestCartStorageKey, JSON.stringify(nextCart));
      void navigate({
        to: "/",
        search: { auth: "login", returnNftId: item.id },
      });
      return;
    }
    void addCartItem({ nftId: item.id, quantity }).then((next) => {
      writeCart(session.user.id, next);
      setNotice(`${item.name} foi adicionado ao carrinho.`);
    }).catch(() => setNotice("A quantidade solicitada não está disponível."));
  }

  if (query.isPending)
    return (
      <main className="mx-auto min-h-[2490px] max-w-[1440px] px-[6.4%] py-7 max-sm:px-[18px] lg:min-h-[1450px]">
        <div className="mb-5 h-4 w-48 animate-pulse rounded-sm bg-[var(--surface)] motion-reduce:animate-none" />
        <div className="grid gap-7 lg:grid-cols-[minmax(0,1.1fr)_minmax(330px,.9fr)]">
          <div className="aspect-square animate-pulse rounded-sm bg-[var(--surface)] motion-reduce:animate-none" />
          <div className="h-[420px] animate-pulse rounded-sm bg-[var(--surface)] motion-reduce:animate-none" />
        </div>
        <div className="mt-12 h-64 animate-pulse rounded-sm bg-[var(--surface)] motion-reduce:animate-none" />
        <div className="mt-12 grid grid-cols-2 gap-3 lg:grid-cols-5">
          {Array.from({ length: 5 }, (_, index) => (
            <div
              key={index}
              className="aspect-square animate-pulse rounded-sm bg-[var(--surface)] motion-reduce:animate-none"
            />
          ))}
        </div>
      </main>
    );
  if (query.isError || !item)
    return (
      <main className="mx-auto grid min-h-[70vh] max-w-[1440px] place-items-center px-5">
        <div className="text-center">
          <p className="mb-2 font-display text-xl font-bold">
            NFT não encontrado
          </p>
          <p className="mb-5 text-xs text-[var(--text-muted)]">
            Esse item pode ter sido removido ou o endereço está incorreto.
          </p>
          <Button asChild className="bg-[var(--accent)] text-[#21150d]">
            <Link to="/">Voltar ao mercado</Link>
          </Button>
        </div>
      </main>
    );

  const related = nfts
    .filter((nft) => nft.id !== item.id && nft.category === item.category)
    .slice(0, 5);
  const galleryPosition = ["center", "45% 30%", "center 70%", "60% center"][
    selectedImage
  ];
  const editionLabels = [
    ...new Set([
      item.edition,
      `1/${item.supply}`,
      `${item.available} DISPONÍVEIS`,
    ]),
  ];

  return (
    <main className="mx-auto min-h-[70vh] w-full max-w-[1440px] px-[6.4%] pb-12 pt-7 max-sm:px-[14px] max-sm:pb-24 max-sm:pt-3">
      <link rel="preload" as="image" href={item.image} fetchPriority="high" />
      <div className="mb-3 hidden items-center gap-2 text-[10px] text-[var(--text-muted)] sm:flex">
        <Link to="/" className="hover:text-[var(--accent)]">
          Início
        </Link>
        <ChevronRight size={12} />
        <Link to="/" hash="explorar" className="hover:text-[var(--accent)]">
          Mercado
        </Link>
        <ChevronRight size={12} />
        <span className="truncate text-[var(--text)]">{item.name}</span>
      </div>
      <div className="mb-3 flex items-center justify-between sm:hidden">
        <Link
          to="/"
          hash="explorar"
          aria-label="Voltar ao mercado"
          className="grid size-8 place-items-center rounded-full bg-[var(--surface)]"
        >
          <ArrowLeft size={16} />
        </Link>
        <span className="font-mono text-[9px]">{item.collection}</span>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={
            favorite ? "Remover dos favoritos" : "Adicionar aos favoritos"
          }
          disabled={sessionPending || favoriteBusy}
          onClick={toggleFavorite}
          className="grid place-items-center rounded-full bg-[var(--surface)] p-0 text-[var(--accent)]"
        >
          <Heart size={15} fill={favorite ? "currentColor" : "none"} />
        </Button>
      </div>
      <section className="grid gap-7 lg:grid-cols-[minmax(0,1.1fr)_minmax(330px,.9fr)] lg:gap-8">
        <div className="grid grid-cols-[58px_minmax(0,1fr)] gap-3 sm:grid-cols-[72px_minmax(0,1fr)] sm:gap-4 max-sm:grid-cols-1">
          <div className="flex flex-col gap-2 max-sm:hidden">
            {images.map((image, index) => (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                key={index}
                onClick={() => setSelectedImage(index)}
                aria-label={`Ver imagem ${index + 1}`}
                aria-pressed={selectedImage === index}
                className={`h-auto w-full rounded-sm border p-0 ${selectedImage === index ? "border-[var(--accent)]" : "border-[var(--border-soft)]"}`}
              >
                <img
                  src={image}
                  alt=""
                  className="size-full object-cover"
                  style={{
                    objectPosition: [
                      "center",
                      "50% 28%",
                      "center 75%",
                      "60% center",
                    ][index],
                  }}
                />
              </Button>
            ))}
          </div>
          <div className="relative aspect-square overflow-hidden rounded-sm bg-[var(--surface)] max-sm:rounded-xl">
            <img
              src={images[selectedImage]}
              alt={item.name}
              fetchPriority="high"
              decoding="async"
              className="size-full object-cover"
              style={{ objectPosition: galleryPosition }}
            />
            <span className="absolute right-3 top-3 grid size-8 place-items-center rounded-full bg-[#17110fcf] text-[var(--text)]">
              <ZoomIn size={16} />
            </span>
          </div>
        </div>
        <div className="space-y-4 max-sm:space-y-2.5">
          <div>
            <p className="mb-1 hidden text-[10px] text-[var(--text-muted)] sm:block">
              {item.collection}{" "}
              <span className="text-[var(--accent)]">· Coleção verificada</span>
            </p>
            <h1 className="font-display text-2xl font-bold sm:text-3xl max-sm:text-base">
              {item.name}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-[10px] text-[var(--text-muted)] max-sm:text-[8px]">
              <span>
                Criado por <b className="text-[var(--text)]">{item.artist}</b>{" "}
                <span className="text-[var(--text-subtle)]">
                  {item.artistHandle}
                </span>
              </span>
              <span className="inline-flex items-center gap-1 text-[var(--accent)]">
                <Star size={12} fill="currentColor" /> 4,9{" "}
                <span className="text-[var(--text-muted)]">
                  · {item.reviews} avaliações
                </span>
              </span>
            </div>
          </div>
          <div className="border-y border-[var(--border-soft)] py-4 max-sm:py-2">
            <h2 className="mb-2 text-xs font-bold max-sm:text-[9px]">
              Sobre este NFT:
            </h2>
            <p className="font-mono text-[10px] leading-5 text-[#b69f83] max-sm:text-[8px] max-sm:leading-4">
              {item.description}
            </p>
            <div className="mt-4 max-sm:mt-2">
              <p className="mb-2 text-[10px] font-bold max-sm:text-[8px]">
                Edição:
              </p>
              <div className="flex gap-2">
                {editionLabels.map((edition) => (
                  <span
                    key={edition}
                    className="rounded-full border border-[var(--border)] px-2 py-1 font-mono text-[9px] text-[var(--text-muted)] max-sm:px-1.5 max-sm:py-0.5 max-sm:text-[7px]"
                  >
                    {edition}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="icon-sm"
              aria-label="Diminuir quantidade"
              disabled={quantity <= 1}
              onClick={() => setQuantity((value) => Math.max(1, value - 1))}
              className="bg-[var(--accent)] text-[#21150d]"
            >
              <Minus size={15} />
            </Button>
            <span
              aria-live="polite"
              className="min-w-7 text-center text-sm font-bold"
            >
              {quantity}
            </span>
            <Button
              type="button"
              variant="secondary"
              size="icon-sm"
              aria-label="Aumentar quantidade"
              disabled={quantity >= item.available}
              onClick={() =>
                setQuantity((value) => Math.min(item.available, value + 1))
              }
              className="bg-[var(--accent)] text-[#21150d]"
            >
              <Plus size={15} />
            </Button>
            <span className="ml-2 text-[9px] text-[var(--text-subtle)]">
              Disponíveis: {item.available}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 max-sm:hidden">
            <Button
              type="button"
              onClick={addToCart}
              className="h-9 min-w-32 bg-[var(--accent)] px-5 text-[10px] font-bold text-[#21150d] hover:bg-[var(--accent-hover)]"
            >
              <ShoppingCart size={14} />
              Adicionar ao carrinho
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={sessionPending || favoriteBusy}
              onClick={toggleFavorite}
              className="h-9 border-[var(--accent)] text-[10px] text-[var(--accent)]"
            >
              <Heart size={14} fill={favorite ? "currentColor" : "none"} />
              {favorite ? "Favoritado" : "Favoritar"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Compartilhar NFT"
              onClick={() => {
                void navigator.clipboard?.writeText(window.location.href);
                setNotice("Link do NFT copiado.");
              }}
            >
              <Share2 size={14} />
            </Button>
          </div>
          {notice && (
            <p role="status" className="text-[10px] text-[var(--success)]">
              {notice}
            </p>
          )}
          <p className="text-[10px] text-[var(--text-subtle)]">
            ID do token: #{item.tokenId} <span className="mx-2">·</span> Rede:{" "}
            {item.blockchain}
          </p>
          <p className="text-[10px] text-[var(--text-subtle)]">
            Preço atual:{" "}
            <strong className="text-sm text-[var(--accent)]">
              <Price item={item} />
            </strong>
            {item.previousPrice && (
              <del className="ml-2">
                {item.previousPrice.replace(".", ",")} ETH
              </del>
            )}
          </p>
          <Card className="gap-0 rounded-sm border-[var(--border-soft)] bg-[var(--surface)] p-3 text-[9px] leading-4 text-[var(--text-muted)] shadow-none">
            <p className="mb-1 font-bold text-[var(--text)]">
              Informações da coleção
            </p>
            <p>
              Coleção:{" "}
              <span className="text-[var(--accent)]">{item.collection}</span>
            </p>
            <p>Contrato: {item.contract}</p>
            <p>
              Blockchain: {item.blockchain}{" "}
              <Check size={11} className="inline text-[var(--success)]" />
            </p>
          </Card>
        </div>
      </section>
      <div className="fixed inset-x-3 bottom-3 z-40 flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[#21150f]/95 p-2.5 shadow-xl backdrop-blur sm:hidden">
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="secondary"
            size="icon-xs"
            aria-label="Diminuir quantidade"
            disabled={quantity <= 1}
            onClick={() => setQuantity((value) => Math.max(1, value - 1))}
            className="size-7 bg-[var(--accent)] text-[#21150d]"
          >
            <Minus size={12} />
          </Button>
          <span className="min-w-5 text-center text-[10px]">{quantity}</span>
          <Button
            type="button"
            variant="secondary"
            size="icon-xs"
            aria-label="Aumentar quantidade"
            disabled={quantity >= item.available}
            onClick={() =>
              setQuantity((value) => Math.min(item.available, value + 1))
            }
            className="size-7 bg-[var(--accent)] text-[#21150d]"
          >
            <Plus size={12} />
          </Button>
        </div>
        <strong className="ml-auto text-[10px] text-[var(--accent)]">
          {formatETH(multiplyETH(item.price, quantity))} ETH
        </strong>
        <Button
          type="button"
          onClick={addToCart}
          aria-label="Adicionar ao carrinho"
          className="h-8 rounded-full bg-[var(--accent)] px-4 text-[9px] font-bold text-[#21150d]"
        >
          Comprar NFT
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Abrir carrinho"
          onClick={() => void navigate({ to: "/cart" })}
          className="grid place-items-center rounded-full bg-[var(--surface-raised)] p-0"
        >
          <ShoppingCart size={14} />
        </Button>
      </div>

      <section className="mt-12 border-t border-[var(--border-soft)] pt-5">
        <div
          role="tablist"
          aria-label="Informações do NFT"
          className="mb-5 flex gap-6 border-b border-[var(--border-soft)]"
        >
          <Button
            type="button"
            variant="ghost"
            size="sm"
            role="tab"
            aria-selected={tab === "details"}
            onClick={() => setTab("details")}
            className={`h-auto rounded-none bg-transparent px-0 py-3 text-[11px] hover:bg-transparent ${tab === "details" ? "border-b-2 border-[var(--accent)] font-bold text-[var(--accent)]" : "text-[var(--text-muted)]"}`}
          >
            Detalhes do NFT
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            role="tab"
            aria-selected={tab === "reviews"}
            onClick={() => setTab("reviews")}
            className={`h-auto rounded-none bg-transparent px-0 py-3 text-[11px] hover:bg-transparent ${tab === "reviews" ? "border-b-2 border-[var(--accent)] font-bold text-[var(--accent)]" : "text-[var(--text-muted)]"}`}
          >
            Avaliações de colecionadores ({item.reviews})
          </Button>
        </div>
        {tab === "details" ? (
          <div className="space-y-4 font-mono text-[10px] leading-5 text-[#b69f83]">
            <p>
              {item.name} é uma obra digital original da coleção{" "}
              {item.collection}. Cada atributo foi armazenado nos metadados do
              token e verificado na rede {item.blockchain}. A obra explora
              identidade, movimento e luz em um mundo digital sem fronteiras.
            </p>
            <p>
              A propriedade inclui a arte em alta resolução, lançamentos
              exclusivos para colecionadores e um registro permanente de
              procedência na rede. A edição é limitada e sua autenticidade pode
              ser verificada publicamente.
            </p>
            <p>
              <b className="text-[var(--text)]">Rede:</b>
              <br />
              Registrado na {item.blockchain} com metadados armazenados no IPFS.
            </p>
            <p>
              <b className="text-[var(--text)]">Contrato:</b>
              <br />
              Direitos autorais do criador: 5% nas vendas secundárias, pagos
              automaticamente.
            </p>
            <p>
              <b className="text-[var(--text)]">Atributos:</b>{" "}
              {(Array.isArray(item.attributes) ? item.attributes : [])
                .map((attribute) => `${attribute.trait}: ${attribute.value}`)
                .join(" · ") || "Atributos não informados."}
            </p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: Math.min(3, item.reviews) }).map(
              (_, index) => (
                <Card
                  role="article"
                  key={index}
                  className="gap-0 rounded-sm border-[var(--border-soft)] bg-[var(--surface)] p-4 shadow-none"
                >
                  <div className="mb-2 flex items-center justify-between text-[10px]">
                    <strong>
                      Colecionador{" "}
                      {["M. Oliveira", "A. Santos", "R. Lima"][index]}
                    </strong>
                    <span className="text-[var(--accent)]">★★★★★</span>
                  </div>
                  <p className="text-[9px] leading-4 text-[var(--text-muted)]">
                    Uma peça incrível, com acabamento e detalhes que ficam ainda
                    melhores de perto.
                  </p>
                </Card>
              ),
            )}
          </div>
        )}
      </section>
      <section className="mt-12">
        <div className="mb-4 flex items-end justify-between">
          <div>
            <p className="mb-1 text-[9px] font-bold tracking-widest text-[var(--accent)]">
              VOCÊ TAMBÉM PODE GOSTAR
            </p>
            <h2 className="font-display text-base font-bold">
              Mais obras desta coleção
            </h2>
          </div>
          <Link
            to="/"
            hash="explorar"
            className="text-[9px] text-[var(--accent)]"
          >
            Ver mercado
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
          {related.map((nft, index) => (
            <NFTCard item={nft} index={index} key={nft.id} />
          ))}
        </div>
      </section>
    </main>
  );
}

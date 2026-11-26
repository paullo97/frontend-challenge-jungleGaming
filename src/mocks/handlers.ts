import { delay, http, HttpResponse, ws } from "msw";
import { toSocketIo } from "@mswjs/socket.io-binding";
import {
  isAuthSession,
  type AuthSession,
  type AuthUser,
  type LoginPayload,
  type RegisterPayload,
} from "../features/auth/auth.types";
import type {
  CollectorProfile,
  CollectorWallet,
  UpdateProfilePayload,
  WalletPayload,
  ChangePasswordPayload,
} from "../features/profile/profile.types";
import {
  cartStorageKey,
  guestCartStorageKey,
  ordersStorageKey,
  readCart,
  type MockOrder,
} from "../features/cart/cart.storage";
import type {
  CartLine,
  CartQuote,
  QuoteItem,
} from "../features/cart/cart.types";
import { nfts } from "../features/catalog/catalog.data";
import type { CatalogParams } from "../features/catalog/catalog.types";

interface StoredUser extends AuthUser {
  passwordHash: string;
  profile: CollectorProfile;
  wallets: CollectorWallet[];
}

interface MockAuthStore {
  users: StoredUser[];
  session: AuthSession | null;
}

const STORAGE_KEY = "kurio.mock-auth.v1";
const SESSION_DURATION_MS = 24 * 60 * 60 * 1000;
const FAVORITES_PREFIX = "kurio.favorites.";
const QUOTES_PREFIX = "kurio.quotes.";
const QUOTE_FEE = "0.016";

function readNFTOverrides(): Record<
  string,
  { version?: number; price?: string; available?: number }
> {
  try {
    const data: unknown = JSON.parse(
      localStorage.getItem("kurio.nft-overrides.v1") ?? "{}",
    );
    return data && typeof data === "object"
      ? (data as Record<
          string,
          { version?: number; price?: string; available?: number }
        >)
      : {};
  } catch {
    return {};
  }
}

function getCurrentNFT(nftId: string) {
  const item = nfts.find((nft) => nft.id === nftId);
  if (!item) return undefined;
  const override = readNFTOverrides()[nftId];
  return {
    ...item,
    ...(override?.price !== undefined ? { price: override.price } : {}),
    ...(override?.available !== undefined
      ? { available: override.available }
      : {}),
    version: override?.version ?? 1,
  };
}

function milliETH(value: string) {
  if (!/^\d+(?:\.\d{1,3})?$/.test(value)) return null;
  const [whole, fraction = ""] = value.split(".");
  return BigInt(whole) * 1000n + BigInt(fraction.padEnd(3, "0"));
}

function formatETH(value: bigint) {
  const whole = value / 1000n;
  const fraction = String(value % 1000n).padStart(3, "0");
  return `${whole}.${fraction}`;
}

function calculateQuote(
  lines: CartLine[],
  couponCode?: string,
): {
  quote?: CartQuote;
  error?: { status: number; code: string; message: string };
} {
  if (!Array.isArray(lines) || lines.length === 0)
    return {
      error: {
        status: 422,
        code: "EMPTY_CART",
        message: "Adicione ao menos um NFT ao carrinho.",
      },
    };
  const seen = new Set<string>();
  const items: QuoteItem[] = [];
  let subtotal = 0n;
  for (const line of lines) {
    if (
      !line ||
      typeof line.nftId !== "string" ||
      !Number.isInteger(line.quantity) ||
      line.quantity < 1
    )
      return {
        error: {
          status: 422,
          code: "INVALID_CART",
          message: "Confira os itens e quantidades do carrinho.",
        },
      };
    if (seen.has(line.nftId))
      return {
        error: {
          status: 422,
          code: "DUPLICATE_ITEM",
          message: "Cada NFT deve aparecer uma única vez na cotação.",
        },
      };
    seen.add(line.nftId);
    const nft = getCurrentNFT(line.nftId);
    if (!nft)
      return {
        error: {
          status: 404,
          code: "NFT_NOT_FOUND",
          message: "Um NFT do carrinho não foi encontrado.",
        },
      };
    if (nft.available < line.quantity)
      return {
        error: {
          status: 409,
          code: "AVAILABILITY_CHANGED",
          message: `${nft.name} não tem mais edições suficientes disponíveis.`,
        },
      };
    const unit = milliETH(nft.price);
    if (unit === null)
      return {
        error: {
          status: 500,
          code: "INVALID_PRICE",
          message: "A cotação contém um preço inválido.",
        },
      };
    const lineTotal = unit * BigInt(line.quantity);
    subtotal += lineTotal;
    items.push({
      nftId: nft.id,
      name: nft.name,
      image: nft.image,
      quantity: line.quantity,
      unitPrice: nft.price,
      subtotal: formatETH(lineTotal),
      available: nft.available,
      version: nft.version,
    });
  }
  const normalizedCoupon = couponCode?.trim().toUpperCase();
  if (normalizedCoupon && normalizedCoupon !== "KURIO10")
    return {
      error: {
        status: 422,
        code: "INVALID_COUPON",
        message: "O cupom não é válido ou expirou.",
      },
    };
  const discount = normalizedCoupon ? subtotal / 10n : 0n;
  const fee = milliETH(QUOTE_FEE) ?? 0n;
  return {
    quote: {
      id: `Q-${crypto.randomUUID()}`,
      items,
      subtotal: formatETH(subtotal),
      discount: formatETH(discount),
      networkFee: formatETH(fee),
      total: formatETH(subtotal - discount + fee),
      couponCode: normalizedCoupon,
      createdAt: new Date().toISOString(),
    },
  };
}

function saveNFTOverride(
  id: string,
  values: { price?: string; available?: number; version: number },
) {
  const overrides = readNFTOverrides();
  const previous = overrides[id];
  if (values.version <= (previous?.version ?? 0)) return false;
  localStorage.setItem(
    "kurio.nft-overrides.v1",
    JSON.stringify({ ...overrides, [id]: values }),
  );
  return true;
}

function quoteFingerprint(quote: CartQuote) {
  return JSON.stringify({
    items: quote.items.map(
      ({ nftId, quantity, unitPrice, available, version }) => ({
        nftId,
        quantity,
        unitPrice,
        available,
        version,
      }),
    ),
    subtotal: quote.subtotal,
    discount: quote.discount,
    networkFee: quote.networkFee,
    total: quote.total,
    couponCode: quote.couponCode,
  });
}

function orderFingerprint(order: MockOrder) {
  return JSON.stringify({
    id: order.id,
    quoteId: order.quoteId,
    couponCode: order.couponCode,
    items: order.items,
    subtotal: order.subtotal,
    discount: order.discount,
    networkFee: order.networkFee,
    total: order.total,
    walletName: order.walletName,
    network: order.network,
    paymentMethod: order.paymentMethod,
  });
}

function readUserOrders(userId: string): MockOrder[] {
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(ordersStorageKey(userId)) ?? "[]",
    );
    return Array.isArray(stored) ? (stored as MockOrder[]) : [];
  } catch {
    return [];
  }
}

function saveUserOrders(userId: string, orders: MockOrder[]) {
  localStorage.setItem(ordersStorageKey(userId), JSON.stringify(orders));
}

function readUserQuotes(userId: string): CartQuote[] {
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(`${QUOTES_PREFIX}${userId}`) ?? "[]",
    );
    return Array.isArray(stored) ? (stored as CartQuote[]) : [];
  } catch {
    return [];
  }
}

function saveUserQuotes(userId: string, quotes: CartQuote[]) {
  localStorage.setItem(
    `${QUOTES_PREFIX}${userId}`,
    JSON.stringify(quotes.slice(0, 50)),
  );
}

function applyOrderEvent(
  userId: string,
  orderId: string,
  status: "confirmed" | "rejected",
) {
  const orders = readUserOrders(userId);
  const order = orders.find((item) => item.id === orderId);
  if (!order || order.status !== "pending") return undefined;
  const updated: MockOrder = {
    ...order,
    status,
    version: order.version + 1,
    transactionId:
      status === "confirmed"
        ? `0x${crypto.randomUUID().replaceAll("-", "")}`
        : undefined,
  };
  saveUserOrders(userId, [
    updated,
    ...orders.filter((item) => item.id !== orderId),
  ]);
  return updated;
}

function createDefaultProfile(
  userId: string,
  name: string,
  email: string,
): CollectorProfile {
  const username =
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, "-")
      .replace(/^-|-$/g, "") || "colecionador";
  return {
    userId,
    displayName: name,
    username,
    email,
    ensName: "",
    walletAlias: "",
    avatarUrl: null,
  };
}

function readStore(): MockAuthStore {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as Partial<MockAuthStore>;
      const users: StoredUser[] = Array.isArray(parsed.users)
        ? parsed.users.map((value) => {
            const raw = value as Partial<StoredUser>;
            const id =
              typeof raw.id === "string" ? raw.id : crypto.randomUUID();
            const name =
              typeof raw.name === "string" ? raw.name : "Colecionador";
            const email = typeof raw.email === "string" ? raw.email : "";
            return {
              id,
              name,
              email,
              createdAt:
                typeof raw.createdAt === "string"
                  ? raw.createdAt
                  : new Date().toISOString(),
              passwordHash:
                typeof raw.passwordHash === "string" ? raw.passwordHash : "",
              profile:
                raw.profile && typeof raw.profile.displayName === "string"
                  ? raw.profile
                  : createDefaultProfile(id, name, email),
              wallets: Array.isArray(raw.wallets) ? raw.wallets : [],
            };
          })
        : [];
      const store: MockAuthStore = {
        users,
        session: isAuthSession(parsed.session) ? parsed.session : null,
      };
      writeStore(store);
      return store;
    }
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
  return { users: [], session: null };
}

function writeStore(store: MockAuthStore) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

function mergeGuestCart(userId: string, guestCart: unknown) {
  const safeGuest = Array.isArray(guestCart)
    ? guestCart.filter((line): line is CartLine =>
        Boolean(
          line &&
          typeof line.nftId === "string" &&
          Number.isInteger(line.quantity) &&
          line.quantity > 0,
        ),
      )
    : [];
  const current = readCart(userId);
  for (const line of safeGuest) {
    const nft = getCurrentNFT(line.nftId);
    if (!nft) continue;
    const existing = current.find((item) => item.nftId === line.nftId);
    const quantity = Math.min(
      nft.available,
      (existing?.quantity ?? 0) + line.quantity,
    );
    if (existing) existing.quantity = quantity;
    else if (quantity > 0) current.push({ nftId: line.nftId, quantity });
  }
  localStorage.setItem(cartStorageKey(userId), JSON.stringify(current));
  localStorage.removeItem(guestCartStorageKey);
}

async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const derived = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: 120_000, hash: "SHA-256" },
    keyMaterial,
    256,
  );
  const toHex = (bytes: Uint8Array) =>
    Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${toHex(salt)}:${toHex(new Uint8Array(derived))}`;
}

async function verifyPassword(password: string, storedHash: string) {
  const [saltHex, expectedHash] = storedHash.split(":");
  if (!saltHex || !expectedHash) return false;
  const salt = new Uint8Array(
    saltHex.match(/.{1,2}/g)?.map((byte) => Number.parseInt(byte, 16)) ?? [],
  );
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const derived = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: 120_000, hash: "SHA-256" },
    keyMaterial,
    256,
  );
  const actualHash = Array.from(new Uint8Array(derived), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  return actualHash === expectedHash;
}

function getCurrentUser(store: MockAuthStore) {
  if (
    !isAuthSession(store.session) ||
    Date.parse(store.session.expiresAt) <= Date.now()
  )
    return null;
  return store.users.find((user) => user.id === store.session?.user.id) ?? null;
}

function unauthorized() {
  return HttpResponse.json(
    {
      error: { code: "UNAUTHORIZED", message: "Entre para acessar esta área." },
    },
    { status: 401 },
  );
}

function validationError(message: string, field?: string) {
  return HttpResponse.json(
    { error: { code: "VALIDATION_ERROR", message, field } },
    { status: 422 },
  );
}

// Socket.IO's WebSocketHandler normalizes `/socket.io/` to the server root before matching.
const realtimeChannel = ws.link(/^wss?:\/\/[^/]+\/?$/);
const realtimeHandler = realtimeChannel.addEventListener(
  "connection",
  (connection) => {
    const realtime = toSocketIo(connection);
    realtime.client.on(
      "client:subscribe",
      (
        _event,
        payload: { userId?: string; scenario?: string; orderId?: string },
      ) => {
        console.debug("[mock-socket] subscribe", payload);
        const user = payload.userId ? getCurrentUser(readStore()) : null;
        if (!user || user.id !== payload.userId) return;
        if (
          payload.scenario === "nft-update" ||
          payload.scenario === "nft-update-duplicates"
        ) {
          setTimeout(() => {
            const current = readNFTOverrides()["kurio-001"];
            const version = Math.max(
              2,
              (current?.version ?? 1) +
                (current?.price === "1.39" && current.available === 0 ? 0 : 1),
            );
            saveNFTOverride("kurio-001", {
              version,
              price: "1.39",
              available: 0,
            });
            realtime.client.emit("nft.updated", {
              id: "kurio-001",
              version,
              price: "1.39",
              available: 0,
            });
            if (payload.scenario === "nft-update-duplicates") {
              realtime.client.emit("nft.updated", {
                id: "kurio-001",
                version,
                price: "1.39",
                available: 0,
              });
              realtime.client.emit("nft.updated", {
                id: "kurio-001",
                version: version - 1,
                price: "0.89",
                available: 1,
              });
            }
          }, 100);
        }
        if (
          payload.orderId &&
          payload.userId &&
          (payload.scenario === "order-confirmed" ||
            payload.scenario === "order-rejected")
        ) {
          const status =
            payload.scenario === "order-confirmed" ? "confirmed" : "rejected";
          const finishPendingOrder = (attempt = 0) => {
            const updated = applyOrderEvent(user.id, payload.orderId!, status);
            console.debug(
              "[mock-socket] finish order",
              payload.orderId,
              attempt,
              updated?.status,
            );
            if (updated) {
              realtime.client.emit("order.updated", {
                id: updated.id,
                userId: user.id,
                version: updated.version,
                status: updated.status,
                transactionId: updated.transactionId,
              });
              return;
            }
            const stillPending = readUserOrders(user.id).some(
              (order) =>
                order.id === payload.orderId && order.status === "pending",
            );
            if (!stillPending && attempt < 10)
              setTimeout(() => finishPendingOrder(attempt + 1), 100);
          };
          setTimeout(() => finishPendingOrder(), 180);
        }
      },
    );
  },
);

export const handlers = [
  realtimeHandler,
  http.get("/api/health", () => HttpResponse.json({ status: "ok" })),

  http.get("/api/nfts", async ({ request }) => {
    const scenario = request.headers.get("x-kurio-test-scenario");
    if (scenario === "catalog-slow") await delay(800);
    if (scenario === "catalog-http-error") {
      return HttpResponse.json(
        {
          error: {
            code: "MOCK_CATALOG_DOWN",
            message: "Catálogo temporariamente indisponível.",
          },
        },
        { status: 503 },
      );
    }
    const url = new URL(request.url);
    const params: CatalogParams = {
      q: url.searchParams.get("q") || undefined,
      category: url.searchParams.get("category") || undefined,
      sort: (url.searchParams.get("sort") as CatalogParams["sort"]) || "recent",
      page: Math.max(1, Number(url.searchParams.get("page")) || 1),
      min: url.searchParams.get("min") || undefined,
      max: url.searchParams.get("max") || undefined,
      available:
        url.searchParams.get("available") === "true" ? true : undefined,
      auction: url.searchParams.get("auction") === "true" ? true : undefined,
    };
    let results = nfts.map((nft) => getCurrentNFT(nft.id)!).filter(Boolean);
    if (params.q) {
      const term = params.q.toLocaleLowerCase("pt-BR");
      results = results.filter((nft) =>
        `${nft.name} ${nft.artist} ${nft.collection}`
          .toLocaleLowerCase("pt-BR")
          .includes(term),
      );
    }
    if (params.category && params.category !== "Todas")
      results = results.filter((nft) => nft.category === params.category);
    if (params.min)
      results = results.filter(
        (nft) => Number(nft.price) >= Number(params.min),
      );
    if (params.max)
      results = results.filter(
        (nft) => Number(nft.price) <= Number(params.max),
      );
    if (params.available) results = results.filter((nft) => nft.available > 0);
    if (params.auction) results = results.filter((nft) => nft.auction);
    if (params.sort === "price-asc")
      results.sort((a, b) => Number(a.price) - Number(b.price));
    else if (params.sort === "price-desc")
      results.sort((a, b) => Number(b.price) - Number(a.price));
    const pageSize = 9;
    const total = results.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.min(params.page ?? 1, totalPages);
    const start = (page - 1) * pageSize;
    return HttpResponse.json({
      items: results.slice(start, start + pageSize),
      page,
      pageSize,
      total,
      totalPages,
    });
  }),

  http.get("/api/nfts/:nftId", ({ params }) => {
    const nft = getCurrentNFT(String(params.nftId));
    return nft
      ? HttpResponse.json(nft)
      : HttpResponse.json(
          { error: { code: "NOT_FOUND", message: "NFT não encontrado." } },
          { status: 404 },
        );
  }),

  http.get("/api/favorites", () => {
    const store = readStore();
    const user = getCurrentUser(store);
    if (!user) return unauthorized();
    try {
      const ids: unknown = JSON.parse(
        localStorage.getItem(`${FAVORITES_PREFIX}${user.id}`) ?? "[]",
      );
      return HttpResponse.json(
        Array.isArray(ids)
          ? [
              ...new Set(
                ids.filter((id): id is string => typeof id === "string"),
              ),
            ]
          : [],
      );
    } catch {
      return HttpResponse.json([]);
    }
  }),

  http.post("/api/favorites", async ({ request }) => {
    const store = readStore();
    const user = getCurrentUser(store);
    if (!user) return unauthorized();
    if (request.headers.get("x-kurio-test-scenario") === "favorites-error") {
      await delay(500);
      return HttpResponse.json(
        {
          error: {
            code: "FAVORITES_UNAVAILABLE",
            message: "Não foi possível salvar o favorito.",
          },
        },
        { status: 503 },
      );
    }
    let payload: { nftId?: string };
    try {
      payload = (await request.json()) as { nftId?: string };
    } catch {
      return validationError("Informe o NFT favorito.");
    }
    if (!payload.nftId || !getCurrentNFT(payload.nftId))
      return HttpResponse.json(
        { error: { code: "NOT_FOUND", message: "NFT não encontrado." } },
        { status: 404 },
      );
    let ids: string[] = [];
    try {
      ids = JSON.parse(
        localStorage.getItem(`${FAVORITES_PREFIX}${user.id}`) ?? "[]",
      ) as string[];
    } catch {
      ids = [];
    }
    const next = [...new Set([...ids, payload.nftId])];
    localStorage.setItem(`${FAVORITES_PREFIX}${user.id}`, JSON.stringify(next));
    return HttpResponse.json(next);
  }),

  http.delete("/api/favorites/:nftId", ({ params }) => {
    const store = readStore();
    const user = getCurrentUser(store);
    if (!user) return unauthorized();
    const key = `${FAVORITES_PREFIX}${user.id}`;
    let ids: string[] = [];
    try {
      ids = JSON.parse(localStorage.getItem(key) ?? "[]") as string[];
    } catch {
      ids = [];
    }
    const next = ids.filter((id) => id !== String(params.nftId));
    localStorage.setItem(key, JSON.stringify(next));
    return HttpResponse.json(next);
  }),

  http.get("/api/cart", () => {
    const store = readStore();
    const user = getCurrentUser(store);
    if (!user) return unauthorized();
    return HttpResponse.json(readCart(user.id));
  }),

  http.post("/api/cart/items", async ({ request }) => {
    const store = readStore();
    const user = getCurrentUser(store);
    if (!user) return unauthorized();
    let line: CartLine;
    try {
      line = (await request.json()) as CartLine;
    } catch {
      return validationError("Confira o NFT e a quantidade.");
    }
    if (
      !line ||
      typeof line.nftId !== "string" ||
      !Number.isInteger(line.quantity) ||
      line.quantity < 1
    )
      return validationError(
        "Informe um NFT e uma quantidade inteira positiva.",
      );
    const nft = getCurrentNFT(line.nftId);
    if (!nft)
      return HttpResponse.json(
        { error: { code: "NOT_FOUND", message: "NFT não encontrado." } },
        { status: 404 },
      );
    const cart = readCart(user.id);
    const existing = cart.find((item) => item.nftId === line.nftId);
    const quantity = (existing?.quantity ?? 0) + line.quantity;
    if (quantity > nft.available)
      return HttpResponse.json(
        {
          error: {
            code: "AVAILABILITY_CHANGED",
            message: "A quantidade solicitada não está mais disponível.",
          },
        },
        { status: 409 },
      );
    const next = existing
      ? cart.map((item) =>
          item.nftId === line.nftId ? { ...item, quantity } : item,
        )
      : [...cart, line];
    localStorage.setItem(cartStorageKey(user.id), JSON.stringify(next));
    return HttpResponse.json(next, { status: 201 });
  }),

  http.patch("/api/cart/items/:nftId", async ({ params, request }) => {
    const store = readStore();
    const user = getCurrentUser(store);
    if (!user) return unauthorized();
    let payload: { quantity?: number };
    try {
      payload = (await request.json()) as { quantity?: number };
    } catch {
      return validationError("Informe uma quantidade.");
    }
    if (!Number.isInteger(payload.quantity) || (payload.quantity ?? 0) < 1)
      return validationError(
        "A quantidade deve ser um inteiro positivo.",
        "quantity",
      );
    const nftId = String(params.nftId);
    const cart = readCart(user.id);
    if (!cart.some((item) => item.nftId === nftId))
      return HttpResponse.json(
        {
          error: { code: "NOT_FOUND", message: "O item não está no carrinho." },
        },
        { status: 404 },
      );
    const nft = getCurrentNFT(nftId);
    if (!nft)
      return HttpResponse.json(
        { error: { code: "NOT_FOUND", message: "NFT não encontrado." } },
        { status: 404 },
      );
    if ((payload.quantity ?? 0) > nft.available)
      return HttpResponse.json(
        {
          error: {
            code: "AVAILABILITY_CHANGED",
            message: "A quantidade solicitada não está mais disponível.",
          },
        },
        { status: 409 },
      );
    const next = cart.map((item) =>
      item.nftId === nftId ? { ...item, quantity: payload.quantity! } : item,
    );
    localStorage.setItem(cartStorageKey(user.id), JSON.stringify(next));
    return HttpResponse.json(next);
  }),

  http.delete("/api/cart/items/:nftId", ({ params }) => {
    const store = readStore();
    const user = getCurrentUser(store);
    if (!user) return unauthorized();
    const next = readCart(user.id).filter(
      (item) => item.nftId !== String(params.nftId),
    );
    localStorage.setItem(cartStorageKey(user.id), JSON.stringify(next));
    return HttpResponse.json(next);
  }),

  http.post("/api/quote", async ({ request }) => {
    const store = readStore();
    const user = getCurrentUser(store);
    if (!user) return unauthorized();
    let payload: { items?: CartLine[]; couponCode?: string };
    try {
      payload = (await request.json()) as {
        items?: CartLine[];
        couponCode?: string;
      };
    } catch {
      return validationError("Não foi possível interpretar a cotação.");
    }
    const result = calculateQuote(payload.items ?? [], payload.couponCode);
    if (result.error)
      return HttpResponse.json(
        { error: { code: result.error.code, message: result.error.message } },
        { status: result.error.status },
      );
    const quotes = readUserQuotes(user.id);
    saveUserQuotes(user.id, [
      result.quote!,
      ...quotes.filter((quote) => quote.id !== result.quote!.id),
    ]);
    return HttpResponse.json(result.quote);
  }),

  http.get("/api/auth/session", () => {
    const store = readStore();
    if (
      !isAuthSession(store.session) ||
      Date.parse(store.session.expiresAt) <= Date.now()
    ) {
      if (store.session) writeStore({ ...store, session: null });
      return HttpResponse.json(null);
    }
    return HttpResponse.json(store.session);
  }),

  http.post("/api/auth/register", async ({ request }) => {
    let payload: RegisterPayload;
    try {
      const body: unknown = await request.json();
      if (!body || typeof body !== "object")
        return validationError("Confira os dados enviados.");
      payload = body as RegisterPayload;
    } catch {
      return validationError("Confira os dados enviados.");
    }

    const name = typeof payload.name === "string" ? payload.name.trim() : "";
    const email =
      typeof payload.email === "string"
        ? payload.email.trim().toLowerCase()
        : "";
    const password =
      typeof payload.password === "string" ? payload.password : "";
    if (name.length < 3)
      return validationError(
        "O nome deve ter pelo menos 3 caracteres.",
        "name",
      );
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return validationError("Digite um e-mail válido.", "email");
    if (password.length < 8)
      return validationError(
        "A senha deve ter pelo menos 8 caracteres.",
        "password",
      );

    const store = readStore();
    if (store.users.some((user) => user.email === email)) {
      return HttpResponse.json(
        {
          error: {
            code: "EMAIL_TAKEN",
            message: "Já existe uma conta com este e-mail.",
          },
        },
        { status: 409 },
      );
    }

    const userId = crypto.randomUUID();
    const user: StoredUser = {
      id: userId,
      name,
      email,
      createdAt: new Date().toISOString(),
      passwordHash: await hashPassword(password),
      profile: createDefaultProfile(userId, name, email),
      wallets: [],
    };
    const session: AuthSession = {
      user: {
        id: user.id,
        name: user.profile.displayName,
        email: user.email,
        createdAt: user.createdAt,
      },
      expiresAt: new Date(Date.now() + SESSION_DURATION_MS).toISOString(),
    };
    writeStore({ users: [...store.users, user], session });
    mergeGuestCart(user.id, payload.guestCart);
    return HttpResponse.json(session, { status: 201 });
  }),

  http.post("/api/auth/login", async ({ request }) => {
    let payload: LoginPayload;
    try {
      const body: unknown = await request.json();
      if (!body || typeof body !== "object")
        return validationError("Confira os dados enviados.");
      payload = body as LoginPayload;
    } catch {
      return validationError("Confira os dados enviados.");
    }

    const email =
      typeof payload.email === "string"
        ? payload.email.trim().toLowerCase()
        : "";
    const password =
      typeof payload.password === "string" ? payload.password : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return validationError("Digite um e-mail válido.", "email");
    if (password.length < 8)
      return validationError(
        "A senha deve ter pelo menos 8 caracteres.",
        "password",
      );

    const store = readStore();
    const user = store.users.find((user) => user.email === email);
    if (!user) {
      return HttpResponse.json(
        {
          error: {
            code: "INVALID_CREDENTIALS",
            message: "E-mail ou senha inválidos.",
          },
        },
        { status: 401 },
      );
    }

    if (!(await verifyPassword(password, user.passwordHash))) {
      return HttpResponse.json(
        {
          error: {
            code: "INVALID_CREDENTIALS",
            message: "E-mail ou senha inválidos.",
          },
        },
        { status: 401 },
      );
    }

    const session: AuthSession = {
      user: {
        id: user.id,
        name: user.profile.displayName,
        email: user.profile.email,
        createdAt: user.createdAt,
      },
      expiresAt: new Date(Date.now() + SESSION_DURATION_MS).toISOString(),
    };
    writeStore({ ...store, session });
    mergeGuestCart(user.id, payload.guestCart);
    return HttpResponse.json(session);
  }),

  http.get("/api/profile", () => {
    const store = readStore();
    const user = getCurrentUser(store);
    if (!user) return unauthorized();
    return HttpResponse.json(user.profile);
  }),

  http.put("/api/profile", async ({ request }) => {
    const store = readStore();
    const user = getCurrentUser(store);
    if (!user) return unauthorized();

    let payload: UpdateProfilePayload;
    try {
      payload = (await request.json()) as UpdateProfilePayload;
    } catch {
      return validationError("Confira os dados do perfil.");
    }

    const displayName =
      typeof payload.displayName === "string" ? payload.displayName.trim() : "";
    const username =
      typeof payload.username === "string" ? payload.username.trim() : "";
    const email =
      typeof payload.email === "string"
        ? payload.email.trim().toLowerCase()
        : "";
    const ensName =
      typeof payload.ensName === "string" ? payload.ensName.trim() : "";
    const walletAlias =
      typeof payload.walletAlias === "string" ? payload.walletAlias.trim() : "";
    const avatarUrl =
      payload.avatarUrl === null || typeof payload.avatarUrl === "string"
        ? payload.avatarUrl
        : null;

    if (displayName.length < 2)
      return validationError(
        "O nome de exibição deve ter pelo menos 2 caracteres.",
        "displayName",
      );
    if (!/^[a-zA-Z0-9_.-]{3,24}$/.test(username))
      return validationError(
        "Use de 3 a 24 letras, números, ponto, hífen ou sublinhado.",
        "username",
      );
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return validationError("Digite um e-mail válido.", "email");
    if (!ensName) return validationError("Informe seu nome ENS.", "ensName");
    if (!walletAlias)
      return validationError(
        "Informe um apelido para sua carteira.",
        "walletAlias",
      );
    if (
      store.users.some((other) => other.id !== user.id && other.email === email)
    ) {
      return HttpResponse.json(
        {
          error: {
            code: "EMAIL_TAKEN",
            message: "Este e-mail já está em uso.",
            field: "email",
          },
        },
        { status: 409 },
      );
    }
    if (avatarUrl && avatarUrl.length > 1_500_000)
      return validationError(
        "A imagem do avatar excede o limite de tamanho.",
        "avatarUrl",
      );

    const profile: CollectorProfile = {
      userId: user.id,
      displayName,
      username,
      email,
      ensName,
      walletAlias,
      avatarUrl,
    };
    const updatedUser = { ...user, name: displayName, email, profile };
    const session =
      store.session?.user.id === user.id
        ? {
            ...store.session,
            user: { ...store.session.user, name: displayName, email },
          }
        : store.session;
    writeStore({
      ...store,
      users: store.users.map((item) =>
        item.id === user.id ? updatedUser : item,
      ),
      session,
    });
    return HttpResponse.json(profile);
  }),

  http.put("/api/profile/password", async ({ request }) => {
    const store = readStore();
    const user = getCurrentUser(store);
    if (!user) return unauthorized();

    let payload: ChangePasswordPayload;
    try {
      payload = (await request.json()) as ChangePasswordPayload;
    } catch {
      return validationError("Confira os dados enviados.");
    }
    if (
      typeof payload.currentPassword !== "string" ||
      typeof payload.newPassword !== "string"
    ) {
      return validationError("Confira os dados enviados.");
    }
    if (!(await verifyPassword(payload.currentPassword, user.passwordHash))) {
      return HttpResponse.json(
        {
          error: {
            code: "INVALID_PASSWORD",
            message: "A senha atual está incorreta.",
            field: "currentPassword",
          },
        },
        { status: 422 },
      );
    }
    if (payload.newPassword.length < 8)
      return validationError(
        "A nova senha deve ter pelo menos 8 caracteres.",
        "newPassword",
      );

    const updatedUser = {
      ...user,
      passwordHash: await hashPassword(payload.newPassword),
    };
    writeStore({
      ...store,
      users: store.users.map((item) =>
        item.id === user.id ? updatedUser : item,
      ),
    });
    return HttpResponse.json({ changed: true });
  }),

  http.get("/api/orders/:orderId", ({ params }) => {
    const user = getCurrentUser(readStore());
    if (!user) return unauthorized();
    const order = readUserOrders(user.id).find(
      (item) => item.id === String(params.orderId),
    );
    return order
      ? HttpResponse.json(order)
      : HttpResponse.json(
          { error: { code: "NOT_FOUND", message: "Pedido não encontrado." } },
          { status: 404 },
        );
  }),

  http.get("/api/orders", ({ request }) => {
    const user = getCurrentUser(readStore());
    if (!user) return unauthorized();
    const url = new URL(request.url);
    const status = url.searchParams.get("status");
    const orders = readUserOrders(user.id).filter(
      (order) => !status || order.status === status,
    );
    return HttpResponse.json(orders);
  }),

  http.post("/api/orders", async ({ request }) => {
    const store = readStore();
    const user = getCurrentUser(store);
    if (!user) return unauthorized();
    const scenario = request.headers.get("x-kurio-test-scenario");
    let order: MockOrder;
    try {
      order = (await request.json()) as MockOrder;
    } catch {
      return validationError("Não foi possível interpretar o pedido.");
    }
    if (!order.id || !Array.isArray(order.items) || order.items.length === 0) {
      return validationError("O pedido precisa ter ao menos um NFT.", "items");
    }
    const idempotencyKey = request.headers.get("Idempotency-Key");
    if (!idempotencyKey || idempotencyKey.length > 200)
      return validationError(
        "Informe uma chave de idempotência válida.",
        "Idempotency-Key",
      );
    const orders = readUserOrders(user.id);
    const existing = orders.find(
      (item) => item.idempotencyKey === idempotencyKey,
    );
    if (existing) {
      if (orderFingerprint(existing) !== orderFingerprint(order))
        return HttpResponse.json(
          {
            error: {
              code: "IDEMPOTENCY_CONFLICT",
              message: "Esta chave já foi usada com outro conteúdo.",
            },
          },
          { status: 409 },
        );
      if (existing.status === "confirmed" || existing.status === "rejected")
        return HttpResponse.json(existing);
      if (scenario === "payment-timeout")
        return HttpResponse.json(
          {
            error: {
              code: "PAYMENT_TIMEOUT",
              message:
                "A confirmação demorou. O pedido continua pendente; consulte a mesma tentativa sem duplicar a compra.",
              order: existing,
            },
          },
          { status: 504 },
        );
    }
    const quotes = readUserQuotes(user.id);
    const quote = quotes.find((item) => item.id === order.quoteId);
    if (!quote)
      return HttpResponse.json(
        {
          error: {
            code: "QUOTE_EXPIRED",
            message: "A cotação expirou. Gere uma nova cotação antes de pagar.",
          },
        },
        { status: 409 },
      );
    const freshResult = calculateQuote(
      quote.items.map(({ nftId, quantity }) => ({ nftId, quantity })),
      order.couponCode,
    );
    if (freshResult.error)
      return HttpResponse.json(
        {
          error: {
            code: freshResult.error.code,
            message: freshResult.error.message,
          },
        },
        { status: freshResult.error.status },
      );
    if (quoteFingerprint(quote) !== quoteFingerprint(freshResult.quote!))
      return HttpResponse.json(
        {
          error: {
            code: "QUOTE_CHANGED",
            message:
              "O preço, a disponibilidade ou as taxas mudaram. Revise a nova cotação.",
            quote: freshResult.quote,
          },
        },
        { status: 409 },
      );
    if (
      quoteFingerprint(quote) !==
      quoteFingerprint({
        ...order,
        id: quote.id,
        createdAt: quote.createdAt,
      } as CartQuote)
    )
      return HttpResponse.json(
        {
          error: {
            code: "QUOTE_MISMATCH",
            message:
              "Os valores do pedido não correspondem à cotação aprovada.",
          },
        },
        { status: 409 },
      );
    const nextOrder: MockOrder = {
      ...order,
      userId: user.id,
      idempotencyKey,
      status: "pending",
      version: existing?.version ?? 1,
    };
    const save = (value: MockOrder) =>
      saveUserOrders(user.id, [
        value,
        ...orders.filter((item) => item.id !== value.id),
      ]);
    if (scenario === "payment-error") {
      const rejected = {
        ...nextOrder,
        status: "rejected" as const,
        version: nextOrder.version + (existing ? 1 : 0),
      };
      save(rejected);
      return HttpResponse.json(
        {
          error: {
            code: "PAYMENT_DECLINED",
            message:
              "Pagamento recusado pela carteira simulada. Tente novamente.",
            order: rejected,
          },
        },
        { status: 402 },
      );
    }
    if (scenario === "payment-timeout") {
      save(nextOrder);
      return HttpResponse.json(
        {
          error: {
            code: "PAYMENT_TIMEOUT",
            message:
              "A confirmação demorou. O pedido continua pendente; consulte a mesma tentativa sem duplicar a compra.",
            order: nextOrder,
          },
        },
        { status: 504 },
      );
    }
    if (scenario === "order-confirmed" || scenario === "order-rejected") {
      save(nextOrder);
      return HttpResponse.json(nextOrder, { status: 202 });
    }
    const confirmed: MockOrder = {
      ...nextOrder,
      status: "confirmed",
      version: nextOrder.version + (existing ? 1 : 0),
      transactionId: `0x${crypto.randomUUID().replaceAll("-", "")}`,
    };
    save(confirmed);
    return HttpResponse.json(confirmed, { status: existing ? 200 : 201 });
  }),

  http.get("/api/wallets", () => {
    const store = readStore();
    const user = getCurrentUser(store);
    if (!user) return unauthorized();
    return HttpResponse.json(user.wallets);
  }),

  http.post("/api/wallets", async ({ request }) => {
    const store = readStore();
    const user = getCurrentUser(store);
    if (!user) return unauthorized();

    let payload: WalletPayload;
    try {
      payload = (await request.json()) as WalletPayload;
    } catch {
      return validationError("Confira os dados da carteira.");
    }
    const name = typeof payload.name === "string" ? payload.name.trim() : "";
    const walletAlias =
      typeof payload.walletAlias === "string" ? payload.walletAlias.trim() : "";
    const address =
      typeof payload.address === "string" ? payload.address.trim() : "";
    const ensName =
      typeof payload.ensName === "string" ? payload.ensName.trim() : "";
    const referralCode =
      typeof payload.referralCode === "string"
        ? payload.referralCode.trim()
        : "";
    if (!name)
      return validationError("Informe um nome para a carteira.", "name");
    if (!walletAlias)
      return validationError(
        "Informe um apelido para a carteira.",
        "walletAlias",
      );
    if (!address)
      return validationError("Informe o endereço da carteira.", "address");
    if (!ensName)
      return validationError("Informe o nome do perfil.", "ensName");
    if (!referralCode)
      return validationError("Informe o código de indicação.", "referralCode");

    const shouldBePrimary = payload.isPrimary || user.wallets.length === 0;
    const wallet: CollectorWallet = {
      ...payload,
      id: crypto.randomUUID(),
      name,
      walletAlias,
      address,
      ensName,
      referralCode,
      email:
        typeof payload.email === "string"
          ? payload.email.trim().toLowerCase()
          : user.email,
      isPrimary: shouldBePrimary,
      kind: shouldBePrimary ? "principal" : "secundaria",
    };
    const wallets = [
      ...user.wallets.map((item) =>
        shouldBePrimary
          ? { ...item, isPrimary: false, kind: "secundaria" as const }
          : item,
      ),
      wallet,
    ];
    writeStore({
      ...store,
      users: store.users.map((item) =>
        item.id === user.id ? { ...item, wallets } : item,
      ),
    });
    return HttpResponse.json(wallet, { status: 201 });
  }),

  http.patch("/api/wallets/:walletId", async ({ params, request }) => {
    const store = readStore();
    const user = getCurrentUser(store);
    if (!user) return unauthorized();
    const walletId = String(params.walletId);
    if (!user.wallets.some((item) => item.id === walletId)) {
      return HttpResponse.json(
        { error: { code: "NOT_FOUND", message: "Carteira não encontrada." } },
        { status: 404 },
      );
    }
    let payload: Partial<WalletPayload>;
    try {
      payload = (await request.json()) as Partial<WalletPayload>;
    } catch {
      return validationError("Confira os dados da carteira.");
    }
    const existingWallet = user.wallets.find((item) => item.id === walletId)!;
    const mergedWallet = { ...existingWallet, ...payload };
    if (!mergedWallet.name.trim())
      return validationError("Informe um nome para a carteira.", "name");
    if (!mergedWallet.walletAlias.trim())
      return validationError(
        "Informe um apelido para a carteira.",
        "walletAlias",
      );
    if (!mergedWallet.address.trim())
      return validationError("Informe o endereço da carteira.", "address");
    if (!mergedWallet.ensName.trim())
      return validationError("Informe o nome do perfil.", "ensName");
    if (!mergedWallet.referralCode.trim())
      return validationError("Informe o código de indicação.", "referralCode");
    const wallets = user.wallets.map((item) => ({
      ...item,
      ...(payload.isPrimary
        ? { isPrimary: false, kind: "secundaria" as const }
        : {}),
      ...(item.id === walletId ? payload : {}),
      ...(item.id === walletId && payload.isPrimary
        ? { isPrimary: true, kind: "principal" as const }
        : {}),
    }));
    const updatedWallet = wallets.find((item) => item.id === walletId)!;
    writeStore({
      ...store,
      users: store.users.map((item) =>
        item.id === user.id ? { ...item, wallets } : item,
      ),
    });
    return HttpResponse.json(updatedWallet);
  }),

  http.delete("/api/wallets/:walletId", ({ params }) => {
    const store = readStore();
    const user = getCurrentUser(store);
    if (!user) return unauthorized();
    const walletId = String(params.walletId);
    const wallet = user.wallets.find((item) => item.id === walletId);
    if (!wallet)
      return HttpResponse.json(
        { error: { code: "NOT_FOUND", message: "Carteira não encontrada." } },
        { status: 404 },
      );
    if (wallet.isPrimary)
      return HttpResponse.json(
        {
          error: {
            code: "PRIMARY_WALLET",
            message: "Defina outra carteira como principal antes de removê-la.",
          },
        },
        { status: 409 },
      );
    const wallets = user.wallets.filter((item) => item.id !== walletId);
    writeStore({
      ...store,
      users: store.users.map((item) =>
        item.id === user.id ? { ...item, wallets } : item,
      ),
    });
    return HttpResponse.json({ removed: true });
  }),

  http.post("/api/auth/logout", () => {
    const store = readStore();
    if (store.session) writeStore({ ...store, session: null });
    return HttpResponse.json(null);
  }),
];

import { delay, http, HttpResponse, ws } from "msw";
import { toSocketIo } from '@mswjs/socket.io-binding';
import {
  isAuthSession,
  type AuthSession,
  type AuthUser,
  type LoginPayload,
  type RegisterPayload,
} from "../features/auth/auth.types";
import type { CollectorProfile, CollectorWallet, UpdateProfilePayload, WalletPayload, ChangePasswordPayload } from "../features/profile/profile.types";
import { ordersStorageKey, type MockOrder } from '../features/cart/cart.storage'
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

function createDefaultProfile(userId: string, name: string, email: string): CollectorProfile {
  const username = name.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-|-$/g, '') || 'colecionador';
  return { userId, displayName: name, username, email, ensName: '', walletAlias: '', avatarUrl: null };
}

function readStore(): MockAuthStore {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as Partial<MockAuthStore>;
      const users: StoredUser[] = Array.isArray(parsed.users) ? parsed.users.map((value) => {
        const raw = value as Partial<StoredUser>;
        const id = typeof raw.id === 'string' ? raw.id : crypto.randomUUID();
        const name = typeof raw.name === 'string' ? raw.name : 'Colecionador';
        const email = typeof raw.email === 'string' ? raw.email : '';
        return {
          id,
          name,
          email,
          createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
          passwordHash: typeof raw.passwordHash === 'string' ? raw.passwordHash : '',
          profile: raw.profile && typeof raw.profile.displayName === 'string'
            ? raw.profile
            : createDefaultProfile(id, name, email),
          wallets: Array.isArray(raw.wallets) ? raw.wallets : [],
        };
      }) : [];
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
  const [saltHex, expectedHash] = storedHash.split(':');
  if (!saltHex || !expectedHash) return false;
  const salt = new Uint8Array(saltHex.match(/.{1,2}/g)?.map((byte) => Number.parseInt(byte, 16)) ?? []);
  const keyMaterial = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const derived = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 120_000, hash: 'SHA-256' }, keyMaterial, 256);
  const actualHash = Array.from(new Uint8Array(derived), (byte) => byte.toString(16).padStart(2, '0')).join('');
  return actualHash === expectedHash;
}

function getCurrentUser(store: MockAuthStore) {
  if (!isAuthSession(store.session) || Date.parse(store.session.expiresAt) <= Date.now()) return null;
  return store.users.find((user) => user.id === store.session?.user.id) ?? null;
}

function unauthorized() {
  return HttpResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Entre para acessar esta área.' } }, { status: 401 });
}

function validationError(message: string, field?: string) {
  return HttpResponse.json(
    { error: { code: "VALIDATION_ERROR", message, field } },
    { status: 422 },
  );
}

// Socket.IO's WebSocketHandler normalizes `/socket.io/` to the server root before matching.
const realtimeChannel = ws.link(/^wss?:\/\/[^/]+\/?$/);
const realtimeHandler = realtimeChannel.addEventListener('connection', (connection) => {
  const realtime = toSocketIo(connection);
  realtime.client.on('client:subscribe', (_event, payload: { userId?: string; scenario?: string; orderId?: string }) => {
    if (payload.scenario === 'nft-update' || payload.scenario === 'nft-update-duplicates') {
      setTimeout(() => {
        realtime.client.emit('nft.updated', { id: 'kurio-001', version: 2, price: '1.39', available: 0 });
        if (payload.scenario === 'nft-update-duplicates') {
          realtime.client.emit('nft.updated', { id: 'kurio-001', version: 2, price: '1.39', available: 0 });
          realtime.client.emit('nft.updated', { id: 'kurio-001', version: 1, price: '0.89', available: 1 });
        }
      }, 100);
    }
    if (payload.orderId && payload.userId && (payload.scenario === 'order-confirmed' || payload.scenario === 'order-rejected')) {
      const status = payload.scenario === 'order-confirmed' ? 'confirmed' : 'rejected';
      setTimeout(() => realtime.client.emit('order.updated', {
        id: payload.orderId,
        userId: payload.userId,
        version: 2,
        status,
        transactionId: status === 'confirmed' ? `0x${crypto.randomUUID().replaceAll('-', '')}` : undefined,
      }), 120);
    }
  });
});

export const handlers = [
  realtimeHandler,
  http.get("/api/health", () => HttpResponse.json({ status: "ok" })),

  http.get("/api/nfts", async ({ request }) => {
    const scenario = request.headers.get('x-kurio-test-scenario');
    if (scenario === 'catalog-slow') await delay(800);
    if (scenario === 'catalog-http-error') {
      return HttpResponse.json({ error: { code: 'MOCK_CATALOG_DOWN', message: 'Catálogo temporariamente indisponível.' } }, { status: 503 });
    }
    const url = new URL(request.url);
    const params: CatalogParams = {
      q: url.searchParams.get('q') || undefined,
      category: url.searchParams.get('category') || undefined,
      sort: (url.searchParams.get('sort') as CatalogParams['sort']) || 'recent',
      page: Math.max(1, Number(url.searchParams.get('page')) || 1),
      min: url.searchParams.get('min') || undefined,
      max: url.searchParams.get('max') || undefined,
      available: url.searchParams.get('available') === 'true' ? true : undefined,
      auction: url.searchParams.get('auction') === 'true' ? true : undefined,
    };
    let results = [...nfts];
    if (params.q) {
      const term = params.q.toLocaleLowerCase('pt-BR');
      results = results.filter((nft) => `${nft.name} ${nft.artist} ${nft.collection}`.toLocaleLowerCase('pt-BR').includes(term));
    }
    if (params.category && params.category !== 'Todas') results = results.filter((nft) => nft.category === params.category);
    if (params.min) results = results.filter((nft) => Number(nft.price) >= Number(params.min));
    if (params.max) results = results.filter((nft) => Number(nft.price) <= Number(params.max));
    if (params.available) results = results.filter((nft) => nft.available > 0);
    if (params.auction) results = results.filter((nft) => nft.auction);
    if (params.sort === 'price-asc') results.sort((a, b) => Number(a.price) - Number(b.price));
    else if (params.sort === 'price-desc') results.sort((a, b) => Number(b.price) - Number(a.price));
    const pageSize = 9;
    const total = results.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.min(params.page ?? 1, totalPages);
    const start = (page - 1) * pageSize;
    return HttpResponse.json({ items: results.slice(start, start + pageSize), page, pageSize, total, totalPages });
  }),

  http.get("/api/nfts/:nftId", ({ params }) => {
    const nft = nfts.find((item) => item.id === params.nftId);
    return nft
      ? HttpResponse.json(nft)
      : HttpResponse.json({ error: { code: 'NOT_FOUND', message: 'NFT não encontrado.' } }, { status: 404 });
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
      payload = await request.json() as UpdateProfilePayload;
    } catch {
      return validationError("Confira os dados do perfil.");
    }

    const displayName = typeof payload.displayName === "string" ? payload.displayName.trim() : "";
    const username = typeof payload.username === "string" ? payload.username.trim() : "";
    const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
    const ensName = typeof payload.ensName === "string" ? payload.ensName.trim() : "";
    const walletAlias = typeof payload.walletAlias === "string" ? payload.walletAlias.trim() : "";
    const avatarUrl = payload.avatarUrl === null || typeof payload.avatarUrl === "string" ? payload.avatarUrl : null;

    if (displayName.length < 2) return validationError("O nome de exibição deve ter pelo menos 2 caracteres.", "displayName");
    if (!/^[a-zA-Z0-9_.-]{3,24}$/.test(username)) return validationError("Use de 3 a 24 letras, números, ponto, hífen ou sublinhado.", "username");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return validationError("Digite um e-mail válido.", "email");
    if (!ensName) return validationError("Informe seu nome ENS.", "ensName");
    if (!walletAlias) return validationError("Informe um apelido para sua carteira.", "walletAlias");
    if (store.users.some((other) => other.id !== user.id && other.email === email)) {
      return HttpResponse.json({ error: { code: "EMAIL_TAKEN", message: "Este e-mail já está em uso.", field: "email" } }, { status: 409 });
    }
    if (avatarUrl && avatarUrl.length > 1_500_000) return validationError("A imagem do avatar excede o limite de tamanho.", "avatarUrl");

    const profile: CollectorProfile = { userId: user.id, displayName, username, email, ensName, walletAlias, avatarUrl };
    const updatedUser = { ...user, name: displayName, email, profile };
    const session = store.session?.user.id === user.id
      ? { ...store.session, user: { ...store.session.user, name: displayName, email } }
      : store.session;
    writeStore({ ...store, users: store.users.map((item) => item.id === user.id ? updatedUser : item), session });
    return HttpResponse.json(profile);
  }),

  http.put("/api/profile/password", async ({ request }) => {
    const store = readStore();
    const user = getCurrentUser(store);
    if (!user) return unauthorized();

    let payload: ChangePasswordPayload;
    try {
      payload = await request.json() as ChangePasswordPayload;
    } catch {
      return validationError("Confira os dados enviados.");
    }
    if (typeof payload.currentPassword !== "string" || typeof payload.newPassword !== "string") {
      return validationError("Confira os dados enviados.");
    }
    if (!(await verifyPassword(payload.currentPassword, user.passwordHash))) {
      return HttpResponse.json({ error: { code: "INVALID_PASSWORD", message: "A senha atual está incorreta.", field: "currentPassword" } }, { status: 422 });
    }
    if (payload.newPassword.length < 8) return validationError("A nova senha deve ter pelo menos 8 caracteres.", "newPassword");

    const updatedUser = { ...user, passwordHash: await hashPassword(payload.newPassword) };
    writeStore({ ...store, users: store.users.map((item) => item.id === user.id ? updatedUser : item) });
    return HttpResponse.json({ changed: true });
  }),

  http.post('/api/orders', async ({ request }) => {
    const store = readStore()
    const user = getCurrentUser(store)
    if (!user) return unauthorized()
    const scenario = request.headers.get('x-kurio-test-scenario')
    let order: MockOrder
    try {
      order = await request.json() as MockOrder
    } catch {
      return validationError('Não foi possível interpretar o pedido.')
    }
    if (!order.id || !Array.isArray(order.items) || order.items.length === 0) {
      return validationError('O pedido precisa ter ao menos um NFT.', 'items')
    }
    const storageKey = ordersStorageKey(user.id)
    const orders = JSON.parse(localStorage.getItem(storageKey) ?? '[]') as MockOrder[]
    const existing = orders.find((item) => item.id === order.id)
    if (existing?.status === 'confirmed') return HttpResponse.json(existing)
    if (scenario === 'payment-error') {
      return HttpResponse.json({ error: { code: 'PAYMENT_DECLINED', message: 'Pagamento recusado pela carteira simulada. Tente novamente.' } }, { status: 402 })
    }
    if (scenario === 'payment-timeout' && !existing) {
      const pending = { ...order, status: 'pending' as const, version: 1 }
      localStorage.setItem(storageKey, JSON.stringify([pending, ...orders]))
      return HttpResponse.json({ error: { code: 'PAYMENT_TIMEOUT', message: 'A confirmação demorou. Você pode tentar novamente sem duplicar o pedido.' } }, { status: 504 })
    }
    const confirmed = existing
      ? { ...existing, status: 'confirmed' as const, version: (existing.version ?? 1) + 1 }
      : { ...order, status: 'confirmed' as const, version: 1 }
    localStorage.setItem(storageKey, JSON.stringify([confirmed, ...orders.filter((item) => item.id !== order.id)]))
    return HttpResponse.json(confirmed, { status: existing ? 200 : 201 })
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
      payload = await request.json() as WalletPayload;
    } catch {
      return validationError("Confira os dados da carteira.");
    }
    const name = typeof payload.name === "string" ? payload.name.trim() : "";
    const walletAlias = typeof payload.walletAlias === "string" ? payload.walletAlias.trim() : "";
    const address = typeof payload.address === "string" ? payload.address.trim() : "";
    const ensName = typeof payload.ensName === "string" ? payload.ensName.trim() : "";
    const referralCode = typeof payload.referralCode === "string" ? payload.referralCode.trim() : "";
    if (!name) return validationError("Informe um nome para a carteira.", "name");
    if (!walletAlias) return validationError("Informe um apelido para a carteira.", "walletAlias");
    if (!address) return validationError("Informe o endereço da carteira.", "address");
    if (!ensName) return validationError("Informe o nome do perfil.", "ensName");
    if (!referralCode) return validationError("Informe o código de indicação.", "referralCode");

    const shouldBePrimary = payload.isPrimary || user.wallets.length === 0;
    const wallet: CollectorWallet = {
      ...payload,
      id: crypto.randomUUID(),
      name,
      walletAlias,
      address,
      ensName,
      referralCode,
      email: typeof payload.email === "string" ? payload.email.trim().toLowerCase() : user.email,
      isPrimary: shouldBePrimary,
      kind: shouldBePrimary ? "principal" : "secundaria",
    };
    const wallets = [...user.wallets.map((item) => shouldBePrimary ? { ...item, isPrimary: false, kind: "secundaria" as const } : item), wallet];
    writeStore({ ...store, users: store.users.map((item) => item.id === user.id ? { ...item, wallets } : item) });
    return HttpResponse.json(wallet, { status: 201 });
  }),

  http.patch("/api/wallets/:walletId", async ({ params, request }) => {
    const store = readStore();
    const user = getCurrentUser(store);
    if (!user) return unauthorized();
    const walletId = String(params.walletId);
    if (!user.wallets.some((item) => item.id === walletId)) {
      return HttpResponse.json({ error: { code: "NOT_FOUND", message: "Carteira não encontrada." } }, { status: 404 });
    }
    let payload: Partial<WalletPayload>;
    try {
      payload = await request.json() as Partial<WalletPayload>;
    } catch {
      return validationError("Confira os dados da carteira.");
    }
    const existingWallet = user.wallets.find((item) => item.id === walletId)!;
    const mergedWallet = { ...existingWallet, ...payload };
    if (!mergedWallet.name.trim()) return validationError("Informe um nome para a carteira.", "name");
    if (!mergedWallet.walletAlias.trim()) return validationError("Informe um apelido para a carteira.", "walletAlias");
    if (!mergedWallet.address.trim()) return validationError("Informe o endereço da carteira.", "address");
    if (!mergedWallet.ensName.trim()) return validationError("Informe o nome do perfil.", "ensName");
    if (!mergedWallet.referralCode.trim()) return validationError("Informe o código de indicação.", "referralCode");
    const wallets = user.wallets.map((item) => ({
      ...item,
      ...(payload.isPrimary ? { isPrimary: false, kind: "secundaria" as const } : {}),
      ...(item.id === walletId ? payload : {}),
      ...(item.id === walletId && payload.isPrimary ? { isPrimary: true, kind: "principal" as const } : {}),
    }));
    const updatedWallet = wallets.find((item) => item.id === walletId)!;
    writeStore({ ...store, users: store.users.map((item) => item.id === user.id ? { ...item, wallets } : item) });
    return HttpResponse.json(updatedWallet);
  }),

  http.delete("/api/wallets/:walletId", ({ params }) => {
    const store = readStore();
    const user = getCurrentUser(store);
    if (!user) return unauthorized();
    const walletId = String(params.walletId);
    const wallet = user.wallets.find((item) => item.id === walletId);
    if (!wallet) return HttpResponse.json({ error: { code: "NOT_FOUND", message: "Carteira não encontrada." } }, { status: 404 });
    if (wallet.isPrimary) return HttpResponse.json({ error: { code: "PRIMARY_WALLET", message: "Defina outra carteira como principal antes de removê-la." } }, { status: 409 });
    const wallets = user.wallets.filter((item) => item.id !== walletId);
    writeStore({ ...store, users: store.users.map((item) => item.id === user.id ? { ...item, wallets } : item) });
    return HttpResponse.json({ removed: true });
  }),

  http.post("/api/auth/logout", () => {
    const store = readStore();
    if (store.session) writeStore({ ...store, session: null });
    return HttpResponse.json(null);
  }),
];

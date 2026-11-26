import { http, HttpResponse } from "msw";
import {
  isAuthSession,
  type AuthSession,
  type AuthUser,
  type RegisterPayload,
} from "../features/auth/auth.types";

interface StoredUser extends AuthUser {
  passwordHash: string;
}

interface MockAuthStore {
  users: StoredUser[];
  session: AuthSession | null;
}

const STORAGE_KEY = "kurio.mock-auth.v1";
const SESSION_DURATION_MS = 24 * 60 * 60 * 1000;

function readStore(): MockAuthStore {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as Partial<MockAuthStore>;
      const store: MockAuthStore = {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        session: isAuthSession(parsed.session) ? parsed.session : null,
      };
      if (!store.session && parsed.session) writeStore(store);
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

function validationError(message: string, field?: string) {
  return HttpResponse.json(
    { error: { code: "VALIDATION_ERROR", message, field } },
    { status: 422 },
  );
}

export const handlers = [
  http.get("/api/health", () => HttpResponse.json({ status: "ok" })),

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
      const body: any = await request.json();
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
            field: "email",
          },
        },
        { status: 409 },
      );
    }

    const user: StoredUser = {
      id: crypto.randomUUID(),
      name,
      email,
      createdAt: new Date().toISOString(),
      passwordHash: await hashPassword(password),
    };
    const session: AuthSession = {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
      },
      expiresAt: new Date(Date.now() + SESSION_DURATION_MS).toISOString(),
    };
    writeStore({ users: [...store.users, user], session });
    return HttpResponse.json(session, { status: 201 });
  }),
];

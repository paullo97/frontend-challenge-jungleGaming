import { api } from "../../lib/api";
import { readCart } from '../cart/cart.storage'
import {
  isAuthSession,
  type AuthSession,
  type LoginPayload,
  type RegisterPayload,
} from "./auth.types";

export async function registerAccount(payload: RegisterPayload) {
  const response = await api.post<AuthSession>("/auth/register", { ...payload, guestCart: readCart('guest') });
  if (!isAuthSession(response.data))
    throw new Error("A API simulada retornou uma sessão inválida.");
  return response.data;
}

export async function getSession() {
  const response = await api.get<AuthSession | null>("/auth/session");
  return isAuthSession(response.data) ? response.data : null;
}

export async function logout() { 
  await api.post("/auth/logout");
}

export async function loginAccount(payload: LoginPayload) {
  const response = await api.post<AuthSession>("/auth/login", { ...payload, guestCart: readCart('guest') });
  if (!isAuthSession(response.data))
    throw new Error("A API simulada retornou uma sessão inválida.");
  return response.data;
}

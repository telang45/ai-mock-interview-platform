import { apiFetch, mockDelay, USE_MOCKS } from "./config";
import type { AuthResponse, LoginPayload, RegisterPayload } from "@/types";

/**
 * POST /auth/register
 * Falls back to a realistic mock response when NEXT_PUBLIC_API_URL isn't set,
 * so the UI is fully demoable before the backend exists.
 */
export async function registerUser(payload: RegisterPayload): Promise<AuthResponse> {
  if (USE_MOCKS) {
    await mockDelay(700);
    return mockAuthResponse(payload.name, payload.email);
  }
  return apiFetch<AuthResponse>("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/** POST /auth/login */
export async function loginUser(payload: LoginPayload): Promise<AuthResponse> {
  if (USE_MOCKS) {
    await mockDelay(700);
    const name = payload.email.split("@")[0] || "Candidate";
    return mockAuthResponse(name, payload.email);
  }
  return apiFetch<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function persistSession(auth: AuthResponse) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem("user_id", auth.user.user_id);
  window.localStorage.setItem("auth_token", auth.token);
  window.localStorage.setItem("auth_user", JSON.stringify(auth.user));
}

export function clearSession() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem("user_id");
  window.localStorage.removeItem("auth_token");
  window.localStorage.removeItem("auth_user");
}

function mockAuthResponse(name: string, email: string): AuthResponse {
  const user_id = `mock_${Math.random().toString(36).slice(2, 10)}`;
  return {
    user: { user_id, name: capitalize(name), email },
    token: `mock_token_${user_id}`,
  };
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

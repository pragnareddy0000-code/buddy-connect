import { createNeonAuth } from "@neondatabase/auth/next/server";
import {
  createAuthServer,
  extractNeonAuthCookies,
  type CookieOptions,
} from "@neondatabase/auth/server";
import { cookies, headers } from "next/headers";

type NeonAuthInstance = ReturnType<typeof createNeonAuth>;
type SafeServerAuthInstance = ReturnType<typeof createAuthServer>;

const globalForAuth = globalThis as unknown as {
  neonAuth?: NeonAuthInstance;
  safeServerAuth?: SafeServerAuthInstance;
};

function getAuthCredentials(): { baseUrl: string; secret: string } {
  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  const secret = process.env.NEON_AUTH_COOKIE_SECRET;
  if (!baseUrl || !secret) {
    throw new Error("NEON_AUTH_BASE_URL and NEON_AUTH_COOKIE_SECRET must be set.");
  }
  return { baseUrl, secret };
}

export function getNeonAuth(): NeonAuthInstance {
  if (!globalForAuth.neonAuth) {
    const { baseUrl, secret } = getAuthCredentials();
    globalForAuth.neonAuth = createNeonAuth({
      baseUrl,
      cookies: { secret },
    });
  }
  return globalForAuth.neonAuth;
}

async function createSafeNextRequestContext() {
  const cookieStore = await cookies();
  const headerStore = await headers();
  return {
    getCookies() {
      return extractNeonAuthCookies(headerStore);
    },
    setCookie(name: string, value: string, options: CookieOptions) {
      try {
        cookieStore.set(name, value, options);
      } catch {
        // Server Components (e.g. PublicLayout / HomePage) cannot mutate cookies;
        // ignore cookie-cache refresh writes here so session reads still succeed.
      }
    },
    getHeader(name: string) {
      return headerStore.get(name) ?? null;
    },
    getOrigin() {
      return (
        headerStore.get("origin") ||
        headerStore.get("referer")?.split("/").slice(0, 3).join("/") ||
        ""
      );
    },
    getFramework() {
      return "nextjs";
    },
  };
}

export function getSafeServerAuth(): SafeServerAuthInstance {
  if (!globalForAuth.safeServerAuth) {
    const { baseUrl, secret } = getAuthCredentials();
    globalForAuth.safeServerAuth = createAuthServer({
      baseUrl,
      context: createSafeNextRequestContext,
      cookieSecret: secret,
    });
  }
  return globalForAuth.safeServerAuth;
}

export const auth: NeonAuthInstance = new Proxy({} as NeonAuthInstance, {
  get(_target, prop, receiver) {
    const instance = getNeonAuth();
    const value = Reflect.get(instance, prop, receiver);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});

export const serverAuth: SafeServerAuthInstance = new Proxy(
  {} as SafeServerAuthInstance,
  {
    get(_target, prop, receiver) {
      const instance = getSafeServerAuth();
      const value = Reflect.get(instance, prop, receiver);
      return typeof value === "function" ? value.bind(instance) : value;
    },
  }
);

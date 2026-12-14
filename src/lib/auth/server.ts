import { createNeonAuth } from "@neondatabase/auth/next/server";

type NeonAuthInstance = ReturnType<typeof createNeonAuth>;

const globalForAuth = globalThis as unknown as {
  neonAuth?: NeonAuthInstance;
};

export function getNeonAuth(): NeonAuthInstance {
  if (!globalForAuth.neonAuth) {
    const baseUrl = process.env.NEON_AUTH_BASE_URL;
    const secret = process.env.NEON_AUTH_COOKIE_SECRET;
    if (!baseUrl || !secret) {
      throw new Error("NEON_AUTH_BASE_URL and NEON_AUTH_COOKIE_SECRET must be set.");
    }
    globalForAuth.neonAuth = createNeonAuth({
      baseUrl,
      cookies: { secret },
    });
  }
  return globalForAuth.neonAuth;
}

export const auth: NeonAuthInstance = new Proxy({} as NeonAuthInstance, {
  get(_target, prop, receiver) {
    const instance = getNeonAuth();
    const value = Reflect.get(instance, prop, receiver);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});

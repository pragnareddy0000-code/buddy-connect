"use client";

import { createAuthClient } from "@neondatabase/auth/next";

export const authClient = createAuthClient();

/** Extracts a readable error message from thrown Neon/Better Auth errors. */
export function getAuthErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) {
    return err.message;
  }
  if (
    typeof err === "object" &&
    err !== null &&
    "message" in err &&
    typeof (err as { message?: unknown }).message === "string" &&
    (err as { message: string }).message.trim().length > 0
  ) {
    return (err as { message: string }).message;
  }
  return fallback;
}

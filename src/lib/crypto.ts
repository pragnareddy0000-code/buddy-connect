import crypto from "crypto";

function getPassEncryptionKey(): Buffer {
  const secret =
    process.env.QR_TOKEN_SECRET ||
    process.env.NEON_AUTH_COOKIE_SECRET ||
    process.env.SESSION_SECRET ||
    "buddy-connect-dev-qr-secret-change-in-prod";
  return crypto.createHash("sha256").update(secret).digest();
}

export function generateOpaqueToken(bytes = 24): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

export function hashQrToken(token: string): string {
  return crypto.createHash("sha256").update(token.trim()).digest("hex");
}

export function encryptQrToken(token: string): string {
  const iv = crypto.randomBytes(12);
  const key = getPassEncryptionKey();
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptQrToken(payload: string): string | null {
  try {
    const [ivB64, tagB64, dataB64] = payload.split(".");
    if (!ivB64 || !tagB64 || !dataB64) return null;
    const iv = Buffer.from(ivB64, "base64url");
    const tag = Buffer.from(tagB64, "base64url");
    const data = Buffer.from(dataB64, "base64url");
    const decipher = crypto.createDecipheriv("aes-256-gcm", getPassEncryptionKey(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}

export function generateRegistrationCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "BC26-";
  for (let i = 0; i < 6; i++) {
    code += chars[crypto.randomInt(0, chars.length)];
  }
  return code;
}

export function generateCertificateCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "BC26-CERT-";
  for (let i = 0; i < 8; i++) {
    code += chars[crypto.randomInt(0, chars.length)];
  }
  return code;
}

/**
 * Partial Fisher-Yates shuffle without replacement using Node crypto.randomInt.
 */
export function selectRandomWithoutReplacement<T>(items: readonly T[], count: number): T[] {
  if (count < 0 || count > items.length) {
    throw new Error(`Invalid selection count ${count} for pool size ${items.length}`);
  }
  const pool = [...items];
  const selected: T[] = [];
  for (let i = 0; i < count; i++) {
    const j = crypto.randomInt(i, pool.length);
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
    selected.push(pool[i]);
  }
  return selected;
}

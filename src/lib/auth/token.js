import { SignJWT, jwtVerify } from "jose";
import { getAuthEnv } from "@/lib/env";

const { JWT_SECRET } = getAuthEnv();

const encoder = new TextEncoder();
const secretKey = encoder.encode(JWT_SECRET);

export const SESSION_COOKIE_NAME = "hk_session";

export async function createSessionToken(payload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secretKey);
}

export async function verifySessionToken(token) {
  try {
    const { payload } = await jwtVerify(token, secretKey);
    return payload;
  } catch {
    return null;
  }
}

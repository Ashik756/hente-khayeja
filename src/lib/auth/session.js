import { getNodeEnv } from "@/lib/env";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/token";

const { NODE_ENV } = getNodeEnv();

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

const baseCookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: NODE_ENV === "production",
  path: "/",
};

export function setSessionCookie(response, token) {
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    ...baseCookieOptions,
    maxAge: SESSION_MAX_AGE_SECONDS,
  });

  return response;
}

export function clearSessionCookie(response) {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    ...baseCookieOptions,
    maxAge: 0,
  });

  return response;
}

export function getSessionTokenFromRequest(request) {
  return request?.cookies?.get(SESSION_COOKIE_NAME)?.value ?? null;
}

export async function getSessionFromRequest(request) {
  const token = getSessionTokenFromRequest(request);
  if (!token) {
    return null;
  }

  return verifySessionToken(token);
}

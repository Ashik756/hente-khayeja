import { HttpError } from "@/lib/http";
import { findUserById, toPublicUser } from "@/models/User";
import { getSessionFromRequest } from "@/lib/auth/session";
import { getToken } from "next-auth/jwt";

async function getUserFromLegacySession(request) {
  const session = await getSessionFromRequest(request);
  if (!session?.sub) return null;
  return findUserById(String(session.sub));
}

async function getUserFromNextAuthSession(request) {
  try {
    const token = await getToken({
      req: request,
      secret: process.env.NEXTAUTH_SECRET,
    });

    if (!token?.sub) return null;
    return findUserById(String(token.sub));
  } catch {
    return null;
  }
}

export async function requireAuth(request) {
  const userFromLegacy = await getUserFromLegacySession(request);
  if (userFromLegacy) {
    return toPublicUser(userFromLegacy);
  }

  const userFromNextAuth = await getUserFromNextAuthSession(request);
  if (userFromNextAuth) {
    return toPublicUser(userFromNextAuth);
  }

  throw new HttpError(401, "Authentication required");
}

export async function requireAdmin(request) {
  const user = await requireAuth(request);

  if (user.role !== "admin") {
    throw new HttpError(403, "Admin access required");
  }

  return user;
}

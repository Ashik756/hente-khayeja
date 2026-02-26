import { findUserByEmail, toPublicUser } from "@/models/User";
import { verifyPassword } from "@/lib/auth/password";
import { createSessionToken } from "@/lib/auth/token";
import { setSessionCookie } from "@/lib/auth/session";
import { validateLoginInput } from "@/lib/validators/auth";
import { handleApiError, jsonError, jsonOk } from "@/lib/http";

export async function POST(request) {
  try {
    const body = await request.json();
    const input = validateLoginInput(body);

    const user = await findUserByEmail(input.email);
    if (!user) {
      return jsonError("Invalid email or password", 401);
    }

    const matched = await verifyPassword(input.password, user.passwordHash);
    if (!matched) {
      return jsonError("Invalid email or password", 401);
    }

    const token = await createSessionToken({
      sub: String(user._id),
      role: user.role,
      email: user.email,
    });

    const response = jsonOk({ user: toPublicUser(user) });
    return setSessionCookie(response, token);
  } catch (error) {
    if (error?.name === "SyntaxError") {
      return jsonError("Invalid JSON body", 400);
    }

    if (error?.name === "ZodError") {
      return jsonError("Validation failed", 400, error.issues);
    }

    return handleApiError(error);
  }
}

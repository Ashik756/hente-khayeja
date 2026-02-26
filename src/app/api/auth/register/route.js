import { createUser, ensureUserIndexes, findUserByEmail, toPublicUser } from "@/models/User";
import { createSessionToken } from "@/lib/auth/token";
import { setSessionCookie } from "@/lib/auth/session";
import { hashPassword } from "@/lib/auth/password";
import { validateRegisterInput } from "@/lib/validators/auth";
import { handleApiError, jsonError, jsonOk } from "@/lib/http";

export async function POST(request) {
  try {
    const body = await request.json();
    const input = validateRegisterInput(body);

    await ensureUserIndexes();

    const existingUser = await findUserByEmail(input.email);
    if (existingUser) {
      return jsonError("Email already in use", 409);
    }

    const passwordHash = await hashPassword(input.password);
    const user = await createUser({
      name: input.name,
      email: input.email,
      passwordHash,
      role: "user",
    });

    const token = await createSessionToken({
      sub: String(user._id),
      role: user.role,
      email: user.email,
    });

    const response = jsonOk({ user: toPublicUser(user) }, 201);
    return setSessionCookie(response, token);
  } catch (error) {
    if (error?.name === "SyntaxError") {
      return jsonError("Invalid JSON body", 400);
    }

    if (error?.name === "ZodError") {
      return jsonError("Validation failed", 400, error.issues);
    }

    if (error?.code === 11000) {
      return jsonError("Email already in use", 409);
    }

    return handleApiError(error);
  }
}

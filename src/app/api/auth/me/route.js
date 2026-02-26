import { handleApiError, jsonError, jsonOk } from "@/lib/http";
import { requireAuth } from "@/lib/auth/guard";

export async function GET(request) {
  try {
    const user = await requireAuth(request);
    return jsonOk({ user });
  } catch (error) {
    if (error?.status === 401) {
      return jsonError("Unauthenticated", 401);
    }

    return handleApiError(error);
  }
}

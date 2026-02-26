import { clearSessionCookie } from "@/lib/auth/session";
import { jsonOk } from "@/lib/http";

export async function POST() {
  const response = jsonOk({ message: "Logged out successfully" });
  return clearSessionCookie(response);
}

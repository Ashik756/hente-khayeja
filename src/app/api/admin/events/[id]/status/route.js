import { z } from "zod";
import { ObjectId } from "mongodb";
import { requireAdmin } from "@/lib/auth/guard";
import { findEventById, toPublicEvent, updateEventById } from "@/models/Event";
import { handleApiError, jsonError, jsonOk } from "@/lib/http";

const statusUpdateSchema = z
  .object({
    status: z.enum(["approved", "rejected"]),
    reason: z.string().trim().max(300).optional(),
  })
  .superRefine((value, ctx) => {
    if (value.status === "rejected" && !value.reason) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["reason"],
        message: "Reason is required when status is rejected",
      });
    }
  });

export async function PATCH(request, { params }) {
  try {
    await requireAdmin(request);

    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      return jsonError("Invalid event id", 400);
    }

    const body = await request.json();
    const input = statusUpdateSchema.parse(body);

    const existing = await findEventById(id);
    if (!existing) {
      return jsonError("Event not found", 404);
    }

    const patch = {
      status: input.status,
      moderationReason: input.status === "rejected" ? input.reason : null,
    };

    const updated = await updateEventById(id, patch);
    if (!updated.value) {
      return jsonError("Event not found", 404);
    }

    return jsonOk({ event: toPublicEvent(updated.value) });
  } catch (error) {
    if (error?.name === "SyntaxError") {
      return jsonError("Invalid JSON body", 400);
    }

    if (error?.name === "ZodError") {
      return jsonError("Validation failed", 400, error.issues);
    }

    if (error?.status === 401) {
      return jsonError("Authentication required", 401);
    }

    if (error?.status === 403) {
      return jsonError("Admin access required", 403);
    }

    return handleApiError(error);
  }
}

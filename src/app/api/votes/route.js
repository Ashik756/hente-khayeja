import { ObjectId } from "mongodb";
import { requireAuth } from "@/lib/auth/guard";
import { findEventById } from "@/models/Event";
import {
  deleteVoteByUserAndEvent,
  ensureVoteIndexes,
  findVoteByUserAndEvent,
  getVoteSummaryByEventId,
  upsertVote,
} from "@/models/Vote";
import { handleApiError, jsonError, jsonOk } from "@/lib/http";
import { validateVoteInput } from "@/lib/validators/vote";

export async function POST(request) {
  try {
    const user = await requireAuth(request);
    const body = await request.json();
    const input = validateVoteInput(body);

    if (!ObjectId.isValid(input.eventId)) {
      return jsonError("Invalid eventId", 400);
    }

    const event = await findEventById(input.eventId);
    if (!event) {
      return jsonError("Event not found", 404);
    }

    if (event.status !== "approved") {
      return jsonError("Voting allowed only for approved events", 403);
    }
    if (new Date(event.endTime).getTime() <= Date.now()) {
      return jsonError("Voting closed. This event has already ended.", 403);
    }

    await ensureVoteIndexes();

    const existingVote = await findVoteByUserAndEvent(user.id, input.eventId);
    let myVote = input.value;

    if (existingVote?.value === input.value) {
      await deleteVoteByUserAndEvent({
        eventId: input.eventId,
        userId: user.id,
      });
      myVote = null;
    } else {
      await upsertVote({
        eventId: input.eventId,
        userId: user.id,
        value: input.value,
      });
      myVote = input.value;
    }

    const votes = await getVoteSummaryByEventId(input.eventId);

    return jsonOk({
      eventId: input.eventId,
      myVote,
      votes,
    });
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

    return handleApiError(error);
  }
}

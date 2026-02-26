import { ObjectId } from "mongodb";
import { getSessionFromRequest } from "@/lib/auth/session";
import { requireAuth } from "@/lib/auth/guard";
import { getToken } from "next-auth/jwt";
import {
  deleteEventById,
  findEventById,
  toPublicEvent,
  updateEventById,
} from "@/models/Event";
import { findVoteByUserAndEvent, getVoteSummaryByEventId, getVotesCollection } from "@/models/Vote";
import { handleApiError, jsonError, jsonOk } from "@/lib/http";
import { validateUpdateEventInput } from "@/lib/validators/event";

function isExpired(event) {
  return new Date(event.endTime).getTime() <= Date.now();
}

function isOwner(userId, event) {
  return String(event.createdBy) === String(userId);
}

async function getOptionalUser(request) {
  const legacySession = await getSessionFromRequest(request);
  if (legacySession?.sub) {
    return {
      _id: String(legacySession.sub),
      role: legacySession.role || "user",
    };
  }

  try {
    const token = await getToken({
      req: request,
      secret: process.env.NEXTAUTH_SECRET,
    });

    if (!token?.sub) {
      return null;
    }

    return {
      _id: String(token.sub),
      role: token.role || "user",
    };
  } catch {
    return null;
  }
}

function canViewEvent(user, event) {
  if (event.status === "approved") {
    return true;
  }

  if (!user) {
    return false;
  }

  if (user.role === "admin") {
    return true;
  }

  return isOwner(user._id, event);
}

export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const event = await findEventById(id);

    if (!event) {
      return jsonError("Event not found", 404);
    }

    const user = await getOptionalUser(request);
    if (!canViewEvent(user, event)) {
      return jsonError("Event not found", 404);
    }

    const votes = await getVoteSummaryByEventId(id);
    const currentUserVote =
      user && ObjectId.isValid(String(user._id))
        ? await findVoteByUserAndEvent(String(user._id), id)
        : null;

    return jsonOk({
      event: toPublicEvent(event),
      votes,
      myVote: currentUserVote?.value ?? null,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request, { params }) {
  try {
    const user = await requireAuth(request);
    const { id } = await params;

    const event = await findEventById(id);
    if (!event) {
      return jsonError("Event not found", 404);
    }

    const owner = isOwner(user.id, event);
    const isAdmin = user.role === "admin";

    if (!owner && !isAdmin) {
      return jsonError("Forbidden", 403);
    }

    if (!isAdmin && isExpired(event)) {
      return jsonError("Event expired. Edit is not allowed", 403);
    }

    const body = await request.json();
    const input = validateUpdateEventInput(body);

    const nextStart = input.startTime ? new Date(input.startTime) : new Date(event.startTime);
    const nextEnd = input.endTime ? new Date(input.endTime) : new Date(event.endTime);

    if (nextEnd.getTime() <= nextStart.getTime()) {
      return jsonError("Validation failed", 400, [
        { path: ["endTime"], message: "endTime must be later than startTime" },
      ]);
    }

    const updated = await updateEventById(id, input);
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

    return handleApiError(error);
  }
}

export async function DELETE(request, { params }) {
  try {
    const user = await requireAuth(request);
    const { id } = await params;

    const event = await findEventById(id);
    if (!event) {
      return jsonError("Event not found", 404);
    }

    const owner = isOwner(user.id, event);
    const isAdmin = user.role === "admin";

    if (!owner && !isAdmin) {
      return jsonError("Forbidden", 403);
    }

    if (!isAdmin && isExpired(event)) {
      return jsonError("Event expired. Delete is not allowed", 403);
    }

    const result = await deleteEventById(id);
    if (!result.deletedCount) {
      return jsonError("Event not found", 404);
    }

    if (ObjectId.isValid(id)) {
      const votes = await getVotesCollection();
      await votes.deleteMany({ eventId: new ObjectId(id) });
    }

    return jsonOk({ deleted: true });
  } catch (error) {
    if (error?.status === 401) {
      return jsonError("Authentication required", 401);
    }

    return handleApiError(error);
  }
}

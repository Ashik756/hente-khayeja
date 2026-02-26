import { requireAdmin } from "@/lib/auth/guard";
import { ensureEventIndexes, getEventsCollection, toPublicEvent } from "@/models/Event";
import { handleApiError, jsonError, jsonOk } from "@/lib/http";

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
const VALID_STATUS = new Set(["pending", "approved", "rejected"]);

function parsePositiveInt(value, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.floor(n);
}

function parseDate(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

function buildQuery(searchParams) {
  const query = {};

  const status = searchParams.get("status")?.trim();
  if (status && VALID_STATUS.has(status)) {
    query.status = status;
  } else {
    query.status = "pending";
  }

  const division = searchParams.get("division")?.trim();
  const district = searchParams.get("district")?.trim();
  const upazila = searchParams.get("upazila")?.trim();
  const area = searchParams.get("area")?.trim();

  if (division) query.division = division;
  if (district) query.district = district;
  if (upazila) query.upazila = upazila;
  if (area) query.area = area;

  const dateFrom = parseDate(searchParams.get("dateFrom"));
  const dateTo = parseDate(searchParams.get("dateTo"));

  if (dateFrom || dateTo) {
    query.createdAt = {};
    if (dateFrom) query.createdAt.$gte = dateFrom;
    if (dateTo) query.createdAt.$lte = dateTo;
  }

  return query;
}

export async function GET(request) {
  try {
    await requireAdmin(request);
    await ensureEventIndexes();

    const url = new URL(request.url);
    const page = parsePositiveInt(url.searchParams.get("page"), DEFAULT_PAGE);
    const limit = Math.min(
      parsePositiveInt(url.searchParams.get("limit"), DEFAULT_LIMIT),
      MAX_LIMIT,
    );
    const skip = (page - 1) * limit;

    const query = buildQuery(url.searchParams);

    const eventsCollection = await getEventsCollection();
    const [items, total] = await Promise.all([
      eventsCollection.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).toArray(),
      eventsCollection.countDocuments(query),
    ]);

    return jsonOk({
      items: items.map(toPublicEvent),
      filters: {
        status: query.status ?? null,
        division: query.division ?? null,
        district: query.district ?? null,
        upazila: query.upazila ?? null,
        area: query.area ?? null,
        dateFrom: query.createdAt?.$gte ?? null,
        dateTo: query.createdAt?.$lte ?? null,
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    if (error?.status === 401) {
      return jsonError("Authentication required", 401);
    }

    if (error?.status === 403) {
      return jsonError("Admin access required", 403);
    }

    return handleApiError(error);
  }
}

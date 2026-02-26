import { requireAdmin } from "@/lib/auth/guard";
import { ensureEventIndexes, getEventsCollection } from "@/models/Event";
import { ensureVoteIndexes, getVotesCollection } from "@/models/Vote";
import { handleApiError, jsonError, jsonOk } from "@/lib/http";

const DEFAULT_DAYS = 30;
const DEFAULT_FLAGGED_LIMIT = 10;
const MAX_DAYS = 365;
const MAX_FLAGGED_LIMIT = 50;

function parsePositiveInt(value, fallback, maxValue) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.min(Math.floor(n), maxValue);
}

function buildFromDate(days) {
  const fromDate = new Date();
  fromDate.setUTCHours(0, 0, 0, 0);
  fromDate.setUTCDate(fromDate.getUTCDate() - (days - 1));
  return fromDate;
}

export async function GET(request) {
  try {
    await requireAdmin(request);

    const url = new URL(request.url);
    const days = parsePositiveInt(url.searchParams.get("days"), DEFAULT_DAYS, MAX_DAYS);
    const flaggedLimit = parsePositiveInt(
      url.searchParams.get("flaggedLimit"),
      DEFAULT_FLAGGED_LIMIT,
      MAX_FLAGGED_LIMIT,
    );
    const fromDate = buildFromDate(days);

    await Promise.all([ensureEventIndexes(), ensureVoteIndexes()]);

    const events = await getEventsCollection();
    const votes = await getVotesCollection();

    const [eventsPerDivision, eventsPerDistrict, dailyPostingTrend, mostFlaggedEvents] =
      await Promise.all([
        events
          .aggregate([
            { $match: { createdAt: { $gte: fromDate } } },
            { $group: { _id: "$division", count: { $sum: 1 } } },
            { $sort: { count: -1, _id: 1 } },
          ])
          .toArray(),
        events
          .aggregate([
            { $match: { createdAt: { $gte: fromDate } } },
            { $group: { _id: "$district", count: { $sum: 1 } } },
            { $sort: { count: -1, _id: 1 } },
          ])
          .toArray(),
        events
          .aggregate([
            { $match: { createdAt: { $gte: fromDate } } },
            {
              $group: {
                _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
                count: { $sum: 1 },
              },
            },
            { $sort: { _id: 1 } },
          ])
          .toArray(),
        votes
          .aggregate([
            { $match: { value: "fake" } },
            { $group: { _id: "$eventId", fakeReports: { $sum: 1 } } },
            { $sort: { fakeReports: -1, _id: 1 } },
            { $limit: flaggedLimit },
            {
              $lookup: {
                from: "events",
                localField: "_id",
                foreignField: "_id",
                as: "event",
              },
            },
            { $unwind: { path: "$event", preserveNullAndEmptyArrays: true } },
            {
              $project: {
                _id: 0,
                eventId: "$_id",
                fakeReports: 1,
                title: "$event.title",
                division: "$event.division",
                district: "$event.district",
                status: "$event.status",
              },
            },
          ])
          .toArray(),
      ]);

    return jsonOk({
      range: {
        days,
        fromDate,
        toDate: new Date(),
      },
      eventsPerDivision: eventsPerDivision.map((row) => ({
        division: row._id ?? "Unknown",
        count: row.count,
      })),
      eventsPerDistrict: eventsPerDistrict.map((row) => ({
        district: row._id ?? "Unknown",
        count: row.count,
      })),
      dailyPostingTrend: dailyPostingTrend.map((row) => ({
        date: row._id,
        count: row.count,
      })),
      mostFlaggedEvents: mostFlaggedEvents.map((row) => ({
        eventId: String(row.eventId),
        fakeReports: row.fakeReports,
        title: row.title ?? null,
        division: row.division ?? null,
        district: row.district ?? null,
        status: row.status ?? null,
      })),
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

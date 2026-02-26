import { ObjectId } from "mongodb";
import { requireAuth } from "@/lib/auth/guard";
import { handleApiError, jsonError, jsonOk } from "@/lib/http";
import { createEvent, ensureEventIndexes, getEventsCollection, toPublicEvent } from "@/models/Event";
import { getVotesCollection } from "@/models/Vote";
import { getUsersCollection } from "@/models/User";
import { validateCreateEventInput } from "@/lib/validators/event";

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 12;
const MAX_LIMIT = 50;

async function getOptionalAuthUser(request) {
  try {
    return await requireAuth(request);
  } catch {
    return null;
  }
}

function parseListParams(searchParams) {
  const page = Number(searchParams.get("page") || DEFAULT_PAGE);
  const limit = Number(searchParams.get("limit") || DEFAULT_LIMIT);
  const sort = searchParams.get("sort") || "latest";
  const mine = searchParams.get("mine") === "true";

  return {
    page: Number.isFinite(page) && page > 0 ? page : DEFAULT_PAGE,
    limit:
      Number.isFinite(limit) && limit > 0 ? Math.min(limit, MAX_LIMIT) : DEFAULT_LIMIT,
    sort,
    mine,
    division: searchParams.get("division")?.trim() || null,
    district: searchParams.get("district")?.trim() || null,
    upazila: searchParams.get("upazila")?.trim() || null,
    area: searchParams.get("area")?.trim() || null,
    category: searchParams.get("category")?.trim() || null,
    keyword: searchParams.get("q")?.trim() || null,
    status: searchParams.get("status")?.trim() || null,
  };
}

function buildEventQuery(params, user) {
  const query = {};

  if (params.division) query.division = params.division;
  if (params.district) query.district = params.district;
  if (params.upazila) query.upazila = params.upazila;
  if (params.area) query.area = params.area;
  if (params.category) query.category = params.category;

  if (params.keyword) {
    query.$or = [
      { title: { $regex: params.keyword, $options: "i" } },
      { mosqueName: { $regex: params.keyword, $options: "i" } },
      { fullAddress: { $regex: params.keyword, $options: "i" } },
    ];
  }

  if (params.mine && user) {
    query.createdBy = new ObjectId(user.id);
    if (params.status && ["pending", "approved", "rejected"].includes(params.status)) {
      query.status = params.status;
    }
  } else {
    query.status = "approved";
    query.endTime = { $gt: new Date() };
  }

  return query;
}

function mapSort(sort) {
  if (sort === "ending_soon") return { endTime: 1, createdAt: -1 };
  return { createdAt: -1 };
}

async function getVoteSummaryMap(eventIds) {
  if (!eventIds.length) {
    return new Map();
  }

  const votes = await getVotesCollection();
  const rows = await votes
    .aggregate([
      { $match: { eventId: { $in: eventIds } } },
      {
        $group: {
          _id: { eventId: "$eventId", value: "$value" },
          count: { $sum: 1 },
        },
      },
    ])
    .toArray();

  const map = new Map();

  for (const row of rows) {
    const eventId = String(row._id.eventId);
    const current = map.get(eventId) || { trueCount: 0, fakeCount: 0 };

    if (row._id.value === "true") current.trueCount = row.count;
    if (row._id.value === "fake") current.fakeCount = row.count;

    map.set(eventId, current);
  }

  return map;
}

async function listEventsByVoteSort(eventsCollection, query, params, voteField) {
  const skip = (params.page - 1) * params.limit;

  const rows = await eventsCollection
    .aggregate([
      { $match: query },
      {
        $lookup: {
          from: "votes",
          localField: "_id",
          foreignField: "eventId",
          as: "votes",
        },
      },
      {
        $addFields: {
          trueVotes: {
            $size: {
              $filter: {
                input: "$votes",
                as: "v",
                cond: { $eq: ["$$v.value", "true"] },
              },
            },
          },
          fakeVotes: {
            $size: {
              $filter: {
                input: "$votes",
                as: "v",
                cond: { $eq: ["$$v.value", "fake"] },
              },
            },
          },
        },
      },
      { $sort: { [voteField]: -1, createdAt: -1 } },
      { $skip: skip },
      { $limit: params.limit },
      { $project: { votes: 0 } },
    ])
    .toArray();

  return rows.map((row) => ({
    ...toPublicEvent(row),
    votes: {
      trueCount: row.trueVotes ?? 0,
      fakeCount: row.fakeVotes ?? 0,
    },
  }));
}

async function listEventsRegularSort(eventsCollection, query, params) {
  const skip = (params.page - 1) * params.limit;

  const rows = await eventsCollection
    .find(query)
    .sort(mapSort(params.sort))
    .skip(skip)
    .limit(params.limit)
    .toArray();

  const eventIds = rows.map((row) => row._id);
  const voteSummaryMap = await getVoteSummaryMap(eventIds);

  return rows.map((row) => ({
    ...toPublicEvent(row),
    votes: voteSummaryMap.get(String(row._id)) || { trueCount: 0, fakeCount: 0 },
  }));
}

async function buildCreatorMap(events) {
  if (!events.length) {
    return new Map();
  }

  const creatorIds = [
    ...new Set(
      events
        .map((event) => String(event.createdBy || ""))
        .filter((id) => ObjectId.isValid(id)),
    ),
  ];

  if (!creatorIds.length) {
    return new Map();
  }

  const users = await getUsersCollection();
  const docs = await users
    .find(
      { _id: { $in: creatorIds.map((id) => new ObjectId(id)) } },
      { projection: { name: 1, image: 1 } },
    )
    .toArray();

  const map = new Map();

  docs.forEach((doc) => {
    map.set(String(doc._id), {
      id: String(doc._id),
      name: doc.name || "Community Member",
      image: doc.image || null,
    });
  });

  return map;
}

function attachCreatorInfo(events, creatorMap) {
  return events.map((event) => {
    const creator = creatorMap.get(String(event.createdBy)) || null;

    return {
      ...event,
      createdByUser: creator,
      createdByName: creator?.name || null,
      createdByImage: creator?.image || null,
    };
  });
}

async function buildMyVoteMap(events, userId) {
  if (!userId || !ObjectId.isValid(String(userId)) || !events.length) {
    return new Map();
  }

  const eventIds = events
    .map((event) => String(event.id || ""))
    .filter((id) => ObjectId.isValid(id))
    .map((id) => new ObjectId(id));

  if (!eventIds.length) {
    return new Map();
  }

  const votes = await getVotesCollection();
  const rows = await votes
    .find(
      {
        userId: new ObjectId(String(userId)),
        eventId: { $in: eventIds },
      },
      { projection: { eventId: 1, value: 1 } },
    )
    .toArray();

  const map = new Map();
  rows.forEach((row) => {
    map.set(String(row.eventId), row.value);
  });

  return map;
}

function attachMyVoteInfo(events, myVoteMap) {
  return events.map((event) => ({
    ...event,
    myVote: myVoteMap.get(String(event.id)) || null,
  }));
}

export async function GET(request) {
  try {
    const url = new URL(request.url);
    const params = parseListParams(url.searchParams);
    const user = params.mine ? await requireAuth(request) : await getOptionalAuthUser(request);

    await ensureEventIndexes();
    const events = await getEventsCollection();
    const query = buildEventQuery(params, user);
    const total = await events.countDocuments(query);

    let items;
    if (params.sort === "most_true_votes") {
      items = await listEventsByVoteSort(events, query, params, "trueVotes");
    } else if (params.sort === "most_fake_reports") {
      items = await listEventsByVoteSort(events, query, params, "fakeVotes");
    } else {
      items = await listEventsRegularSort(events, query, params);
    }

    const creatorMap = await buildCreatorMap(items);
    const itemsWithCreators = attachCreatorInfo(items, creatorMap);
    const myVoteMap = await buildMyVoteMap(itemsWithCreators, user?.id);
    const itemsWithMeta = attachMyVoteInfo(itemsWithCreators, myVoteMap);

    return jsonOk({
      items: itemsWithMeta,
      pagination: {
        page: params.page,
        limit: params.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / params.limit)),
      },
    });
  } catch (error) {
    if (error?.status === 401) {
      return jsonError("Authentication required", 401);
    }

    return handleApiError(error);
  }
}

export async function POST(request) {
  try {
    const user = await requireAuth(request);
    const body = await request.json();
    const input = validateCreateEventInput(body);

    await ensureEventIndexes();

    const event = await createEvent({
      ...input,
      status: "pending",
      createdBy: user.id,
    });

    return jsonOk({ event: toPublicEvent(event) }, 201);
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

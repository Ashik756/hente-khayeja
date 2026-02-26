import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";

const VOTES_COLLECTION = "votes";

export async function getVotesCollection() {
  const db = await getDb();
  return db.collection(VOTES_COLLECTION);
}

export async function ensureVoteIndexes() {
  const votes = await getVotesCollection();
  await Promise.all([
    votes.createIndex({ eventId: 1, userId: 1 }, { unique: true }),
    votes.createIndex({ eventId: 1, value: 1 }),
    votes.createIndex({ userId: 1 }),
  ]);
}

export async function upsertVote({ eventId, userId, value }) {
  if (!ObjectId.isValid(eventId) || !ObjectId.isValid(userId)) {
    return { matchedCount: 0, modifiedCount: 0, value: null };
  }

  const votes = await getVotesCollection();
  const eventObjectId = new ObjectId(eventId);
  const userObjectId = new ObjectId(userId);
  const now = new Date();

  await votes.updateOne(
    { eventId: eventObjectId, userId: userObjectId },
    {
      $set: { value, updatedAt: now },
      $setOnInsert: { createdAt: now },
    },
    { upsert: true },
  );

  const doc = await votes.findOne({ eventId: eventObjectId, userId: userObjectId });

  return {
    matchedCount: doc ? 1 : 0,
    modifiedCount: doc ? 1 : 0,
    value: doc,
  };
}

export async function deleteVoteByUserAndEvent({ eventId, userId }) {
  if (!ObjectId.isValid(eventId) || !ObjectId.isValid(userId)) {
    return { deletedCount: 0 };
  }

  const votes = await getVotesCollection();
  return votes.deleteOne({
    eventId: new ObjectId(eventId),
    userId: new ObjectId(userId),
  });
}

export async function getVoteSummaryByEventId(eventId) {
  if (!ObjectId.isValid(eventId)) {
    return { trueCount: 0, fakeCount: 0 };
  }

  const votes = await getVotesCollection();
  const eventObjectId = new ObjectId(eventId);

  const pipeline = [
    { $match: { eventId: eventObjectId } },
    { $group: { _id: "$value", count: { $sum: 1 } } },
  ];

  const rows = await votes.aggregate(pipeline).toArray();

  const summary = { trueCount: 0, fakeCount: 0 };
  for (const row of rows) {
    if (row._id === "true") summary.trueCount = row.count;
    if (row._id === "fake") summary.fakeCount = row.count;
  }

  return summary;
}

export async function findVoteByUserAndEvent(userId, eventId) {
  if (!ObjectId.isValid(userId) || !ObjectId.isValid(eventId)) {
    return null;
  }

  const votes = await getVotesCollection();
  return votes.findOne({
    userId: new ObjectId(userId),
    eventId: new ObjectId(eventId),
  });
}

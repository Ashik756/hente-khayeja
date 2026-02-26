import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";

const EVENTS_COLLECTION = "events";

export async function getEventsCollection() {
  const db = await getDb();
  return db.collection(EVENTS_COLLECTION);
}

export async function ensureEventIndexes() {
  const events = await getEventsCollection();
  await Promise.all([
    events.createIndex({ status: 1 }),
    events.createIndex({ division: 1, district: 1 }),
    events.createIndex({ endTime: 1 }),
    events.createIndex({ geoLocation: "2dsphere" }),
  ]);
}

function toGeoPoint(geoLocation) {
  return {
    type: "Point",
    coordinates: [geoLocation.lng, geoLocation.lat],
    lat: geoLocation.lat,
    lng: geoLocation.lng,
  };
}

export async function createEvent(input) {
  const events = await getEventsCollection();
  const now = new Date();

  const doc = {
    title: input.title,
    category: input.category,
    division: input.division,
    district: input.district,
    upazila: input.upazila,
    area: input.area,
    mosqueName: input.mosqueName,
    fullAddress: input.fullAddress,
    items: input.items,
    startTime: new Date(input.startTime),
    endTime: new Date(input.endTime),
    geoLocation: toGeoPoint(input.geoLocation),
    status: input.status ?? "pending",
    moderationReason: input.moderationReason ?? null,
    createdBy: new ObjectId(input.createdBy),
    createdAt: now,
    updatedAt: now,
  };

  const result = await events.insertOne(doc);
  return { ...doc, _id: result.insertedId };
}

export async function findEventById(eventId) {
  if (!ObjectId.isValid(eventId)) {
    return null;
  }

  const events = await getEventsCollection();
  return events.findOne({ _id: new ObjectId(eventId) });
}

export async function updateEventById(eventId, patch) {
  if (!ObjectId.isValid(eventId)) {
    return { matchedCount: 0, modifiedCount: 0, value: null };
  }

  const events = await getEventsCollection();
  const _id = new ObjectId(eventId);
  const now = new Date();

  const updateDoc = { ...patch, updatedAt: now };
  if (patch.geoLocation) {
    updateDoc.geoLocation = toGeoPoint(patch.geoLocation);
  }

  await events.updateOne({ _id }, { $set: updateDoc });
  const value = await events.findOne({ _id });

  return {
    matchedCount: value ? 1 : 0,
    modifiedCount: value ? 1 : 0,
    value,
  };
}

export async function deleteEventById(eventId) {
  if (!ObjectId.isValid(eventId)) {
    return { deletedCount: 0 };
  }

  const events = await getEventsCollection();
  return events.deleteOne({ _id: new ObjectId(eventId) });
}

export function toPublicEvent(event) {
  if (!event) {
    return null;
  }

  return {
    id: String(event._id),
    title: event.title,
    category: event.category,
    division: event.division,
    district: event.district,
    upazila: event.upazila,
    area: event.area,
    mosqueName: event.mosqueName,
    fullAddress: event.fullAddress,
    items: event.items,
    startTime: event.startTime,
    endTime: event.endTime,
    geoLocation: {
      lat: event.geoLocation?.lat,
      lng: event.geoLocation?.lng,
    },
    status: event.status,
    moderationReason: event.moderationReason ?? null,
    createdBy: String(event.createdBy),
    createdAt: event.createdAt,
    updatedAt: event.updatedAt,
  };
}

import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";

const USERS_COLLECTION = "users";

export async function getUsersCollection() {
  const db = await getDb();
  return db.collection(USERS_COLLECTION);
}

export async function ensureUserIndexes() {
  const users = await getUsersCollection();
  await users.createIndex({ email: 1 }, { unique: true });
}

export async function createUser({ name, email, passwordHash, role = "user" }) {
  const users = await getUsersCollection();
  const now = new Date();

  const doc = {
    name,
    email,
    passwordHash,
    role,
    createdAt: now,
    updatedAt: now,
  };

  const result = await users.insertOne(doc);
  return { ...doc, _id: result.insertedId };
}

export async function findUserByEmail(email) {
  const users = await getUsersCollection();
  return users.findOne({ email });
}

export async function findUserById(userId) {
  if (!ObjectId.isValid(userId)) {
    return null;
  }

  const users = await getUsersCollection();
  return users.findOne({ _id: new ObjectId(userId) });
}

export function toPublicUser(user) {
  if (!user) {
    return null;
  }

  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    image: user.image ?? null,
    createdAt: user.createdAt,
  };
}

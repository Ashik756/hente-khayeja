import { MongoClient } from "mongodb";
import { getDbEnv } from "./env";

const { MONGODB_URI, MONGODB_DB_NAME, NODE_ENV } = getDbEnv();

const globalForMongo = globalThis;

let clientPromise = globalForMongo.__mongoClientPromise;

if (!clientPromise) {
  const client = new MongoClient(MONGODB_URI);
  clientPromise = client.connect();

  if (NODE_ENV !== "production") {
    globalForMongo.__mongoClientPromise = clientPromise;
  }
}

export async function getMongoClient() {
  return clientPromise;
}

export async function getDb() {
  const client = await getMongoClient();
  return client.db(MONGODB_DB_NAME);
}

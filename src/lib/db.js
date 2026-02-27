import { MongoClient } from "mongodb";
import { getDbEnv } from "./env";

const globalForMongo = globalThis;
let clientPromise = null;

function getOrCreateClientPromise() {
  if (clientPromise) {
    return clientPromise;
  }

  if (globalForMongo.__mongoClientPromise) {
    clientPromise = globalForMongo.__mongoClientPromise;
    return clientPromise;
  }

  const { MONGODB_URI, NODE_ENV } = getDbEnv();
  const client = new MongoClient(MONGODB_URI);

  clientPromise = client.connect().catch((error) => {
    clientPromise = null;
    if (globalForMongo.__mongoClientPromise) {
      globalForMongo.__mongoClientPromise = null;
    }
    throw error;
  });

  if (NODE_ENV !== "production") {
    globalForMongo.__mongoClientPromise = clientPromise;
  }

  return clientPromise;
}

export async function getMongoClient() {
  return getOrCreateClientPromise();
}

export async function getDb() {
  const { MONGODB_DB_NAME } = getDbEnv();
  const client = await getMongoClient();
  return client.db(MONGODB_DB_NAME);
}

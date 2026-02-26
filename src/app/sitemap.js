import { getEventsCollection } from "@/models/Event";

const DEFAULT_BASE_URL = "http://localhost:3000";

function getBaseUrl() {
  return process.env.NEXT_PUBLIC_APP_URL || DEFAULT_BASE_URL;
}

export default async function sitemap() {
  const baseUrl = getBaseUrl();

  const staticRoutes = [
    {
      url: `${baseUrl}/`,
      lastModified: new Date(),
      changeFrequency: "hourly",
      priority: 1,
    },
    {
      url: `${baseUrl}/login`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${baseUrl}/register`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.4,
    },
  ];

  try {
    const eventsCollection = await getEventsCollection();
    const rows = await eventsCollection
      .find(
        { status: "approved" },
        { projection: { _id: 1, updatedAt: 1, createdAt: 1 } },
      )
      .toArray();

    const eventRoutes = rows.map((event) => ({
      url: `${baseUrl}/events/${String(event._id)}`,
      lastModified: event.updatedAt || event.createdAt || new Date(),
      changeFrequency: "daily",
      priority: 0.7,
    }));

    return [...staticRoutes, ...eventRoutes];
  } catch {
    return staticRoutes;
  }
}

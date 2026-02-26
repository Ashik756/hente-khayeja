const DEFAULT_BASE_URL = "http://localhost:3000";

function getBaseUrl() {
  return process.env.NEXT_PUBLIC_APP_URL || DEFAULT_BASE_URL;
}

export default function robots() {
  const baseUrl = getBaseUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/events", "/events/*", "/login", "/register"],
        disallow: ["/api/", "/admin", "/dashboard"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}

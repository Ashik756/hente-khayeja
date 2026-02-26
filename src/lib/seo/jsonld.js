function toIso(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

function cleanText(value) {
  return String(value || "").trim();
}

function buildAddressText(event) {
  return [
    cleanText(event.fullAddress),
    cleanText(event.area),
    cleanText(event.upazila),
    cleanText(event.district),
    cleanText(event.division),
  ]
    .filter(Boolean)
    .join(", ");
}

export function buildEventJsonLd(event, baseUrl = "") {
  if (!event) return null;

  const startDate = toIso(event.startTime);
  const endDate = toIso(event.endTime);
  const url = baseUrl && event.id ? `${baseUrl}/events/${event.id}` : undefined;

  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: cleanText(event.title),
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    eventStatus:
      event.status === "approved"
        ? "https://schema.org/EventScheduled"
        : "https://schema.org/EventPostponed",
    startDate,
    endDate,
    url,
    location: {
      "@type": "Place",
      name: cleanText(event.mosqueName) || cleanText(event.title),
      address: {
        "@type": "PostalAddress",
        streetAddress: buildAddressText(event),
        addressLocality: cleanText(event.district),
        addressRegion: cleanText(event.division),
        addressCountry: "BD",
      },
      geo:
        Number.isFinite(Number(event.geoLocation?.lat)) &&
        Number.isFinite(Number(event.geoLocation?.lng))
          ? {
              "@type": "GeoCoordinates",
              latitude: Number(event.geoLocation.lat),
              longitude: Number(event.geoLocation.lng),
            }
          : undefined,
    },
    organizer: {
      "@type": "Organization",
      name: "Hente Khayeja",
    },
    description: [
      cleanText(event.category),
      cleanText(event.items?.join(", ")),
      cleanText(event.fullAddress),
    ]
      .filter(Boolean)
      .join(" | "),
  };
}

export function toJsonLdScript(jsonLdObject) {
  if (!jsonLdObject) return "";
  return JSON.stringify(jsonLdObject);
}

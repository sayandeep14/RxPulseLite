// Thin server-only wrapper around the Google Places (legacy) + Time Zone APIs. The API key
// stays server-side — the browser only ever talks to our own /api/places/* proxy routes.

export function isMapsConfigured(): boolean {
  return !!process.env.MAPS_API_KEY;
}

export type PlacePrediction = { description: string; place_id: string };

export async function autocompletePlaces(input: string, sessionToken: string): Promise<PlacePrediction[]> {
  const key = process.env.MAPS_API_KEY;
  if (!key) throw new Error("Maps isn't configured on this server yet.");

  const url = new URL("https://maps.googleapis.com/maps/api/place/autocomplete/json");
  url.searchParams.set("input", input);
  url.searchParams.set("types", "(cities)");
  url.searchParams.set("sessiontoken", sessionToken);
  url.searchParams.set("key", key);

  const res = await fetch(url.toString());
  const data = await res.json();
  if (data.status !== "OK" && data.status !== "ZERO_RESULTS") {
    throw new Error(data.error_message || `Places autocomplete failed (${data.status})`);
  }
  return (data.predictions ?? []).map((p: { description: string; place_id: string }) => ({
    description: p.description,
    place_id: p.place_id,
  }));
}

export type ResolvedPlace = {
  country: string | null;
  city: string | null;
  latitude: number;
  longitude: number;
  timezone: string | null;
  formatted_address: string;
};

type AddressComponent = { long_name: string; short_name: string; types: string[] };

function pickComponent(components: AddressComponent[], type: string): string | null {
  return components.find((c) => c.types.includes(type))?.long_name ?? null;
}

export async function resolvePlace(placeId: string, sessionToken: string): Promise<ResolvedPlace> {
  const key = process.env.MAPS_API_KEY;
  if (!key) throw new Error("Maps isn't configured on this server yet.");

  const detailsUrl = new URL("https://maps.googleapis.com/maps/api/place/details/json");
  detailsUrl.searchParams.set("place_id", placeId);
  detailsUrl.searchParams.set("fields", "address_component,geometry,formatted_address");
  detailsUrl.searchParams.set("sessiontoken", sessionToken);
  detailsUrl.searchParams.set("key", key);

  const detailsRes = await fetch(detailsUrl.toString());
  const details = await detailsRes.json();
  if (details.status !== "OK") {
    throw new Error(details.error_message || `Place details failed (${details.status})`);
  }

  const components: AddressComponent[] = details.result.address_components ?? [];
  const city =
    pickComponent(components, "locality") ??
    pickComponent(components, "postal_town") ??
    pickComponent(components, "administrative_area_level_2");
  const country = pickComponent(components, "country");
  const { lat, lng } = details.result.geometry.location as { lat: number; lng: number };

  let timezone: string | null = null;
  try {
    const tzUrl = new URL("https://maps.googleapis.com/maps/api/timezone/json");
    tzUrl.searchParams.set("location", `${lat},${lng}`);
    tzUrl.searchParams.set("timestamp", String(Math.floor(Date.now() / 1000)));
    tzUrl.searchParams.set("key", key);
    const tzRes = await fetch(tzUrl.toString());
    const tz = await tzRes.json();
    if (tz.status === "OK") timezone = tz.timeZoneId;
  } catch {
    // Timezone is a nice-to-have — don't fail the whole location pick if it's unavailable.
  }

  return { country, city, latitude: lat, longitude: lng, timezone, formatted_address: details.result.formatted_address };
}

// Great-circle distance in kilometers between two lat/lng points.
export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

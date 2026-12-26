/** A school branch, as stored in the `branches` table. */
export interface Branch {
  id: string;
  city: string;
  address: string;
  /** Optional label such as "Главный кампус"; the city is the title without it. */
  name: string | null;
  phone: string | null;
  /** 2GIS link. */
  mapUrl: string | null;
  /** Both set or both null; without them there is no inline map. */
  lat: number | null;
  lon: number | null;
  order: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Shown until the list has loaded, and whenever the database cannot be read,
 * so the page never appears without an address.
 */
export const FALLBACK_BRANCHES: Branch[] = [
  {
    id: "manas-64-1",
    city: "Бишкек",
    address: "пр. Манаса 64/1",
    name: null,
    phone: null,
    mapUrl: "https://go.2gis.com/mo1pG",
    lat: 42.880189,
    lon: 74.588257,
    order: 1,
    isActive: true,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
];

/** Where a click on the address goes: the 2GIS link, else a map search. */
export function branchMapUrl(branch: Branch): string {
  if (branch.mapUrl) return branch.mapUrl;
  const query = encodeURIComponent(`${branch.city}, ${branch.address}`);
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}

export interface Coordinates {
  lat: number;
  lon: number;
}

/**
 * Reads coordinates out of whatever the operator pasted: "42.88, 74.58", or a
 * full link from Google Maps (latitude first) or 2GIS (longitude first).
 * Short links (go.2gis.com/…) carry no coordinates and return null.
 */
export function parseCoordinates(input: string): Coordinates | null {
  let text = input.trim();
  try {
    text = decodeURIComponent(text);
  } catch {
    // Not an encoded URL; use it as typed.
  }

  const num = String.raw`(-?\d{1,3}(?:\.\d+)?)`;
  const pair = (match: RegExpExecArray | null, lonFirst: boolean): Coordinates | null => {
    if (!match) return null;
    const [first, second] = [Number(match[1]), Number(match[2])];
    const [lat, lon] = lonFirst ? [second, first] : [first, second];
    return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null;
  };

  if (/^https?:\/\//i.test(text)) {
    if (/2gis\./i.test(text)) {
      // The place itself (".../geo/<id>/74.58,42.88") before the viewport
      // ("?m=74.58,42.88/16"), which is only where the map was centred.
      return (
        pair(new RegExp(`/${num},${num}(?=[/?#]|$)`).exec(text), true) ??
        pair(new RegExp(`[?&]m=${num},${num}`).exec(text), true)
      );
    }
    return (
      pair(new RegExp(`!3d${num}!4d${num}`).exec(text), false) ??
      pair(new RegExp(`[?&](?:q|query|destination)=${num},\\s*${num}`).exec(text), false) ??
      pair(new RegExp(`@${num},${num}`).exec(text), false)
    );
  }

  return pair(new RegExp(`^${num}\\s*[,;\\s]\\s*${num}$`).exec(text), false);
}

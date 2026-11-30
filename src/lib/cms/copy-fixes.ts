// Spelling fixes for copy imported from the original website (requested in the client review).
// Applied to visible text only: addresses, slugs and image paths are never changed.
export const COPY_FIXES: [string, string][] = [
  ["Make in Inida", "Make in India"],
  ["Governemtn", "Government"],
  ["Delievered", "Delivered"],
  ["Cities Accross India", "Cities Across India"],
  ["Pannels", "Panels"],
  ["Chhattisgarhis one of the biggest ACP plant in central India", "Chhattisgarh is one of the biggest ACP plants in central India"],
  ["70 000 sq ft of covered area. in central india raipur Chhattisgarh", "70,000 sq ft of covered area in central India (Raipur, Chhattisgarh)"],
  ["Chattisgarh", "Chhattisgarh"],
  ["Alluminium", "Aluminium"],
  ["Accoustical", "Acoustical"],
  ["Appartments", "Apartments"],
  ["Residencial", "Residential"],
  ["experience . Explore", "experience. Explore"],
  ["Kervoit", "Kerovit"],
  ["IOCl,", "IOCL,"],
];
const SKIP_KEYS = new Set(["slug", "href", "image", "src", "sourceUrl", "source", "path", "canonical", "route", "file", "url"]);

export function fixText(text: string) {
  return COPY_FIXES.reduce((value, [from, to]) => value.replaceAll(from, to), text);
}
export function fixCopy<T>(value: T, key = ""): T {
  if (typeof value === "string") return (SKIP_KEYS.has(key) ? value : fixText(value)) as T;
  if (Array.isArray(value)) return value.map(item => fixCopy(item, key)) as T;
  if (value && typeof value === "object")
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, fixCopy(v, k)])) as T;
  return value;
}

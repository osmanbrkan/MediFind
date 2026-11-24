
const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '') ?? '';

export type Medicine = {
  id: string;
  name: string;
  activeIngredient?: string | null;
  strength?: string | null;
  dosageForm?: string | null;
  manufacturer?: string | null;
};

export type Pharmacy = {
  id: string;
  name: string;
  address: string;
  city: string;
  district: string;
  latitude: number | null;
  longitude: number | null;
};

type JsonObject = Record<string, unknown>;

function isObject(value: unknown): value is JsonObject {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value)
  );
}

function getString(
  obj: JsonObject,
  keys: string[],
  fallback = ''
): string {
  for (const key of keys) {
    const value = obj[key];

    if (typeof value === 'string') {
      return value;
    }
  }

  return fallback;
}

function getNumber(
  obj: JsonObject,
  keys: string[]
): number | null {
  for (const key of keys) {
    const value = obj[key];

    if (
      typeof value === 'number' &&
      Number.isFinite(value)
    ) {
      return value;
    }

    if (
      typeof value === 'string' &&
      value.trim() !== '' &&
      Number.isFinite(Number(value))
    ) {
      return Number(value);
    }
  }

  return null;
}

async function getJson(path: string): Promise<unknown> {
  if (!API_BASE_URL) {
    throw new Error(
      'EXPO_PUBLIC_API_URL is not configured.'
    );
  }

  const response = await fetch(
    `${API_BASE_URL}${path}`
  );

  if (!response.ok) {
    throw new Error(
      `Request failed (HTTP ${response.status})`
    );
  }

  return response.json();
}

function asArray(data: unknown): unknown[] {
  if (Array.isArray(data)) {
    return data;
  }

  if (isObject(data)) {
    for (const key of [
      'content',
      'items',
      'pharmacies',
      'data',
    ]) {
      if (Array.isArray(data[key])) {
        return data[key];
      }
    }
  }

  throw new Error('Unexpected API response format.');
}

function normalizePharmacy(
  value: unknown
): Pharmacy | null {
  if (!isObject(value)) {
    return null;
  }

  // Supports either a pharmacy object or a duty entry
  // containing a nested pharmacy object.
  const pharmacy = isObject(value.pharmacy)
    ? value.pharmacy
    : value;

  const id = getString(pharmacy, [
    'id',
    'pharmacyId',
  ]);

  const name = getString(pharmacy, [
    'name',
    'pharmacyName',
  ]);

  if (!id || !name) {
    return null;
  }

  return {
    id,
    name,
    address: getString(pharmacy, [
      'address',
      'fullAddress',
    ]),
    city: getString(pharmacy, [
      'city',
    ]),
    district: getString(pharmacy, [
      'district',
      'neighborhood',
    ]),
    latitude: getNumber(pharmacy, [
      'latitude',
      'lat',
    ]),
    longitude: getNumber(pharmacy, [
      'longitude',
      'lng',
      'lon',
    ]),
  };
}

function normalizePharmacies(
  data: unknown
): Pharmacy[] {
  const normalized = asArray(data)
    .map(normalizePharmacy)
    .filter(
      (item): item is Pharmacy =>
        item !== null
    );

  return Array.from(
    new Map(
      normalized.map((item) => [item.id, item])
    ).values()
  );
}

export async function getHealth(): Promise<unknown> {
  return getJson('/api/health');
}

export async function getMedicines(
  name = ''
): Promise<Medicine[]> {
  const query = name.trim()
    ? `?name=${encodeURIComponent(name.trim())}`
    : '';

  const data = await getJson(
    `/api/medicines${query}`
  );

  return asArray(data) as Medicine[];
}

export async function getPharmacies():
  Promise<Pharmacy[]> {
  const data = await getJson('/api/pharmacies');

  return normalizePharmacies(data);
}

export async function getOnDutyPharmacies():
  Promise<Pharmacy[]> {
  const data = await getJson(
    '/api/pharmacies/on-duty'
  );

  return normalizePharmacies(data);
}

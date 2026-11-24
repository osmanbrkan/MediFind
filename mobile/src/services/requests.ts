
import { getStoredSession } from './auth';

const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '') ?? '';

type JsonObject = Record<string, unknown>;

export type MedicineRequest = {
  id: string;
  medicineId: string;
  medicineName: string;
  quantity: number;
  city: string;
  status: string;
  createdAt: string | null;
};

export type PharmacyResponse = {
  id: string;
  pharmacyId: string;
  pharmacyName: string;
  responseStatus: string;
  createdAt: string | null;
  pharmacyResponseId?: string | null;
  alternativeMedicineId: string | null;
  alternativeMedicineName: string | null;
};

function isObject(value: unknown): value is JsonObject {
  return value !== null
    && typeof value === 'object'
    && !Array.isArray(value);
}

function stringValue(
  data: JsonObject,
  keys: string[],
  fallback = ''
): string {
  for (const key of keys) {
    if (typeof data[key] === 'string') {
      return data[key] as string;
    }
  }
  return fallback;
}

function numberValue(
  data: JsonObject,
  keys: string[],
  fallback = 0
): number {
  for (const key of keys) {
    const value = data[key];
    if (typeof value === 'number' && Number.isFinite(value)) {
      return value;
    }
    if (typeof value === 'string' &&
        value.trim() &&
        Number.isFinite(Number(value))) {
      return Number(value);
    }
  }
  return fallback;
}

function asArray(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;

  if (isObject(data)) {
    for (const key of [
      'content',
      'items',
      'requests',
      'responses',
      'data',
    ]) {
      const value = data[key];

      if (Array.isArray(value)) return value;

      if (isObject(value) && Array.isArray(value.content)) {
        return value.content;
      }
    }
  }

  throw new Error('Unexpected API response format.');
}

export function normalizeRequest(
  value: unknown
): MedicineRequest | null {
  if (!isObject(value)) return null;

  const medicine = isObject(value.medicine)
    ? value.medicine : {};

  const id = stringValue(value, ['id', 'requestId']);
  if (!id) return null;

  return {
    id,
    medicineId:
      stringValue(value, ['medicineId']) ||
      stringValue(medicine, ['id']),
    medicineName:
      stringValue(value, ['medicineName']) ||
      stringValue(medicine, ['name'], 'Medicine'),
    quantity: numberValue(value, ['quantity'], 1),
    city: stringValue(value, ['city'], 'İstanbul'),
    status: stringValue(value, ['status'], 'OPEN'),
    createdAt: stringValue(value, ['createdAt']) || null,
  };
}

function normalizeResponse(
  value: unknown
): PharmacyResponse | null {
  if (!isObject(value)) return null;

  const pharmacy = isObject(value.pharmacy)
    ? value.pharmacy : {};

  const pharmacyId =
    stringValue(value, ['pharmacyId']) ||
    stringValue(pharmacy, ['id']);

  const pharmacyName =
    stringValue(value, ['pharmacyName']) ||
    stringValue(pharmacy, ['name'], 'Pharmacy');

  const responseStatus =
    stringValue(
      value,
      ['responseStatus', 'status'],
      'UNKNOWN'
    );

  const createdAt =
    stringValue(value, ['respondedAt', 'createdAt']) || null;

  const pharmacyResponseId =
    stringValue(
      value,
      ['pharmacyResponseId', 'responseId', 'id']
    ) || null;

  const alternativeMedicine = isObject(value.alternativeMedicine)
    ? value.alternativeMedicine : {};

  const alternativeMedicineId =
    stringValue(value, ['alternativeMedicineId']) ||
    stringValue(alternativeMedicine, ['id']) ||
    null;

  const alternativeMedicineName =
    stringValue(value, ['alternativeMedicineName']) ||
    stringValue(alternativeMedicine, ['name']) ||
    null;

  const displayId =
    pharmacyResponseId ||
    [
      pharmacyId || pharmacyName,
      responseStatus,
      createdAt || 'no-date',
    ].join(':');

  return {
    id: displayId,
    pharmacyId,
    pharmacyName,
    responseStatus,
    createdAt,
    pharmacyResponseId,
    alternativeMedicineId,
    alternativeMedicineName,
  };
}

async function authorizedRequest(
  path: string,
  method = 'GET',
  body?: unknown
): Promise<unknown> {
  if (!API_BASE_URL) {
    throw new Error('EXPO_PUBLIC_API_URL is missing.');
  }

  const session = await getStoredSession();

  if (!session?.accessToken) {
    throw new Error('Please sign in to continue.');
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${session.accessToken}`,
      Accept: 'application/json',
      ...(body !== undefined
        ? { 'Content-Type': 'application/json' }
        : {}),
    },
    ...(body !== undefined
      ? { body: JSON.stringify(body) }
      : {}),
  });

  const rawText = await response.text();
  let data: unknown = null;

  if (rawText) {
    try {
      data = JSON.parse(rawText);
    } catch {
      data = rawText;
    }
  }

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error(
        'Your session may have expired or your account ' +
        'cannot perform this action.'
      );
    }

    const message = isObject(data)
      ? stringValue(data, ['message', 'detail', 'error'])
      : '';

    throw new Error(
      message || `Request failed (HTTP ${response.status}).`
    );
  }

  return data;
}

export async function createMedicineRequest(
  medicineId: string,
  quantity: number,
  city: string
): Promise<MedicineRequest> {
  const result = await authorizedRequest(
    '/api/medicine-requests',
    'POST',
    { medicineId, quantity, city: city.trim() }
  );

  const normalized = normalizeRequest(result);

  if (!normalized) {
    throw new Error('Server returned an invalid request.');
  }

  return normalized;
}

export async function getMyMedicineRequests():
  Promise<MedicineRequest[]> {
  const result = await authorizedRequest(
    '/api/medicine-requests/mine'
  );

  return asArray(result)
    .map(normalizeRequest)
    .filter((item): item is MedicineRequest => item !== null);
}

export async function getRequestResponses(
  requestId: string
): Promise<PharmacyResponse[]> {
  const result = await authorizedRequest(
    `/api/medicine-requests/${encodeURIComponent(
      requestId
    )}/responses`
  );

  return asArray(result)
    .map(normalizeResponse)
    .filter((item): item is PharmacyResponse => item !== null);
}

export async function cancelMedicineRequest(
  requestId: string
): Promise<void> {
  await authorizedRequest(
    `/api/medicine-requests/${encodeURIComponent(
      requestId
    )}/cancel`,
    'PATCH'
  );
}


import { getStoredSession } from './auth';

const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '') ?? '';

type JsonObject = Record<string, unknown>;

export type PharmacyProfile = {
  id: string;
  name: string;
  address: string;
  district: string;
  city: string;
};

export type PharmacyIncomingRequest = {
  id: string;
  medicineId: string;
  medicineName: string;
  quantity: number;
  city: string;
  status: string;
  createdAt: string | null;
};

export type PharmacyReservation = {
  id: string;
  requestId: string;
  medicineName: string;
  status: string;
  expiresAt: string | null;
  createdAt: string | null;
  fulfilledAt: string | null;
};

export type PharmacyResponseChoice =
  | 'AVAILABLE'
  | 'UNAVAILABLE'
  | 'EQUIVALENT';

function isObject(value: unknown): value is JsonObject {
  return value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value);
}

function getString(
  object: JsonObject,
  keys: string[],
  fallback = ''
): string {
  for (const key of keys) {
    const value = object[key];

    if (typeof value === 'string' && value.trim()) {
      return value;
    }
    if (typeof value === 'number' &&
        Number.isFinite(value)) {
      return String(value);
    }
  }
  return fallback;
}

function getNumber(
  object: JsonObject,
  keys: string[],
  fallback = 0
): number {
  for (const key of keys) {
    const value = object[key];

    if (typeof value === 'number' &&
        Number.isFinite(value)) {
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

function getArray(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;

  if (isObject(data)) {
    for (const key of [
      'content',
      'items',
      'requests',
      'reservations',
      'data',
    ]) {
      if (Array.isArray(data[key])) return data[key];

      if (isObject(data[key]) &&
          Array.isArray(data[key].content)) {
        return data[key].content;
      }
    }
  }

  throw new Error('Unexpected response format from the server.');
}

async function apiRequest(
  path: string,
  method = 'GET',
  body?: unknown
): Promise<unknown> {
  if (!API_BASE_URL) {
    throw new Error('API URL is not configured.');
  }

  const session = await getStoredSession();

  if (!session?.accessToken) {
    throw new Error('Please sign in again.');
  }

  if (session.role !== 'PHARMACY') {
    throw new Error(
      'This feature requires a pharmacy account.'
    );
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

  const raw = await response.text();
  let data: unknown = null;

  if (raw) {
    try {
      data = JSON.parse(raw);
    } catch {
      data = raw;
    }
  }

  if (!response.ok) {
    const message = isObject(data)
      ? getString(data, ['message', 'detail', 'error'])
      : '';

    if (response.status === 401) {
      throw new Error(
        'Your session expired. Please sign in again.'
      );
    }
    if (response.status === 403) {
      throw new Error(
        'This pharmacy account is not authorized.'
      );
    }
    if (response.status === 409) {
      throw new Error(
        message ||
        'This request has already been answered or closed.'
      );
    }

    throw new Error(
      message || `Server error: HTTP ${response.status}`
    );
  }

  return data;
}

export async function getMyPharmacy():
  Promise<PharmacyProfile> {
  const data = await apiRequest(
    '/api/pharmacy-management/me'
  );

  if (!isObject(data)) {
    throw new Error('Invalid pharmacy profile.');
  }

  const pharmacy = isObject(data.pharmacy)
    ? data.pharmacy : data;

  return {
    id: getString(pharmacy, ['id', 'pharmacyId']),
    name: getString(
      pharmacy, ['name', 'pharmacyName'], 'My Pharmacy'
    ),
    address: getString(pharmacy, ['address']),
    district: getString(
      pharmacy, ['district', 'neighborhood']
    ),
    city: getString(pharmacy, ['city']),
  };
}

export async function getOpenPharmacyRequests():
  Promise<PharmacyIncomingRequest[]> {
  const data = await apiRequest(
    '/api/pharmacy-requests/open'
  );

  return getArray(data)
    .filter(isObject)
    .map((item) => {
      const medicine = isObject(item.medicine)
        ? item.medicine : {};

      const request = isObject(item.request)
        ? item.request : item;

      const nestedMedicine = isObject(request.medicine)
        ? request.medicine : medicine;

      return {
        id: getString(request, ['id', 'requestId']),
        medicineId:
          getString(request, ['medicineId']) ||
          getString(nestedMedicine, ['id']),
        medicineName:
          getString(request, ['medicineName']) ||
          getString(nestedMedicine, ['name'], 'Medicine'),
        quantity: getNumber(request, ['quantity'], 1),
        city: getString(request, ['city'], 'İstanbul'),
        status: getString(request, ['status'], 'OPEN'),
        createdAt:
          getString(request, ['createdAt']) || null,
      };
    })
    .filter((item) => item.id.length > 0);
}

export async function respondToPharmacyRequest(
  requestId: string,
  responseStatus: PharmacyResponseChoice,
  alternativeMedicineId?: string
): Promise<unknown> {
  if (responseStatus === 'EQUIVALENT' &&
      !alternativeMedicineId) {
    throw new Error('Select an alternative medicine.');
  }

  return apiRequest(
    `/api/pharmacy-requests/${encodeURIComponent(
      requestId
    )}/respond`,
    'PUT',
    {
      responseStatus,
      ...(responseStatus === 'EQUIVALENT'
        ? { alternativeMedicineId }
        : {}),
    }
  );
}

function normalizeReservation(
  item: JsonObject
): PharmacyReservation {
  const request = isObject(item.request)
    ? item.request : {};
  const medicine = isObject(item.medicine)
    ? item.medicine : {};

  return {
    id: getString(item, ['id', 'reservationId']),
    requestId:
      getString(item, ['requestId']) ||
      getString(request, ['id']),
    medicineName:
      getString(item, ['medicineName']) ||
      getString(
        medicine, ['name'], 'Reserved medicine'
      ),
    status: getString(item, ['status'], 'ACTIVE'),
    expiresAt: getString(item, ['expiresAt']) || null,
    createdAt:
      getString(item, ['reservedAt', 'createdAt']) || null,
    fulfilledAt: getString(item, ['fulfilledAt']) || null,
  };
}

export async function getMyPharmacyReservations():
  Promise<PharmacyReservation[]> {
  const data = await apiRequest(
    '/api/pharmacy-reservations/mine'
  );

  return getArray(data)
    .filter(isObject)
    .map(normalizeReservation)
    .filter((item) => item.id.length > 0);
}

export async function fulfillPharmacyReservation(
  reservationId: string
): Promise<PharmacyReservation> {
  const data = await apiRequest(
    `/api/pharmacy-reservations/${encodeURIComponent(
      reservationId
    )}/fulfill`,
    'PATCH'
  );

  if (!isObject(data)) {
    throw new Error('Unexpected fulfillment response.');
  }

  return normalizeReservation(data);
}

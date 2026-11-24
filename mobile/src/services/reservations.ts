
import { getStoredSession } from './auth';

const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '') ?? '';

export type Reservation = {
  id: string;
  requestId: string;
  pharmacyId: string;
  pharmacyName: string;
  medicineId: string;
  medicineName: string;
  status: string;
  createdAt: string | null;
  expiresAt: string | null;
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
  object: JsonObject,
  keys: string[],
  fallback = ''
): string {
  for (const key of keys) {
    const value = object[key];

    if (typeof value === 'string') {
      return value;
    }
  }

  return fallback;
}

function getArray(value: unknown): unknown[] {
  if (Array.isArray(value)) {
    return value;
  }

  if (isObject(value)) {
    for (const key of [
      'content',
      'items',
      'reservations',
      'data',
    ]) {
      if (Array.isArray(value[key])) {
        return value[key];
      }

      if (
        isObject(value[key]) &&
        Array.isArray(value[key].content)
      ) {
        return value[key].content;
      }
    }
  }

  throw new Error(
    'Unexpected reservation API response.'
  );
}

function normalizeReservation(
  value: unknown
): Reservation | null {
  if (!isObject(value)) {
    return null;
  }

  const request = isObject(value.request)
    ? value.request
    : {};

  const pharmacy = isObject(value.pharmacy)
    ? value.pharmacy
    : {};

  const medicine = isObject(value.medicine)
    ? value.medicine
    : {};

  const id = getString(value, [
    'id',
    'reservationId',
  ]);

  if (!id) {
    return null;
  }

  return {
    id,
    requestId:
      getString(value, ['requestId']) ||
      getString(request, ['id']),
    pharmacyId:
      getString(value, ['pharmacyId']) ||
      getString(pharmacy, ['id']),
    pharmacyName:
      getString(value, ['pharmacyName']) ||
      getString(
        pharmacy,
        ['name'],
        'Pharmacy'
      ),
    medicineId:
      getString(value, ['medicineId']) ||
      getString(request, ['medicineId']) ||
      getString(medicine, ['id']),
    medicineName:
      getString(value, ['medicineName']) ||
      getString(
        medicine,
        ['name'],
        'Medicine'
      ),
    status: getString(
      value,
      ['status'],
      'ACTIVE'
    ),
    createdAt:
      getString(
        value,
        ['createdAt', 'reservedAt']
      ) || null,
    expiresAt:
      getString(
        value,
        ['expiresAt', 'expirationTime']
      ) || null,
  };
}

async function authorizedRequest(
  path: string,
  method = 'GET',
  body?: unknown
): Promise<unknown> {
  if (!API_BASE_URL) {
    throw new Error(
      'EXPO_PUBLIC_API_URL is not configured.'
    );
  }

  const session = await getStoredSession();

  if (!session?.accessToken) {
    throw new Error(
      'Please sign in to continue.'
    );
  }

  if (session.role !== 'USER') {
    throw new Error(
      'Reservations require a USER account.'
    );
  }

  const response = await fetch(
    `${API_BASE_URL}${path}`,
    {
      method,
      headers: {
        Authorization:
          `Bearer ${session.accessToken}`,
        Accept: 'application/json',
        ...(body !== undefined
          ? {
              'Content-Type':
                'application/json',
            }
          : {}),
      },
      ...(body !== undefined
        ? { body: JSON.stringify(body) }
        : {}),
    }
  );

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
    if (response.status === 401) {
      throw new Error(
        'Your session has expired. Please sign in again.'
      );
    }

    if (response.status === 403) {
      throw new Error(
        'You are not allowed to perform this action.'
      );
    }

    const message = isObject(data)
      ? getString(
          data,
          ['message', 'detail', 'error']
        )
      : '';

    throw new Error(
      message ||
      `Reservation failed (HTTP ${response.status}).`
    );
  }

  return data;
}

export async function createReservation(
  requestId: string,
  pharmacyResponseId: string
): Promise<void> {
  if (!requestId || !pharmacyResponseId) {
    throw new Error(
      'The request and pharmacy response IDs are required.'
    );
  }

  await authorizedRequest(
    '/api/reservations',
    'POST',
    {
      requestId,
      pharmacyResponseId,
    }
  );
}

export async function getMyReservations():
  Promise<Reservation[]> {
  const data = await authorizedRequest(
    '/api/reservations/mine'
  );

  return getArray(data)
    .map(normalizeReservation)
    .filter(
      (item): item is Reservation =>
        item !== null
    );
}

export async function cancelReservation(
  reservationId: string
): Promise<void> {
  await authorizedRequest(
    `/api/reservations/${encodeURIComponent(
      reservationId
    )}/cancel`,
    'PATCH'
  );
}

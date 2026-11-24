
import { getStoredSession } from './auth';

const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '') ?? '';

export type MedicationPlan = {
  id: string;
  medicineId: string;
  medicineName: string;
  doseLabel: string;
  unitsPerDose: number;
  times: string[];
  stockQuantity: number;
  lowStockThreshold: number;
  lowStock: boolean;
  takenTodayTimes: string[];
};

export type MedicationIntake = {
  id: string;
  planId: string;
  scheduledDate: string;
  scheduledTime: string;
  unitsConsumed: number;
  takenAt: string;
};

export type CreateMedicationPlanInput = {
  medicineId: string;
  doseLabel: string;
  unitsPerDose: number;
  times: string[];
  stockQuantity: number;
  lowStockThreshold: number;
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
  key: string,
  fallback = ''
): string {
  const value = object[key];
  return typeof value === 'string' ? value : fallback;
}

function getNumber(
  object: JsonObject,
  key: string,
  fallback = 0
): number {
  const value = object[key];
  return typeof value === 'number' ? value : fallback;
}

function getStringArray(
  object: JsonObject,
  key: string
): string[] {
  const value = object[key];

  return Array.isArray(value)
    ? value.filter(
        (item): item is string =>
          typeof item === 'string'
      )
    : [];
}

function normalizePlan(value: unknown): MedicationPlan {
  if (!isObject(value)) {
    throw new Error('Invalid medication plan response.');
  }

  return {
    id: getString(value, 'id'),
    medicineId: getString(value, 'medicineId'),
    medicineName: getString(
      value,
      'medicineName',
      'Medicine'
    ),
    doseLabel: getString(value, 'doseLabel'),
    unitsPerDose: getNumber(value, 'unitsPerDose', 1),
    times: getStringArray(value, 'times'),
    stockQuantity: getNumber(value, 'stockQuantity'),
    lowStockThreshold: getNumber(
      value,
      'lowStockThreshold'
    ),
    lowStock: value.lowStock === true,
    takenTodayTimes: getStringArray(
      value,
      'takenTodayTimes'
    ),
  };
}

function normalizeIntake(
  value: unknown
): MedicationIntake {
  if (!isObject(value)) {
    throw new Error('Invalid medication history response.');
  }

  return {
    id: getString(value, 'id'),
    planId: getString(value, 'planId'),
    scheduledDate: getString(value, 'scheduledDate'),
    scheduledTime: getString(value, 'scheduledTime'),
    unitsConsumed: getNumber(value, 'unitsConsumed'),
    takenAt: getString(value, 'takenAt'),
  };
}

async function medicationApi(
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
    throw new Error('Please sign in again.');
  }

  if (session.role !== 'USER') {
    throw new Error(
      'Medication plans require a USER account.'
    );
  }

  const response = await fetch(
    `${API_BASE_URL}${path}`,
    {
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
    }
  );

  const text = await response.text();
  let data: unknown = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error(
        'Session expired. Please sign in again.'
      );
    }

    const serverMessage =
      isObject(data) &&
      typeof data.message === 'string'
        ? data.message
        : '';

    throw new Error(
      serverMessage ||
        `Medication request failed (HTTP ${response.status}).`
    );
  }

  return data;
}

export async function getMyMedicationPlans():
  Promise<MedicationPlan[]> {
  const result = await medicationApi(
    '/api/medication-plans/mine'
  );

  if (!Array.isArray(result)) {
    throw new Error('Unexpected medication list response.');
  }

  return result.map(normalizePlan);
}

export async function createMedicationPlan(
  input: CreateMedicationPlanInput
): Promise<MedicationPlan> {
  const result = await medicationApi(
    '/api/medication-plans',
    'POST',
    input
  );

  return normalizePlan(result);
}

export async function markMedicationTaken(
  planId: string,
  scheduledTime: string
): Promise<MedicationPlan> {
  const result = await medicationApi(
    `/api/medication-plans/${encodeURIComponent(
      planId
    )}/take`,
    'POST',
    { scheduledTime }
  );

  return normalizePlan(result);
}

export async function getMedicationHistory(
  planId: string
): Promise<MedicationIntake[]> {
  const result = await medicationApi(
    `/api/medication-plans/${encodeURIComponent(
      planId
    )}/history`
  );

  if (!Array.isArray(result)) {
    throw new Error('Unexpected medication history response.');
  }

  return result.map(normalizeIntake);
}

export async function archiveMedicationPlan(
  planId: string
): Promise<MedicationPlan> {
  const result = await medicationApi(
    `/api/medication-plans/${encodeURIComponent(
      planId
    )}/archive`,
    'PATCH'
  );

  return normalizePlan(result);
}

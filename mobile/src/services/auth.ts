
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '') ?? '';

const SESSION_KEY = 'medifind_auth_session';

export type UserRole = 'USER' | 'PHARMACY';

export type AuthSession = {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  userId: string;
  fullName: string;
  email: string;
  role: UserRole;
};

export type LoginInput = {
  email: string;
  password: string;
};

export type RegisterInput = {
  fullName: string;
  email: string;
  password: string;
};

async function authRequest(
  endpoint: string,
  body: LoginInput | RegisterInput
): Promise<AuthSession> {
  if (!API_BASE_URL) {
    throw new Error('EXPO_PUBLIC_API_URL is not configured.');
  }

  const response = await fetch(
    `${API_BASE_URL}/api/auth/${endpoint}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    }
  );

  if (!response.ok) {
    if (response.status === 400) {
      throw new Error(
        'Please check the information you entered.'
      );
    }

    if (response.status === 401) {
      throw new Error('Invalid email or password.');
    }

    if (response.status === 409) {
      throw new Error('This email is already registered.');
    }

    throw new Error(
      `Authentication failed (HTTP ${response.status}).`
    );
  }

  const data: AuthSession = await response.json();

  if (
    !data.accessToken ||
    !data.userId ||
    !['USER', 'PHARMACY'].includes(data.role)
  ) {
    throw new Error('Unexpected authentication response.');
  }

  return data;
}

export async function login(
  input: LoginInput
): Promise<AuthSession> {
  return authRequest('login', input);
}

export async function register(
  input: RegisterInput
): Promise<AuthSession> {
  return authRequest('register', input);
}

export async function saveSession(
  session: AuthSession
): Promise<void> {
  const serialized = JSON.stringify(session);

  if (Platform.OS === 'web') {
    // Development-only browser session persistence.
    // Production web auth should use a hardened strategy.
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(
        SESSION_KEY,
        serialized
      );
    }
    return;
  }

  await SecureStore.setItemAsync(
    SESSION_KEY,
    serialized
  );
}

export async function getStoredSession():
  Promise<AuthSession | null> {
  let stored: string | null = null;

  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      stored = window.sessionStorage.getItem(
        SESSION_KEY
      );
    }
  } else {
    stored = await SecureStore.getItemAsync(
      SESSION_KEY
    );
  }

  if (!stored) {
    return null;
  }

  try {
    const parsed: AuthSession = JSON.parse(stored);

    if (!parsed.accessToken || !parsed.role) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

export async function clearSession(): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(SESSION_KEY);
    }
    return;
  }

  await SecureStore.deleteItemAsync(SESSION_KEY);
}

export async function verifySession(
  accessToken: string
): Promise<boolean> {
  if (!API_BASE_URL) {
    return false;
  }

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/auth/me`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    return response.ok;
  } catch {
    return false;
  }
}

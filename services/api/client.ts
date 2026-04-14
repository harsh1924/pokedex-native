import Constants from 'expo-constants';

const extra = (Constants.expoConfig?.extra ?? {}) as Record<string, string | undefined>;

export const API_BASE_URL =
  extra.apiBaseUrl?.trim() ||
  process.env.EXPO_PUBLIC_API_BASE_URL?.trim() ||
  'https://pokeapi.co/api/v2';

export function buildUrl(path: string, query?: Record<string, string | number | undefined>) {
  const base = API_BASE_URL.endsWith('/') ? API_BASE_URL.slice(0, -1) : API_BASE_URL;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${base}${normalizedPath}`);

  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        url.searchParams.set(key, String(value));
      }
    });
  }

  return url.toString();
}

export async function apiGet<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T> {
  const response = await fetch(buildUrl(path, query));

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Request failed (${response.status}): ${body || 'Unknown error'}`);
  }

  return (await response.json()) as T;
}

const TOKEN_KEY = 'technotesgr_auth_token';

/** FastAPI Bearer token (progress sync). Better Auth sessions do not use this. */
export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY) ?? sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string, remember = true): void {
  try {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
  } catch {
    throw new Error('Unable to save the login session in browser storage.');
  }
}

// Ends a user's "Sign in with Apple" for this app. The key is only ever a Supabase secret.
const APPLE_CLIENT_ID = 'com.sdogantekin.rabbithole';
const APPLE_URL = 'https://appleid.apple.com';

function base64Url(data: Uint8Array | string): string {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data;
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

function requireSecret(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing secret ${name}`);
  return value;
}

// Apple expects a short-lived JWT, signed with the .p8 key, in place of a client secret.
async function createClientSecret(): Promise<string> {
  const pem = requireSecret('APPLE_PRIVATE_KEY');
  // The line breaks may arrive as a written "\n".
  const der = atob(pem.replaceAll('\\n', '').replace(/-----[^-]+-----|\s/g, ''));
  const key = await crypto.subtle.importKey(
    'pkcs8',
    Uint8Array.from(der, (char) => char.charCodeAt(0)),
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign'],
  );
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: 'ES256', kid: requireSecret('APPLE_KEY_ID') }));
  const payload = base64Url(
    JSON.stringify({
      iss: requireSecret('APPLE_TEAM_ID'),
      iat: now,
      exp: now + 300,
      aud: APPLE_URL,
      sub: APPLE_CLIENT_ID,
    }),
  );
  const signature = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    key,
    new TextEncoder().encode(`${header}.${payload}`),
  );
  return `${header}.${payload}.${base64Url(new Uint8Array(signature))}`;
}

async function post(path: string, params: Record<string, string>): Promise<Response> {
  const response = await fetch(`${APPLE_URL}${path}`, { method: 'POST', body: new URLSearchParams(params) });
  if (!response.ok) throw new Error(`Apple ${path} answered ${response.status}: ${await response.text()}`);
  return response;
}

/** Trades the one-time code from the app for a token and revokes it. `appleUserId` guards against another Apple account's code. */
export async function revokeAppleSignIn(authorizationCode: string, appleUserId: string): Promise<void> {
  const client = { client_id: APPLE_CLIENT_ID, client_secret: await createClientSecret() };
  const response = await post('/auth/token', { ...client, grant_type: 'authorization_code', code: authorizationCode });
  const { refresh_token, id_token } = await response.json();
  // Straight from Apple over HTTPS, so the signature needs no check.
  const { sub } = JSON.parse(atob(id_token.split('.')[1].replaceAll('-', '+').replaceAll('_', '/')));
  if (sub !== appleUserId) throw new Error('The code belongs to another Apple account');
  await post('/auth/revoke', { ...client, token: refresh_token, token_type_hint: 'refresh_token' });
}

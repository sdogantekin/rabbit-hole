import { GoogleSignin } from '@react-native-google-signin/google-signin';

import { supabase } from '@/lib/supabase/client';

// A guest's data lives under a real user_id (Postgres RLS and the profiles trigger treat
// anonymous users like any other), so it isn't lost — only local to this device until they
// link a Google account (linkGuestToGoogle below) or, on iOS, an Apple one (apple-auth.ts).
export async function signInAsGuest(): Promise<void> {
  const { error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
}

// GoogleSignin.configure({ webClientId }) is called once, at app startup (see
// app/_layout.tsx) — it's the WEB client id, not the Android one, since that's what makes
// the native SDK issue an ID token audienced correctly for Supabase's google provider to
// verify (see supabase/config.toml's auth.external.google comment).
export async function signInWithGoogle(): Promise<void> {
  await GoogleSignin.hasPlayServices();
  const response = await GoogleSignin.signIn();
  const idToken = response.data?.idToken;
  if (!idToken) throw new Error('Google sign-in did not return an ID token');
  const { error } = await supabase.auth.signInWithIdToken({ provider: 'google', token: idToken });
  if (error) throw error;
}

export type LinkResult = 'linked' | 'cancelled' | 'already-in-use';

// Attaches a Google account to the current guest. The user_id stays the same, so likes,
// streak, XP and badges carry over with nothing to migrate. If that Google account already
// has its own RabbitHole user, nothing changes: the two are deliberately not merged.
export async function linkGuestToGoogle(): Promise<LinkResult> {
  await GoogleSignin.hasPlayServices();
  const response = await GoogleSignin.signIn();
  if (response.type === 'cancelled') return 'cancelled';
  const idToken = response.data.idToken;
  if (!idToken) throw new Error('Google sign-in did not return an ID token');

  const { error } = await supabase.auth.linkIdentity({ provider: 'google', token: idToken });
  if (!error) return 'linked';

  // Still a guest: clear the Google session so the next try shows the account picker again.
  await signOutOfGoogle();
  if (error.code === 'identity_already_exists' || error.code === 'email_exists') return 'already-in-use';
  throw error;
}

// supabase.auth.signOut() only ends the Supabase session — the native Google SDK keeps its
// own separate session and, once it has one, silently re-signs the same account back in on
// the next signIn() call without showing the account picker. Clearing it here is what makes
// "log out, then choose a different Google account" actually work. Safe to call unconditionally:
// it's a no-op (resolves without throwing) when there's no active Google session to clear.
export async function signOutOfGoogle(): Promise<void> {
  try {
    await GoogleSignin.signOut();
  } catch {
    // Nothing to clear (not signed in via Google, or Play Services unavailable).
  }
}

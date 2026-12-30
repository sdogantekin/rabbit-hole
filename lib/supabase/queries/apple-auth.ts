import type { User } from '@supabase/supabase-js';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';

import { t } from '@/lib/localization';
import { supabase } from '@/lib/supabase/client';
import type { LinkResult } from '@/lib/supabase/queries/auth';

// Only used on iOS.

const RELAY_EMAIL_DOMAIN = '@privaterelay.appleid.com';
const NAME_MIN_LENGTH = 2;
const NAME_MAX_LENGTH = 24;

/** Null when the user closed Apple's sheet. */
async function requestCredential(options: AppleAuthentication.AppleAuthenticationSignInOptions) {
  try {
    return await AppleAuthentication.signInAsync(options);
  } catch (error) {
    if ((error as { code?: string }).code === 'ERR_REQUEST_CANCELED') return null;
    throw error;
  }
}

// Apple puts the hash of the nonce in the token and Supabase compares it with the nonce itself,
// so a stolen token is no use without it.
async function requestToken(requestedScopes: AppleAuthentication.AppleAuthenticationScope[]) {
  const nonce = Crypto.randomUUID();
  const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, nonce);
  const credential = await requestCredential({ requestedScopes, nonce: hashedNonce });
  if (!credential) return null;
  if (!credential.identityToken) throw new Error('Apple sign-in did not return an ID token');
  return { credential, token: credential.identityToken, nonce };
}

// New profiles are named after the email address. With a hidden address that is a random code, so
// those get the first name instead, which Apple gives only the first time, or a neutral one.
async function nameNewProfile(user: User, givenName: string | null | undefined) {
  const firstName = givenName?.trim().slice(0, NAME_MAX_LENGTH) ?? '';
  const isHidden = !user.email || user.email.endsWith(RELAY_EMAIL_DOMAIN);
  if (firstName.length < NAME_MIN_LENGTH && !isHidden) return;

  const automaticName = user.email ? user.email.split('@')[0] : 'Guest';
  const { error } = await supabase
    .from('profiles')
    .update({ display_name: firstName.length < NAME_MIN_LENGTH ? t('profile.defaultName') : firstName })
    .eq('id', user.id)
    // Never replace a name the user chose.
    .eq('display_name', automaticName);
  // The name can be changed in the profile, so this is no reason to fail the sign-in.
  if (error) console.warn('[auth] naming the profile failed', error);
}

/** False when the user closed Apple's sheet. */
export async function signInWithApple(): Promise<boolean> {
  const { FULL_NAME, EMAIL } = AppleAuthentication.AppleAuthenticationScope;
  const result = await requestToken([FULL_NAME, EMAIL]);
  if (!result) return false;
  const { data, error } = await supabase.auth.signInWithIdToken({
    provider: 'apple',
    token: result.token,
    nonce: result.nonce,
  });
  if (error) throw error;
  await nameNewProfile(data.user, result.credential.fullName?.givenName);
  return true;
}

// Same rules as linkGuestToGoogle: the user_id stays, and an Apple account that already has its
// own RabbitHole user changes nothing.
export async function linkGuestToApple(): Promise<LinkResult> {
  const result = await requestToken([AppleAuthentication.AppleAuthenticationScope.EMAIL]);
  if (!result) return 'cancelled';
  const { error } = await supabase.auth.linkIdentity({
    provider: 'apple',
    token: result.token,
    nonce: result.nonce,
  });
  if (!error) return 'linked';
  if (error.code === 'identity_already_exists' || error.code === 'email_exists') return 'already-in-use';
  throw error;
}

export function hasAppleAccount(user: User | undefined): boolean {
  return user?.app_metadata.providers?.includes('apple') ?? false;
}

/** The address to show in the profile. Undefined when Apple hides it. */
export function visibleEmail(user: User | undefined): string | undefined {
  return user?.email && !user.email.endsWith(RELAY_EMAIL_DOMAIN) ? user.email : undefined;
}

// Deleting an account also has to end its Apple sign-in, and for that the server needs a fresh
// code. Asking for one at that moment means no Apple token is ever stored.
/** Null when the user closed Apple's sheet. */
export async function requestAppleAuthorizationCode(): Promise<string | null> {
  const credential = await requestCredential({});
  if (!credential) return null;
  if (!credential.authorizationCode) throw new Error('Apple sign-in did not return an authorization code');
  return credential.authorizationCode;
}

import { useRouter } from 'expo-router';
import * as AppleAuthentication from 'expo-apple-authentication';
import { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';

import { Ionicons } from '@/constants/icons';
import { colors, fonts } from '@/constants/theme';
import { trackEvent } from '@/lib/analytics';
import { t } from '@/lib/localization';
import { usePostOnboardingHref, useOnboardingStore } from '@/lib/store/onboarding-store';
import { useReviewStore } from '@/lib/store/review-store';
import { supabase } from '@/lib/supabase/client';
import { signInWithApple } from '@/lib/supabase/queries/apple-auth';
import { signInAsGuest, signInWithGoogle } from '@/lib/supabase/queries/auth';
import { saveUserInterests } from '@/lib/supabase/queries/user-interests';

export default function Auth() {
  const router = useRouter();
  const selectedCategorySlugs = useOnboardingStore((state) => state.selectedCategorySlugs);
  const postOnboardingHref = usePostOnboardingHref();
  const resetOnboarding = useOnboardingStore((state) => state.reset);
  const [isGuestSubmitting, setIsGuestSubmitting] = useState(false);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);
  const [isAppleSubmitting, setIsAppleSubmitting] = useState(false);
  const [signInError, setSignInError] = useState<string | null>(null);

  // Shared by both the email-verified callback and the guest button: whichever way the
  // user ends up with a session, saving the pending interests and moving on is identical.
  const finishOnboarding = async () => {
    const { data } = await supabase.auth.getSession();
    const userId = data.session?.user.id;
    if (userId) {
      await saveUserInterests(userId, selectedCategorySlugs);
    }
    resetOnboarding();
    router.replace(postOnboardingHref);
  };

  const handleGuest = async () => {
    setIsGuestSubmitting(true);
    try {
      await signInAsGuest();
      trackEvent('login', { method: 'guest' });
      await finishOnboarding();
    } finally {
      setIsGuestSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setSignInError(null);
    setIsGoogleSubmitting(true);
    try {
      await signInWithGoogle();
      trackEvent('login', { method: 'google' });
      await finishOnboarding();
    } catch (err) {
      useReviewStore.getState().markError();
      setSignInError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsGoogleSubmitting(false);
    }
  };

  const handleApple = async () => {
    if (isAppleSubmitting) return;
    setSignInError(null);
    setIsAppleSubmitting(true);
    try {
      if (!(await signInWithApple())) return;
      trackEvent('login', { method: 'apple' });
      await finishOnboarding();
    } catch (err) {
      useReviewStore.getState().markError();
      setSignInError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsAppleSubmitting(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.appBackground, paddingTop: 64 }}>
      <Text
        style={{ fontFamily: fonts.serif, fontSize: 22, color: colors.ink, marginBottom: 6, paddingHorizontal: 24 }}
      >
        {t('onboarding.auth.title')}
      </Text>
      <Text
        style={{ fontFamily: fonts.sans, fontSize: 14, color: colors.inkSecondary, marginBottom: 24, paddingHorizontal: 24 }}
      >
        {t('onboarding.auth.body')}
      </Text>
      <View style={{ paddingHorizontal: 24, marginTop: 8 }}>
        {/* Apple's own button, as its rules ask. Same size and corners as the Google one below. */}
        {Platform.OS === 'ios' ? (
          <AppleAuthentication.AppleAuthenticationButton
            buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
            buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE_OUTLINE}
            cornerRadius={16}
            onPress={handleApple}
            style={{ height: 53, marginBottom: 12, opacity: isAppleSubmitting ? 0.6 : 1 }}
          />
        ) : null}
        <Pressable
          onPress={handleGoogle}
          disabled={isGoogleSubmitting}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            borderRadius: 16,
            borderWidth: 1.5,
            borderColor: colors.border,
            paddingVertical: 16,
            marginBottom: 12,
            // As prominent as Apple's button.
            ...(Platform.OS === 'ios' && { borderWidth: 1, borderColor: '#000', backgroundColor: '#fff' }),
          }}
        >
          <Ionicons name="logo-google" size={18} color={colors.ink} />
          <Text style={{ fontFamily: fonts.sansSemiBold, fontSize: 15, color: colors.ink }}>
            {isGoogleSubmitting ? '…' : t('onboarding.auth.googleCta')}
          </Text>
        </Pressable>
        {signInError ? (
          <Text style={{ fontFamily: fonts.sans, fontSize: 13, color: colors.negativeBorder, marginBottom: 12 }}>
            {signInError}
          </Text>
        ) : null}
        <Pressable
          onPress={handleGuest}
          disabled={isGuestSubmitting}
          style={{
            alignItems: 'center',
            borderRadius: 16,
            borderWidth: 1.5,
            borderColor: colors.border,
            paddingVertical: 16,
          }}
        >
          <Text style={{ fontFamily: fonts.sansSemiBold, fontSize: 15, color: colors.ink }}>
            {isGuestSubmitting ? '…' : t('onboarding.auth.guestCta')}
          </Text>
        </Pressable>
        <Text
          style={{ fontFamily: fonts.sans, fontSize: 12, color: colors.inkFaint, textAlign: 'center', marginTop: 12 }}
        >
          {t(Platform.OS === 'ios' ? 'onboarding.auth.guestDisclaimerIos' : 'onboarding.auth.guestDisclaimer')}
        </Text>
      </View>
    </View>
  );
}

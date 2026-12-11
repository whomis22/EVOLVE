import * as AppleAuthentication from 'expo-apple-authentication';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

export type AppleResult = { user: string; name: string; email: string | null };

/** Sign in with Apple (the person's iCloud / Apple ID). Only on iPhone and iPad. */
export function useAppleSignIn() {
  const [available, setAvailable] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    AppleAuthentication.isAvailableAsync().then(setAvailable).catch(() => setAvailable(false));
  }, []);

  const signIn = async (): Promise<AppleResult | null> => {
    setError(null);
    try {
      const cred = await AppleAuthentication.signInAsync({
        requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL],
      });
      // Apple only sends the name and email the very first time someone signs in to the app.
      const name = cred.fullName ? AppleAuthentication.formatFullName(cred.fullName).trim() : '';
      return { user: cred.user, name, email: cred.email ?? null };
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code !== 'ERR_REQUEST_CANCELED') setError('Sign in with Apple did not finish. Try again or use your email.');
      return null;
    }
  };

  return { available, error, signIn };
}

import {
  getAuth,
  GoogleAuthProvider,
  signInWithCredential,
  signOut,
} from '@react-native-firebase/auth';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { carebandApi } from '../api/carebandApi';
import { tokenStorage } from '../api/tokenStorage';
import { UserProfile } from '../../types/models';

export function configureGoogleSignIn(webClientId?: string): void {
  GoogleSignin.configure({
    webClientId:
      webClientId ||
      '77270038453-9287mrpso51ir6qpo9qcpr1camc5gn1e.apps.googleusercontent.com',
  });
}

export async function signInWithGoogle(): Promise<{
  user: UserProfile;
  isDemo: boolean;
}> {
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const signInResult = await GoogleSignin.signIn();
  const googleIdToken = signInResult.data?.idToken;

  if (!googleIdToken) {
    throw new Error('Google Sign-In did not return an ID token');
  }

  const firebaseAuth = getAuth();
  const credential = GoogleAuthProvider.credential(googleIdToken);
  const firebaseUserCred = await signInWithCredential(firebaseAuth, credential);
  const firebaseIdToken = await firebaseUserCred.user.getIdToken();

  const authResult = await carebandApi.loginWithGoogle(firebaseIdToken);
  await tokenStorage.setTokens(
    authResult.accessToken,
    authResult.refreshToken,
  );

  return {
    user: {
      ...authResult.user,
      avatarUrl:
        authResult.user.avatarUrl || signInResult.data?.user?.photo || null,
    },
    isDemo: false,
  };
}

export async function signInDemoFallback(): Promise<UserProfile> {
  const demoUser: UserProfile = {
    id: 'demo-user-001',
    firebaseUid: 'demo-firebase-uid',
    email: 'alex.kumar@careband.demo',
    name: 'Alex Kumar',
    phone: '+91 98765 43210',
    activeBandCode: '43721',
  };
  await tokenStorage.setTokens('demo-access-token', 'demo-refresh-token');
  return demoUser;
}

export async function signOutGoogle(): Promise<void> {
  const refresh = await tokenStorage.getRefreshToken();
  try {
    await carebandApi.logout(refresh || undefined);
  } catch {
    // Ignore network failures during logout
  }
  try {
    await GoogleSignin.signOut();
    await signOut(getAuth());
  } catch {
    // Ignore if signed in via demo mode
  }
  await tokenStorage.clearTokens();
}

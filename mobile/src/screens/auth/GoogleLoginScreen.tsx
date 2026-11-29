import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  CareBandLogo,
  ScreenContainer,
  SmartBandIllustration,
} from '../../components';
import { cardShadow, colors, spacing } from '../../theme';
import { RootStackParamList } from '../../types/navigation';
import {
  configureGoogleSignIn,
  signInDemoFallback,
  signInWithGoogle,
} from '../../services/auth/googleAuth';
import { useAppContext } from '../../store/AppContext';

type Props = NativeStackScreenProps<RootStackParamList, 'GoogleLogin'>;

export const GoogleLoginScreen: React.FC<Props> = ({ navigation }) => {
  const { setSessionUser } = useAppContext();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    configureGoogleSignIn();
  }, []);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    try {
      const { user, isDemo } = await signInWithGoogle();
      setSessionUser(user, isDemo);
      navigation.replace('Welcome');
    } catch (err: any) {
      const errMsg =
        err?.response?.data?.error?.message ||
        err?.message ||
        String(err || 'Unknown error');
      console.error('Google Sign-In failed:', err);
      Alert.alert(
        'Google Sign-In Unavailable',
        `Error: ${errMsg}\n\nContinue with Demo Sign-In?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Use Demo Sign-In',
            onPress: async () => {
              const demoUser = await signInDemoFallback();
              setSessionUser(demoUser, true);
              navigation.replace('Welcome');
            },
          },
        ],
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer backgroundColor={colors.white}>
      <View style={styles.container}>
        <View style={styles.topSection}>
          <CareBandLogo size={68} />
          <Text style={styles.brandTitle}>CareBand</Text>
          <Text style={styles.subtitle}>
            Smart Health Monitoring{'\n'}&amp; Emergency Response
          </Text>
        </View>

        <View style={styles.illustrationWrap}>
          <SmartBandIllustration size={185} />
        </View>

        <View style={styles.bottomSection}>
          <TouchableOpacity
            style={styles.googleButton}
            onPress={handleGoogleSignIn}
            disabled={loading}
            activeOpacity={0.85}>
            {loading ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <>
                <View style={styles.googleIconCircle}>
                  <Text style={styles.googleG}>G</Text>
                </View>
                <Text style={styles.googleText}>Continue with Google</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
    paddingVertical: spacing.xxl,
  },
  topSection: {
    alignItems: 'center',
    marginTop: spacing.xl,
  },
  brandTitle: {
    fontSize: 30,
    fontWeight: '800',
    color: colors.textMain,
    marginTop: spacing.md,
  },
  subtitle: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xs + 2,
    lineHeight: 22,
  },
  illustrationWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomSection: {
    paddingBottom: spacing.md,
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 54,
    borderRadius: 14,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    ...cardShadow,
  },
  googleIconCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#F2F5F4',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  googleG: {
    fontSize: 15,
    fontWeight: '800',
    color: '#4285F4',
  },
  googleText: {
    fontSize: 15.5,
    fontWeight: '600',
    color: colors.textMain,
  },
});

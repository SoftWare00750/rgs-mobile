import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Image, Text, View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';

export const SPLASH_BG = '#FAFAFA';

/**
 * Full-screen loading view shown while the app starts and restores the saved session.
 * It uses the same logo and background colour as the native splash screen, so the hand-off
 * from the native splash to this screen is seamless. The native splash is dismissed the moment
 * this view has been laid out.
 */
export function BrandedLoading() {
  const pulse = useRef(new Animated.Value(0)).current;
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    );
    loop.start();
    // The backend is on a free-tier host that can take a while to wake up – tell the user why they are waiting.
    const t = setTimeout(() => setSlow(true), 6000);
    return () => { loop.stop(); clearTimeout(t); };
  }, [pulse]);

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] });

  return (
    <View
      style={{ flex: 1, backgroundColor: SPLASH_BG, alignItems: 'center', justifyContent: 'center', padding: 32 }}
      onLayout={() => { SplashScreen.hideAsync().catch(() => {}); }}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <Image source={require('../../assets/logo.png')} style={{ width: 150, height: 150 }} resizeMode="contain" accessibilityLabel="RGS logo" />
      </Animated.View>
      <Text style={{ marginTop: 20, fontSize: 20, fontWeight: '800', color: '#0f172a' }}>Result Generation System</Text>
      <ActivityIndicator style={{ marginTop: 28 }} color="#0f172a" />
      {slow ? (
        <Text style={{ marginTop: 16, textAlign: 'center', fontSize: 13, lineHeight: 19, color: '#64748b', maxWidth: 280 }}>
          Connecting to the server… this can take up to a minute the first time.
        </Text>
      ) : null}
    </View>
  );
}

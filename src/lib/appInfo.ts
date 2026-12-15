import Constants from 'expo-constants';
import { Platform } from 'react-native';

export const APP_VERSION: string = Constants.expoConfig?.version || '0.0.0';
export const APP_PLATFORM = Platform.OS === 'ios' ? 'ios' : 'android';

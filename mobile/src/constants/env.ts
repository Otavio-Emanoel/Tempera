import { Platform } from 'react-native';

export type DataSourceType = 'api' | 'mock';

export const PRODUCTION_API_URL = 'https://api.otavio-emanoel.me/api';

// Origem de dados: API real como padrão (usar mock somente quando explicitamente configurado)
const configuredDataSource = process.env.EXPO_PUBLIC_DATA_SOURCE as DataSourceType | undefined;

export const DATA_SOURCE: DataSourceType = configuredDataSource === 'mock' ? 'mock' : 'api';

// Em builds release (!__DEV__), sempre aponta para a VPS quando EXPO_PUBLIC_API_URL não estiver definida
const getDefaultApiUrl = () => {
  const isDevRuntime = typeof __DEV__ !== 'undefined' && __DEV__;
  if (!isDevRuntime) {
    return PRODUCTION_API_URL;
  }
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:3333/api';
  }
  return 'http://localhost:3333/api';
};

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL?.trim() || getDefaultApiUrl();

export const isMockMode = (): boolean => DATA_SOURCE === 'mock';
export const isApiMode = (): boolean => DATA_SOURCE === 'api';

import { Platform } from 'react-native';

export type DataSourceType = 'api' | 'mock';

// Origem de dados: API real como padrão (usar mock somente quando explicitamente configurado)
const configuredDataSource = process.env.EXPO_PUBLIC_DATA_SOURCE as DataSourceType | undefined;

export const DATA_SOURCE: DataSourceType = configuredDataSource === 'mock' ? 'mock' : 'api';

// Determina a URL base da API dependendo da plataforma (Android Emulator usa 10.0.2.2, Web/iOS usa localhost)
const getDefaultApiUrl = () => {
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:3333/api';
  }
  return 'http://localhost:3333/api';
};

export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || getDefaultApiUrl();

export const isMockMode = (): boolean => DATA_SOURCE === 'mock';
export const isApiMode = (): boolean => DATA_SOURCE === 'api';

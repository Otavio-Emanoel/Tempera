import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import { DATA_SOURCE } from '../constants/env';
import api, { subscribeApiConnectivity } from '../services/api';

export type OfflineReason = 'no-internet' | 'server-unreachable' | null;

interface NetworkContextData {
  isConnected: boolean;
  isApiReachable: boolean;
  hasConnectionIssue: boolean;
  offlineReason: OfflineReason;
  isChecking: boolean;
  retryConnection: () => Promise<boolean>;
}

const NetworkContext = createContext<NetworkContextData>({
  isConnected: true,
  isApiReachable: true,
  hasConnectionIssue: false,
  offlineReason: null,
  isChecking: false,
  retryConnection: async () => true,
});

function isDeviceOnlineFromNetInfo(state: NetInfoState): boolean {
  if (state.isConnected === false) return false;
  if (state.isInternetReachable === false) return false;
  return true;
}

export const NetworkProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [isConnected, setIsConnected] = useState(true);
  const [isApiReachable, setIsApiReachable] = useState(true);
  const [isChecking, setIsChecking] = useState(false);

  const mountedRef = useRef(true);
  const isConnectedRef = useRef(true);
  const inFlightCheckRef = useRef<Promise<boolean> | null>(null);

  const retryConnection = useCallback(async (): Promise<boolean> => {
    if (DATA_SOURCE === 'mock') {
      if (mountedRef.current) {
        setIsConnected(true);
        setIsApiReachable(true);
      }
      return true;
    }

    if (inFlightCheckRef.current) {
      return inFlightCheckRef.current;
    }

    const promise = (async () => {
      if (mountedRef.current) setIsChecking(true);
      try {
        const netState = await NetInfo.fetch().catch(() => null);
        const deviceOnline = netState ? isDeviceOnlineFromNetInfo(netState) : true;
        isConnectedRef.current = deviceOnline;

        if (!deviceOnline) {
          if (mountedRef.current) {
            setIsConnected(false);
            setIsApiReachable(false);
          }
          return false;
        }

        if (mountedRef.current) {
          setIsConnected(true);
        }

        await api.health.check(5000);
        if (mountedRef.current) {
          setIsApiReachable(true);
        }
        return true;
      } catch {
        if (mountedRef.current) {
          setIsApiReachable(false);
        }
        return false;
      } finally {
        if (mountedRef.current) setIsChecking(false);
        inFlightCheckRef.current = null;
      }
    })();

    inFlightCheckRef.current = promise;
    return promise;
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    const unsubscribeNetInfo = NetInfo.addEventListener((state) => {
      const nextOnline = isDeviceOnlineFromNetInfo(state);
      const wasOnline = isConnectedRef.current;
      isConnectedRef.current = nextOnline;

      if (!mountedRef.current) return;
      setIsConnected(nextOnline);

      if (!nextOnline) {
        setIsApiReachable(false);
      } else if (!wasOnline) {
        void retryConnection();
      }
    });

    const unsubscribeApi = subscribeApiConnectivity((reachable) => {
      if (!mountedRef.current) return;
      if (reachable) {
        setIsConnected(true);
        setIsApiReachable(true);
      } else {
        setIsApiReachable(false);
        void NetInfo.fetch()
          .then((netState) => {
            if (!mountedRef.current) return;
            const online = isDeviceOnlineFromNetInfo(netState);
            isConnectedRef.current = online;
            setIsConnected(online);
          })
          .catch(() => {});
      }
    });

    const handleAppState = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        void retryConnection();
      }
    };
    const appStateSub = AppState.addEventListener('change', handleAppState);

    void retryConnection();

    return () => {
      mountedRef.current = false;
      unsubscribeNetInfo();
      unsubscribeApi();
      appStateSub.remove();
    };
  }, [retryConnection]);

  const hasConnectionIssue = !isConnected || !isApiReachable;
  const offlineReason: OfflineReason = !isConnected
    ? 'no-internet'
    : !isApiReachable
    ? 'server-unreachable'
    : null;

  const value = useMemo(
    () => ({
      isConnected,
      isApiReachable,
      hasConnectionIssue,
      offlineReason,
      isChecking,
      retryConnection,
    }),
    [
      isConnected,
      isApiReachable,
      hasConnectionIssue,
      offlineReason,
      isChecking,
      retryConnection,
    ]
  );

  return (
    <NetworkContext.Provider value={value}>{children}</NetworkContext.Provider>
  );
};

export function useNetwork(): NetworkContextData {
  return useContext(NetworkContext);
}

import { STELLAR_CONFIG } from "./stellar";

export interface NetworkConfig {
  network: string;
  networkUrl: string;
}

export const getNetworkDetails = (): NetworkConfig => {
  return {
    network: STELLAR_CONFIG.networkPassphrase,
    networkUrl: STELLAR_CONFIG.rpcUrl,
  };
};

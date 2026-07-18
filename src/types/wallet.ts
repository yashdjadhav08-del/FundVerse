export interface WalletState {
  walletAddress: string | null;
  walletBalance: number | null;
  walletName: string | null;
  network: string | null;
  isConnected: boolean;
}

export type WalletType = "Freighter" | "Albedo" | "LOBSTR" | "xBull";

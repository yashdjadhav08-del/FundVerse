import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { WalletService } from "../services/wallet";
import { StellarService } from "../services/stellar";

interface WalletContextType {
  walletAddress: string | null;
  walletBalance: number | null;
  walletName: string | null;
  isConnected: boolean;
  isConnecting: boolean;
  connect: () => Promise<string | null>;
  disconnect: () => Promise<void>;
  refreshBalance: () => Promise<void>;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export const WalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [walletName, setWalletName] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState<boolean>(false);

  const refreshBalance = useCallback(async () => {
    if (!walletAddress) return;
    const balance = await StellarService.getAccountBalance(walletAddress);
    setWalletBalance(balance);
  }, [walletAddress]);

  // Connects via StellarWalletsKit modal
  const connect = useCallback(async (): Promise<string | null> => {
    setIsConnecting(true);
    try {
      const { address } = await WalletService.connect();
      if (address) {
        setWalletAddress(address);
        localStorage.setItem("fundverse_connected_address", address);
        
        // Fetch balance
        const balance = await StellarService.getAccountBalance(address);
        setWalletBalance(balance);

        // Get selected wallet id/name
        const id = localStorage.getItem("fundverse_selected_wallet") || "Freighter";
        setWalletName(id);
        
        return address;
      }
    } catch (error) {
      console.error("Wallet connection failed:", error);
    } finally {
      setIsConnecting(false);
    }
    return null;
  }, []);

  // Disconnects active wallet
  const disconnect = useCallback(async () => {
    try {
      await WalletService.disconnect();
    } catch (e) {
      console.warn("Wallet kit disconnect failed:", e);
    }
    setWalletAddress(null);
    setWalletBalance(null);
    setWalletName(null);
    localStorage.removeItem("fundverse_connected_address");
    localStorage.removeItem("fundverse_selected_wallet");
  }, []);

  // Auto-reconnect on load if user was previously connected
  useEffect(() => {
    const savedAddress = localStorage.getItem("fundverse_connected_address");
    if (savedAddress) {
      // Setup the wallet kit configuration
      WalletService.init();
      
      // Attempt silent address retrieval
      WalletService.getAddress()
        .then(async (address) => {
          if (address && address === savedAddress) {
            setWalletAddress(address);
            const balance = await StellarService.getAccountBalance(address);
            setWalletBalance(balance);
            const id = localStorage.getItem("fundverse_selected_wallet") || "Freighter";
            setWalletName(id);
          } else {
            // Address changed or locked
            disconnect();
          }
        })
        .catch(() => {
          // If silent check fails, we don't force disconnect yet, but clear connection
          disconnect();
        });
    }
  }, [disconnect]);

  // Live balance polling — refreshes every 8 seconds while wallet is connected
  useEffect(() => {
    if (!walletAddress) return;
    const intervalId = setInterval(() => {
      StellarService.getAccountBalance(walletAddress).then((balance) => {
        setWalletBalance(balance);
      }).catch(() => {/* silently ignore transient errors */});
    }, 8000);
    return () => clearInterval(intervalId);
  }, [walletAddress]);

  // Subscribe to kit state updates (e.g. account shifts or network shifts)
  useEffect(() => {
    WalletService.init();
    
    const unsubscribeState = WalletService.onStateChange(async (address, _) => {
      if (address) {
        setWalletAddress(address);
        localStorage.setItem("fundverse_connected_address", address);
        const balance = await StellarService.getAccountBalance(address);
        setWalletBalance(balance);
      } else {
        setWalletAddress(null);
        setWalletBalance(null);
      }
    });

    const unsubscribeDisconnect = WalletService.onDisconnect(() => {
      setWalletAddress(null);
      setWalletBalance(null);
      setWalletName(null);
      localStorage.removeItem("fundverse_connected_address");
      localStorage.removeItem("fundverse_selected_wallet");
    });

    const unsubscribeSelected = WalletService.onWalletSelected((walletId) => {
      if (walletId) {
        setWalletName(walletId);
        localStorage.setItem("fundverse_selected_wallet", walletId);
      }
    });

    return () => {
      unsubscribeState();
      unsubscribeDisconnect();
      unsubscribeSelected();
    };
  }, []);

  return (
    <WalletContext.Provider
      value={{
        walletAddress,
        walletBalance,
        walletName,
        isConnected: !!walletAddress,
        isConnecting,
        connect,
        disconnect,
        refreshBalance,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
};

export const useWallet = () => {
  const context = useContext(WalletContext);
  if (context === undefined) {
    throw new Error("useWallet must be used within a WalletProvider");
  }
  return context;
};

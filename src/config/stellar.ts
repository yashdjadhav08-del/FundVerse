const metaEnv = (import.meta as any).env || {};

export const STELLAR_CONFIG = {
  network: (metaEnv.VITE_NETWORK || "TESTNET") as "TESTNET" | "PUBLIC",
  contractId: metaEnv.VITE_CONTRACT_ID || "CDXRHK37VRIOAXAGNNXPYOI5OWKGCOD6XCLWMK2HDERJ7U6DRYG4KUZT",
  nativeTokenAddress: metaEnv.VITE_NATIVE_TOKEN || "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
  rpcUrl: metaEnv.VITE_RPC_URL || "https://soroban-testnet.stellar.org",
  horizonUrl: metaEnv.VITE_HORIZON_URL || "https://horizon-testnet.stellar.org",
  networkPassphrase: (metaEnv.VITE_NETWORK || "TESTNET") === "PUBLIC" 
    ? "Public Global Stellar Network ; October 2015"
    : "Test SDF Network ; September 2015",
};

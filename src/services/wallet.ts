import { StellarWalletsKit } from "@creit.tech/stellar-wallets-kit/sdk";
import { defaultModules } from "@creit.tech/stellar-wallets-kit/modules/utils";
import { Networks, KitEventType } from "@creit.tech/stellar-wallets-kit/types";
import { STELLAR_CONFIG } from "../config/stellar";

export class WalletService {
  private static isInitialized = false;

  public static init() {
    if (this.isInitialized) return;
    
    const kitNetwork = STELLAR_CONFIG.network === "PUBLIC" 
      ? Networks.PUBLIC 
      : Networks.TESTNET;

    StellarWalletsKit.init({
      modules: defaultModules(),
      network: kitNetwork,
    });
    this.isInitialized = true;
  }

  public static async connect(): Promise<{ address: string }> {
    this.init();
    return await StellarWalletsKit.authModal();
  }

  public static async disconnect(): Promise<void> {
    this.init();
    await StellarWalletsKit.disconnect();
  }

  public static async getAddress(): Promise<string> {
    this.init();
    const { address } = await StellarWalletsKit.getAddress();
    return address;
  }

  public static async signTransaction(xdr: string, address: string): Promise<string> {
    this.init();
    const { signedTxXdr } = await StellarWalletsKit.signTransaction(xdr, {
      networkPassphrase: STELLAR_CONFIG.networkPassphrase,
      address,
    });
    return signedTxXdr;
  }

  public static onStateChange(callback: (address: string | undefined, networkPassphrase: string) => void) {
    this.init();
    return StellarWalletsKit.on(KitEventType.STATE_UPDATED, (event) => {
      callback(event.payload.address, event.payload.networkPassphrase);
    });
  }

  public static onDisconnect(callback: () => void) {
    this.init();
    return StellarWalletsKit.on(KitEventType.DISCONNECT, () => {
      callback();
    });
  }

  public static onWalletSelected(callback: (walletId: string | undefined) => void) {
    this.init();
    return StellarWalletsKit.on(KitEventType.WALLET_SELECTED, (event) => {
      callback(event.payload.id);
    });
  }
}

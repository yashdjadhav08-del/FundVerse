import { Horizon } from "@stellar/stellar-sdk";
import { STELLAR_CONFIG } from "../config/stellar";

const server = new Horizon.Server(STELLAR_CONFIG.horizonUrl);

export class StellarService {
  /**
   * Fetches the native XLM balance of the given account.
   * If the account is unfunded or not found, it returns 0.
   */
  public static async getAccountBalance(address: string): Promise<number> {
    try {
      const account = await server.loadAccount(address);
      const balance = account.balances.find((b) => b.asset_type === "native");
      return balance ? parseFloat(balance.balance) : 0;
    } catch (error) {
      console.warn("Error loading account, returning 0 balance:", error);
      return 0;
    }
  }

  /**
   * Verifies if the account is funded on the current network.
   */
  public static async isAccountFunded(address: string): Promise<boolean> {
    try {
      await server.loadAccount(address);
      return true;
    } catch (_) {
      return false;
    }
  }

  /**
   * Funds the given address on Testnet using Friendbot.
   */
  public static async fundWithFriendbot(address: string): Promise<boolean> {
    try {
      const response = await fetch(`https://friendbot.stellar.org/?addr=${address}`);
      return response.ok;
    } catch (error) {
      console.error("Friendbot funding failed:", error);
      return false;
    }
  }
}

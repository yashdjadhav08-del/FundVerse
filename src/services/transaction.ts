import { 
  rpc, 
  Transaction, 
  TransactionBuilder, 
  Horizon,
  xdr,
  Account,
  BASE_FEE,
  TimeoutInfinite
} from "@stellar/stellar-sdk";
import { STELLAR_CONFIG } from "../config/stellar";
import { WalletService } from "./wallet";
import { TransactionProgress, TransactionStatus } from "../types/transaction";

const rpcServer = new rpc.Server(STELLAR_CONFIG.rpcUrl);
const horizonServer = new Horizon.Server(STELLAR_CONFIG.horizonUrl);

export class TransactionService {
  /**
   * Helper to load the source account's sequence number.
   * Checks RPC first (recommended for Soroban) and falls back to Horizon.
   */
  private static async getSourceAccount(address: string): Promise<Account> {
    try {
      // RPC getAccount returns a Promise<Account> directly in stellar-sdk v16
      return await rpcServer.getAccount(address);
    } catch (_) {
      // Fallback to Horizon Server
      const accountInfo = await horizonServer.loadAccount(address);
      return new Account(address, accountInfo.sequenceNumber());
    }
  }

  /**
   * Builds, simulates, signs, submits, and waits for a transaction on Stellar Testnet.
   * Provides live updates to the UI via the `onProgress` callback.
   */
  public static async executeContractCall(
    sourceAddress: string,
    operation: xdr.Operation,
    onProgress: (progress: TransactionProgress) => void,
    verify?: () => Promise<boolean>
  ): Promise<rpc.Api.GetTransactionResponse> {
    const updateProgress = (status: TransactionStatus, message: string, error?: string, txHash?: string) => {
      onProgress({ status, message, error, txHash });
    };

    try {
      // 1. Preparing Transaction
      updateProgress("PREPARING", "Preparing transaction, fetching account sequence...");
      const sourceAccount = await this.getSourceAccount(sourceAddress);

      const tx = new TransactionBuilder(sourceAccount, {
        fee: BASE_FEE,
        networkPassphrase: STELLAR_CONFIG.networkPassphrase,
      })
        .addOperation(operation)
        .setTimeout(TimeoutInfinite)
        .build();

      // 2. Simulating Transaction (estimates Soroban resource fees and footprint)
      updateProgress("PREPARING", "Simulating transaction on-chain for Soroban resources...");
      const simResponse = await rpcServer.simulateTransaction(tx);
      
      if (rpc.Api.isSimulationError(simResponse)) {
        throw new Error(`Simulation failed: ${simResponse.error}`);
      }

      // Prepare transaction with simulation results (incorporates resource fee & footprint)
      // assembleTransaction returns a TransactionBuilder — must call .build() to get a Transaction
      const preparedTx = rpc.assembleTransaction(tx, simResponse).build();

      // 3. Waiting for Wallet Signature
      updateProgress("WAITING_SIGNATURE", "Awaiting signature from your wallet...");
      const preparedXdr = preparedTx.toXDR();

      // 4. Signing
      updateProgress("SIGNING", "Signing transaction payload...");
      const signedXdr = await WalletService.signTransaction(preparedXdr, sourceAddress);
      const signedTx = TransactionBuilder.fromXDR(signedXdr, STELLAR_CONFIG.networkPassphrase) as Transaction;

      // 5. Submitting
      updateProgress("SUBMITTING", "Submitting transaction to Stellar network...");
      const submitResponse = await rpcServer.sendTransaction(signedTx);

      if (submitResponse.status === "ERROR") {
        throw new Error(`Submission failed: ${JSON.stringify((submitResponse as any).errorResultXdr)}`);
      }

      const txHash = submitResponse.hash;
      updateProgress("PENDING", "Waiting for ledger close...", undefined, txHash);

      // 6. Pending / Polling
      // Stellar RPC lifecycle after sendTransaction:
      //   PENDING   → tx is in mempool, not yet in a ledger
      //   NOT_FOUND → tx submitted but not yet ingested by the RPC node (normal, keep polling)
      //   SUCCESS   → confirmed on-chain
      //   FAILED    → rejected on-chain
      let getTxResponse: rpc.Api.GetTransactionResponse | null = null;
      const MAX_POLLS = 20; // 20 × 2s = 40 seconds max
      let polls = 0;

      while (polls < MAX_POLLS) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        getTxResponse = await rpcServer.getTransaction(txHash);
        polls++;

        if (getTxResponse.status === "SUCCESS") {
          break;
        }
        if (getTxResponse.status === "FAILED") {
          throw new Error("Transaction was rejected or failed on-chain.");
        }
        // NOT_FOUND and PENDING → keep polling
      }

      // Check final status
      if (getTxResponse && getTxResponse.status === "SUCCESS") {
        if (verify) {
          updateProgress("PENDING", "Verifying on-chain state synchronization...", undefined, txHash);
          let verified = false;
          let verifyPolls = 0;
          const MAX_VERIFY_POLLS = 30; // 30 * 1.5s = 45 seconds max
          while (verifyPolls < MAX_VERIFY_POLLS) {
            try {
              await new Promise((resolve) => setTimeout(resolve, 1500));
              const ok = await verify();
              if (ok) {
                verified = true;
                break;
              }
            } catch (err) {
              console.warn("Verification check failed, retrying...", err);
            }
            verifyPolls++;
          }
          if (!verified) {
            throw new Error("Transaction succeeded, but on-chain state verification timed out. Please refresh the page manually.");
          }
        }

        updateProgress("SUCCESS", "Transaction executed successfully!", undefined, txHash);
        return getTxResponse;
      } else {
        throw new Error("Transaction timed out waiting for ledger confirmation. Check Stellar Explorer for status.");
      }

    } catch (error: any) {
      console.error("Transaction execution failed:", error);
      const errorMessage = error.message || "An unexpected error occurred during execution.";
      updateProgress("FAILED", "Transaction failed", errorMessage);
      throw error;
    }
  }
}

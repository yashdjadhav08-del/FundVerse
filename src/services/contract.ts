import { 
  Operation, 
  TransactionBuilder, 
  Account, 
  Address, 
  nativeToScVal, 
  scValToNative, 
  rpc, 
  TimeoutInfinite 
} from "@stellar/stellar-sdk";
import { STELLAR_CONFIG } from "../config/stellar";
import { TransactionService } from "./transaction";
import { Campaign, CreateCampaignInput } from "../types/campaign";
import { TransactionProgress } from "../types/transaction";
import { stroopsToXlm, xlmToStroops } from "../utils/formatAmount";

const rpcServer = new rpc.Server(STELLAR_CONFIG.rpcUrl);

export class ContractService {
  /**
   * Parse a raw Campaign object returned from the Soroban contract.
   */
  private static parseCampaign(raw: any): Campaign {
    return {
      id: Number(raw.id),
      owner: raw.owner.toString(),
      title: raw.title.toString(),
      description: raw.description.toString(),
      category: raw.category.toString(),
      goal: stroopsToXlm(raw.goal),
      deadline: Number(raw.deadline),
      imageUrl: raw.image_url.toString(),
      raised: stroopsToXlm(raw.raised),
      closed: !!raw.closed,
    };
  }

  /**
   * Creates a new campaign by executing the contract transaction on Stellar.
   */
  public static async createCampaign(
    ownerAddress: string,
    input: CreateCampaignInput,
    onProgress: (progress: TransactionProgress) => void
  ): Promise<void> {
    const op = Operation.invokeContractFunction({
      contract: STELLAR_CONFIG.contractId,
      function: "create_campaign",
      args: [
        Address.fromString(ownerAddress).toScVal(),
        nativeToScVal(input.title),
        nativeToScVal(input.description),
        nativeToScVal(input.category),
        nativeToScVal(xlmToStroops(input.goal), { type: "i128" }),
        nativeToScVal(input.deadline, { type: "u64" }),
        nativeToScVal(input.imageUrl),
      ],
    });

    await TransactionService.executeContractCall(ownerAddress, op, onProgress);
  }

  /**
   * Donates XLM to a campaign.
   */
  public static async donate(
    donorAddress: string,
    campaignId: number,
    amountXlm: number,
    onProgress: (progress: TransactionProgress) => void
  ): Promise<void> {
    const op = Operation.invokeContractFunction({
      contract: STELLAR_CONFIG.contractId,
      function: "donate",
      args: [
        Address.fromString(donorAddress).toScVal(),
        nativeToScVal(campaignId, { type: "u32" }),
        nativeToScVal(xlmToStroops(amountXlm), { type: "i128" }),
      ],
    });

    await TransactionService.executeContractCall(donorAddress, op, onProgress);
  }

  /**
   * Withdraws campaign raised funds. Only the owner can withdraw.
   */
  public static async withdraw(
    ownerAddress: string,
    campaignId: number,
    onProgress: (progress: TransactionProgress) => void
  ): Promise<void> {
    const op = Operation.invokeContractFunction({
      contract: STELLAR_CONFIG.contractId,
      function: "withdraw",
      args: [
        Address.fromString(ownerAddress).toScVal(),
        nativeToScVal(campaignId, { type: "u32" }),
      ],
    });

    await TransactionService.executeContractCall(ownerAddress, op, onProgress);
  }

  /**
   * Closes the campaign manually. Only the owner can close.
   */
  public static async closeCampaign(
    ownerAddress: string,
    campaignId: number,
    onProgress: (progress: TransactionProgress) => void
  ): Promise<void> {
    const op = Operation.invokeContractFunction({
      contract: STELLAR_CONFIG.contractId,
      function: "close_campaign",
      args: [
        Address.fromString(ownerAddress).toScVal(),
        nativeToScVal(campaignId, { type: "u32" }),
      ],
    });

    await TransactionService.executeContractCall(ownerAddress, op, onProgress);
  }

  /**
   * Fetches single campaign details using simulation.
   */
  public static async getCampaign(campaignId: number): Promise<Campaign> {
    const op = Operation.invokeContractFunction({
      contract: STELLAR_CONFIG.contractId,
      function: "get_campaign",
      args: [nativeToScVal(campaignId, { type: "u32" })],
    });

    const dummyAccount = new Account("GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF", "0");
    const tx = new TransactionBuilder(dummyAccount, {
      fee: "100",
      networkPassphrase: STELLAR_CONFIG.networkPassphrase,
    })
      .addOperation(op)
      .setTimeout(TimeoutInfinite)
      .build();

    const simResponse = await rpcServer.simulateTransaction(tx);

    if (rpc.Api.isSimulationError(simResponse)) {
      throw new Error(`Simulation failed: ${simResponse.error}`);
    }

    if (!simResponse.result || !simResponse.result.retval) {
      throw new Error("No campaign data found.");
    }

    const nativeValue = scValToNative(simResponse.result.retval);
    return this.parseCampaign(nativeValue);
  }

  /**
   * Fetches all campaigns using simulation.
   */
  public static async getCampaigns(from = 1, limit = 100): Promise<Campaign[]> {
    const op = Operation.invokeContractFunction({
      contract: STELLAR_CONFIG.contractId,
      function: "get_campaigns",
      args: [
        nativeToScVal(from, { type: "u32" }),
        nativeToScVal(limit, { type: "u32" }),
      ],
    });

    const dummyAccount = new Account("GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF", "0");
    const tx = new TransactionBuilder(dummyAccount, {
      fee: "100",
      networkPassphrase: STELLAR_CONFIG.networkPassphrase,
    })
      .addOperation(op)
      .setTimeout(TimeoutInfinite)
      .build();

    const simResponse = await rpcServer.simulateTransaction(tx);

    if (rpc.Api.isSimulationError(simResponse)) {
      console.warn("getCampaigns simulation error:", simResponse.error);
      return [];
    }

    if (!simResponse.result || !simResponse.result.retval) {
      return [];
    }

    const nativeValue = scValToNative(simResponse.result.retval);
    if (!Array.isArray(nativeValue)) {
      return [];
    }

    return nativeValue.map((c: any) => this.parseCampaign(c));
  }
}

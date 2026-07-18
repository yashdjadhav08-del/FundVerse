import { rpc, scValToNative } from "@stellar/stellar-sdk";
import { STELLAR_CONFIG } from "../config/stellar";
import { DecodedEvent } from "../types/events";
import { stroopsToXlm } from "../utils/formatAmount";

const rpcServer = new rpc.Server(STELLAR_CONFIG.rpcUrl);

export class EventsService {
  /**
   * Fetches the latest closed ledger sequence number from the RPC.
   */
  public static async getLatestLedger(): Promise<number> {
    try {
      const response = await rpcServer.getLatestLedger();
      return response.sequence;
    } catch (error) {
      console.error("Failed to fetch latest ledger:", error);
      // Fallback to a safe minimum if RPC fails
      return 1;
    }
  }

  /**
   * Queries Soroban RPC for contract events between startLedger and now.
   */
  public static async getContractEvents(startLedger: number): Promise<DecodedEvent[]> {
    try {
      const response = await rpcServer.getEvents({
        startLedger,
        filters: [
          {
            contractIds: [STELLAR_CONFIG.contractId],
          },
        ],
        limit: 100,
      });

      const decodedEvents: DecodedEvent[] = [];
      for (const event of response.events) {
        const decoded = this.decodeEvent(event);
        if (decoded) {
          decodedEvents.push(decoded);
        }
      }

      return decodedEvents;
    } catch (error) {
      console.error("Failed to query Soroban events:", error);
      return [];
    }
  }

  /**
   * Decodes a raw event from Soroban into a typed DecodedEvent structure.
   */
  private static decodeEvent(rawEvent: rpc.Api.EventResponse): DecodedEvent | null {
    try {
      const topics = rawEvent.topic.map((t) => scValToNative(t));
      const value = scValToNative(rawEvent.value);

      if (topics.length < 2) return null;

      const eventTypeSymbol = topics[0];
      const campaignId = Number(topics[1]);

      if (eventTypeSymbol === "created") {
        // raw Rust value is tuple: (title: String, goal: i128, deadline: u64)
        const [title, goalStroops, deadline] = value;
        return {
          type: "CampaignCreated",
          campaignId,
          data: {
            title: title.toString(),
            goal: stroopsToXlm(goalStroops),
            deadline: Number(deadline),
            owner: topics[2].toString(),
          },
        };
      } else if (eventTypeSymbol === "donate") {
        // raw Rust value is amount: i128
        return {
          type: "DonationReceived",
          campaignId,
          data: {
            amount: stroopsToXlm(value),
            donor: topics[2].toString(),
          },
        };
      } else if (eventTypeSymbol === "withdraw") {
        // raw Rust value is withdrawal_amount: i128
        return {
          type: "FundsWithdrawn",
          campaignId,
          data: {
            amount: stroopsToXlm(value),
            owner: topics[2].toString(),
          },
        };
      } else if (eventTypeSymbol === "closed") {
        return {
          type: "CampaignClosed",
          campaignId,
          data: {
            owner: topics[2].toString(),
          },
        };
      }
    } catch (error) {
      console.error("Failed decoding raw event data:", error, rawEvent);
    }
    return null;
  }
}

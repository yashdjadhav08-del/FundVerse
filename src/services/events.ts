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
   * Retries with progressively smaller windows if the RPC rejects the startLedger.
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
        limit: 200,
      });

      const decodedEvents: DecodedEvent[] = [];
      for (const event of response.events) {
        const decoded = this.decodeEvent(event);
        if (decoded) {
          decodedEvents.push(decoded);
        }
      }

      return decodedEvents;
    } catch (error: any) {
      const errorMsg = error?.message || String(error);
      console.warn(`getContractEvents failed for startLedger=${startLedger}:`, errorMsg);
      
      // Parse the oldest supported ledger sequence from the RPC error message if present
      // Example format: "start ledger sequence (123) is before oldest ledger (456)"
      const oldestMatch = errorMsg.match(/oldest\s+ledger\s*\(?(\d+)\)?/i) || 
                          errorMsg.match(/oldest\s*\(?(\d+)\)?/i);
      if (oldestMatch && oldestMatch[1]) {
        const oldestLedger = parseInt(oldestMatch[1], 10);
        console.log(`Auto-retrying query starting from oldest supported ledger sequence: ${oldestLedger}`);
        try {
          const response = await rpcServer.getEvents({
            startLedger: oldestLedger,
            filters: [
              {
                contractIds: [STELLAR_CONFIG.contractId],
              },
            ],
            limit: 200,
          });

          const decodedEvents: DecodedEvent[] = [];
          for (const event of response.events) {
            const decoded = this.decodeEvent(event);
            if (decoded) {
              decodedEvents.push(decoded);
            }
          }
          console.log(`Successfully recovered retry. Loaded ${decodedEvents.length} events from oldest ledger ${oldestLedger}`);
          return decodedEvents;
        } catch (retryError: any) {
          console.error("Retry query failed:", retryError?.message || retryError);
        }
      }
      
      return [];
    }
  }

  /**
   * Fetches events using the best available lookback window.
   */
  public static async getContractEventsWithFallback(latestLedger: number): Promise<DecodedEvent[]> {
    // Attempt 6 days window first. If too old, the auto-retry inside getContractEvents
    // will catch it and query starting from the oldest supported ledger automatically.
    const preferredStart = Math.max(1, latestLedger - 120960);
    return await this.getContractEvents(preferredStart);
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

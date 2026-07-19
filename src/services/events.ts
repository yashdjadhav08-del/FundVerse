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
   * Private raw query that THROWS on RPC error (including out-of-range startLedger).
   * Callers should catch and retry with a smaller window.
   */
  private static async queryContractEvents(startLedger: number): Promise<DecodedEvent[]> {
    let allEvents: rpc.Api.EventResponse[] = [];
    let cursor: string | undefined = undefined;

    while (true) {
      const request: any = {
        filters: [{ contractIds: [STELLAR_CONFIG.contractId] }],
        limit: 10000,
      };
      
      if (cursor) {
        request.cursor = cursor;
      } else {
        request.startLedger = startLedger;
      }

      const response = await rpcServer.getEvents(request);

      if (!response.events || response.events.length === 0) {
        break;
      }
      
      allEvents.push(...response.events);

      if (response.events.length < 10000) {
        break;
      }
      
      const lastEvent = response.events[response.events.length - 1];
      cursor = lastEvent.id;
      if (!cursor) {
        break;
      }
    }

    return allEvents
      .map((e) => this.decodeEvent(e))
      .filter((e): e is DecodedEvent => e !== null);
  }

  /**
   * Public method that queries events from startLedger to latest.
   * Catches errors and returns [] silently (safe wrapper for polling).
   */
  public static async getContractEvents(startLedger: number): Promise<DecodedEvent[]> {
    try {
      return await this.queryContractEvents(startLedger);
    } catch (error: any) {
      console.warn(`getContractEvents failed for startLedger=${startLedger}:`, error?.message || error);
      return [];
    }
  }

  /**
   * Fetches the maximum available event history by trying progressively smaller
   * windows until the RPC accepts the startLedger without throwing an error.
   */
  public static async getContractEventsWithFallback(latestLedger: number): Promise<DecodedEvent[]> {
    try {
      // Testnet RPC retention limit is ~30,000 ledgers. Querying beyond that silently returns empty.
      // Use 20,000 ledgers (~27 hours) as the safe starting window.
      const preferredStart = Math.max(1, latestLedger - 20000);
      return await this.queryContractEvents(preferredStart);
    } catch (error: any) {
      const errorMsg = error?.message || String(error);
      console.warn(`[Events] Preferred start ledger failed:`, errorMsg);
      
      const oldestMatch = errorMsg.match(/range:\s*(\d+)/i) ||
                          errorMsg.match(/ledger\s+range:\s*(\d+)/i) ||
                          errorMsg.match(/oldest\s+ledger\s*\(?(\d+)\)?/i) || 
                          errorMsg.match(/oldest\s*\(?(\d+)\)?/i);
      if (oldestMatch && oldestMatch[1]) {
        const oldestLedger = parseInt(oldestMatch[1], 10);
        console.log(`[Events] Auto-retrying query starting from oldest supported ledger sequence: ${oldestLedger}`);
        try {
          const events = await this.queryContractEvents(oldestLedger);
          console.log(`[Events] Successfully recovered retry. Loaded ${events.length} events from oldest ledger ${oldestLedger}`);
          return events;
        } catch (retryError: any) {
          console.error("[Events] Retry query failed:", retryError?.message || retryError);
        }
      }
      
      const windows = [51840, 17280, 8640, 2880, 720];
      for (const window of windows) {
        const startLedger = Math.max(1, latestLedger - window);
        try {
          const events = await this.queryContractEvents(startLedger);
          console.log(`[Events] Loaded ${events.length} events using window fallback=${window} ledgers`);
          return events;
        } catch (err) {
          // continue
        }
      }
      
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

      // Metadata present on every raw event from the RPC
      const meta = {
        id: (rawEvent as any).id,
        ledgerClosedAt: (rawEvent as any).ledgerClosedAt,
        txHash: (rawEvent as any).txHash,
      };

      if (eventTypeSymbol === "created") {
        const [title, goalStroops, deadline] = value;
        return {
          ...meta,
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
        return {
          ...meta,
          type: "DonationReceived",
          campaignId,
          data: {
            amount: stroopsToXlm(value),
            donor: topics[2].toString(),
          },
        };
      } else if (eventTypeSymbol === "withdraw") {
        return {
          ...meta,
          type: "FundsWithdrawn",
          campaignId,
          data: {
            amount: stroopsToXlm(value),
            owner: topics[2].toString(),
          },
        };
      } else if (eventTypeSymbol === "closed") {
        return {
          ...meta,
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

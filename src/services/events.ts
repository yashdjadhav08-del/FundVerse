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
    const response = await rpcServer.getEvents({
      startLedger,
      filters: [{ contractIds: [STELLAR_CONFIG.contractId] }],
      limit: 200,
    });
    return response.events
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
   *
   * Key: distinguishes "success with empty result" (valid, no events yet) from
   * "throws error" (startLedger out of range → try smaller window).
   */
  public static async getContractEventsWithFallback(latestLedger: number): Promise<DecodedEvent[]> {
    // Windows from largest (6 days) to smallest (1 hour) at ~5s/ledger
    const windows = [120960, 51840, 17280, 8640, 2880, 720];

    for (let i = 0; i < windows.length; i++) {
      const window = windows[i];
      const startLedger = Math.max(1, latestLedger - window);
      try {
        // Use the throwing private method so we can distinguish error vs empty
        const events = await this.queryContractEvents(startLedger);
        console.log(`[Events] Loaded ${events.length} events using window=${window} ledgers (~${Math.round(window*5/3600)}h)`);
        return events; // SUCCESS — even [] is a valid "no events" result
      } catch (error: any) {
        const msg = error?.message || String(error);
        console.warn(`[Events] Window=${window} rejected by RPC: ${msg.slice(0, 120)}`);

        if (i === windows.length - 1) {
          console.error("[Events] All windows exhausted. Returning empty event list.");
          return [];
        }
        // Continue to next smaller window
      }
    }
    return [];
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

import { useState, useEffect, useCallback } from "react";
import { Campaign } from "../types/campaign";
import { ContractService } from "../services/contract";
import { EventsService } from "../services/events";
import { DecodedEvent } from "../types/events";

export const useCampaigns = () => {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCampaigns = useCallback(async () => {
    setError(null);
    try {
      const data = await ContractService.getCampaigns();
      const latestLedger = await EventsService.getLatestLedger();
      const allEvents = await EventsService.getContractEventsWithFallback(latestLedger);

      // Load locally cached events
      const cachedEvents = EventsService.getCachedEvents();

      // Merge and deduplicate on-chain and cached events
      const mergedMap = new Map<string, DecodedEvent>();
      cachedEvents.forEach((e) => {
        const key = `${e.type}-${e.campaignId}-${JSON.stringify(e.data)}`;
        mergedMap.set(key, e);
      });
      allEvents.forEach((e) => {
        const key = `${e.type}-${e.campaignId}-${JSON.stringify(e.data)}`;
        mergedMap.set(key, e);
      });
      const mergedEvents = Array.from(mergedMap.values());

      const updatedCampaigns = data.map((c) => {
        const donationEventsForC = mergedEvents.filter(
          (e) => e.type === "DonationReceived" && e.campaignId === c.id
        );
        const totalRaisedFromEvents = donationEventsForC.reduce(
          (sum, e) => sum + (e.data.amount ?? 0),
          0
        );
        return {
          ...c,
          raised: Math.max(c.raised, totalRaisedFromEvents),
        };
      });

      setCampaigns(updatedCampaigns);
    } catch (err: any) {
      setError(err.message || "Failed to fetch campaigns");
    } finally {
      setLoading(false);
    }
  }, []);

  // Poll for Soroban Events to update campaigns in real-time
  useEffect(() => {
    let active = true;
    let startLedger = 0;
    let timerId: NodeJS.Timeout;

    const initPolling = async () => {
      startLedger = await EventsService.getLatestLedger();
      
      const poll = async () => {
        if (!active) return;
        try {
          const events = await EventsService.getContractEvents(startLedger);
          if (events.length > 0) {
            // Update campaigns state with latest events data
            await fetchCampaigns();
            // Increment ledger range
            const currentLedger = await EventsService.getLatestLedger();
            startLedger = currentLedger + 1;
          }
        } catch (e) {
          console.warn("Event polling error in useCampaigns:", e);
        }
        // Poll every 4 seconds to match Stellar ledger closing times
        if (active) {
          timerId = setTimeout(poll, 4000);
        }
      };

      poll();
    };

    initPolling();

    return () => {
      active = false;
      if (timerId) clearTimeout(timerId);
    };
  }, []);

  useEffect(() => {
    fetchCampaigns();
  }, [fetchCampaigns]);

  return { campaigns, loading, error, refresh: fetchCampaigns };
};
export default useCampaigns;

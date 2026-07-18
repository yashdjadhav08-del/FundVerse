import { useState, useEffect, useCallback } from "react";
import { Campaign } from "../types/campaign";
import { ContractService } from "../services/contract";
import { EventsService } from "../services/events";

export const useCampaigns = () => {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCampaigns = useCallback(async () => {
    setError(null);
    try {
      const data = await ContractService.getCampaigns();
      setCampaigns(data);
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
            // Update campaigns state if new contract events are detected
            const updatedData = await ContractService.getCampaigns();
            if (active) {
              setCampaigns(updatedData);
            }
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

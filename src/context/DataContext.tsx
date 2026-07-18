import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { Campaign } from "../types/campaign";
import { DecodedEvent } from "../types/events";
import { ContractService } from "../services/contract";
import { EventsService } from "../services/events";

interface DataContextType {
  campaigns: Campaign[];
  events: DecodedEvent[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

const DataContext = createContext<DataContextType>({
  campaigns: [],
  events: [],
  loading: true,
  error: null,
  refresh: async () => {},
});

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [events, setEvents] = useState<DecodedEvent[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const startLedgerRef = useRef<number>(0);

  const fetchAllData = useCallback(async () => {
    try {
      const [fetchedCampaigns, fetchedEvents] = await Promise.all([
        ContractService.getCampaigns(),
        EventsService.getContractEventsWithFallback(await EventsService.getLatestLedger()),
      ]);

      setCampaigns(fetchedCampaigns);
      setEvents(fetchedEvents);
      setError(null);
    } catch (err: any) {
      console.error("Failed to fetch initial data:", err);
      setError(err.message || "Failed to load decentralized data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    let timerId: NodeJS.Timeout;

    const init = async () => {
      // 1. Fetch initial state
      await fetchAllData();
      if (!active) return;
      
      startLedgerRef.current = await EventsService.getLatestLedger();

      // 2. Poll for new events and trigger refetch
      const poll = async () => {
        if (!active) return;
        try {
          const newEvents = await EventsService.getContractEvents(startLedgerRef.current);
          if (newEvents.length > 0) {
            // New events detected! Refetch everything to ensure UI is in absolute sync with blockchain
            await fetchAllData();
            startLedgerRef.current = await EventsService.getLatestLedger() + 1;
          }
        } catch (e) {
          console.warn("Event polling error in DataContext:", e);
        }

        if (active) {
          timerId = setTimeout(poll, 4000);
        }
      };

      poll();
    };

    init();

    return () => {
      active = false;
      if (timerId) clearTimeout(timerId);
    };
  }, [fetchAllData]);

  return (
    <DataContext.Provider value={{ campaigns, events, loading, error, refresh: fetchAllData }}>
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => useContext(DataContext);

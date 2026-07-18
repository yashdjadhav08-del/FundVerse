import { useState, useEffect, useCallback } from "react";
import { DecodedEvent } from "../types/events";
import { EventsService } from "../services/events";

export const useEvents = (campaignId?: number) => {
  const [events, setEvents] = useState<DecodedEvent[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  
  const fetchEvents = useCallback(async () => {
    setLoading(true);
    try {
      const latestLedger = await EventsService.getLatestLedger();
      // Look back up to 100,000 ledgers (~6 days at 5s/ledger) to capture all historical donations
      const startLedger = Math.max(1, latestLedger - 100000);
      const allEvents = await EventsService.getContractEvents(startLedger);
      
      if (campaignId !== undefined) {
        setEvents(allEvents.filter((e) => e.campaignId === campaignId));
      } else {
        setEvents(allEvents);
      }
    } catch (e) {
      console.error("Failed to load events:", e);
    } finally {
      setLoading(false);
    }
  }, [campaignId]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  return { events, loading, refresh: fetchEvents };
};
export default useEvents;

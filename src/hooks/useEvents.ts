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
      // Use fallback mechanism: tries 6d → 3d → 24h → 4h windows
      // until a working window is found for this RPC node's history
      const allEvents = await EventsService.getContractEventsWithFallback(latestLedger);
      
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

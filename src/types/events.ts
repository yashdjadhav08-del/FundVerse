export interface SorobanEvent {
  id: string;
  pagingToken: string;
  topic: string[];
  value: string;
  ledger: string;
  ledgerClosedAt: string;
}

export interface DecodedEvent {
  type: "CampaignCreated" | "DonationReceived" | "FundsWithdrawn" | "CampaignClosed";
  campaignId: number;
  data: any;
  id?: string;
  ledgerClosedAt?: string;
  txHash?: string;
}

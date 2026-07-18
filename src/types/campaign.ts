export interface Campaign {
  id: number;
  owner: string;
  title: string;
  description: string;
  category: string;
  goal: number;       // XLM
  deadline: number;   // Timestamp (seconds)
  imageUrl: string;
  raised: number;     // XLM
  withdrawable: number; // XLM
  closed: boolean;
}

export interface CreateCampaignInput {
  title: string;
  description: string;
  category: string;
  goal: number;       // XLM
  deadline: number;   // Timestamp (seconds)
  imageUrl: string;
}

export type TransactionStatus =
  | "IDLE"
  | "PREPARING"
  | "WAITING_SIGNATURE"
  | "SIGNING"
  | "SUBMITTING"
  | "PENDING"
  | "SUCCESS"
  | "FAILED";

export interface TransactionProgress {
  status: TransactionStatus;
  message: string;
  error?: string;
  txHash?: string;
}

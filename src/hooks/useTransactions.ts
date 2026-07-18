import { useState, useCallback } from "react";
import { TransactionProgress, TransactionStatus } from "../types/transaction";

export const useTransactions = () => {
  const [progress, setProgress] = useState<TransactionProgress>({
    status: "IDLE",
    message: "No active transaction",
  });

  const resetProgress = useCallback(() => {
    setProgress({
      status: "IDLE",
      message: "No active transaction",
    });
  }, []);

  const setProgressState = useCallback((
    status: TransactionStatus, 
    message: string, 
    error?: string, 
    txHash?: string
  ) => {
    setProgress({ status, message, error, txHash });
  }, []);

  return { progress, setProgress, resetProgress, setProgressState };
};
export default useTransactions;

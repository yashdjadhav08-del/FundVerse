import React from "react";
import { motion } from "framer-motion";
import { TransactionProgress, TransactionStatus as TxStatus } from "../types/transaction";

interface TransactionStatusProps {
  progress: TransactionProgress;
  onClose: () => void;
}

const STEPS: { status: TxStatus; label: string }[] = [
  { status: "PREPARING", label: "Preparing Transaction" },
  { status: "WAITING_SIGNATURE", label: "Awaiting Wallet Approval" },
  { status: "SIGNING", label: "Signing Signature" },
  { status: "SUBMITTING", label: "Submitting to Network" },
  { status: "PENDING", label: "Verifying Ledger Settlement" },
];

export const TransactionStatus: React.FC<TransactionStatusProps> = ({ progress, onClose }) => {
  const { status, message, error, txHash } = progress;

  if (status === "IDLE") return null;

  const currentStepIndex = STEPS.findIndex((s) => s.status === status);
  const isFailed = status === "FAILED";
  const isSuccess = status === "SUCCESS";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-md overflow-hidden rounded-2xl border border-white/40 dark:border-white/10 bg-white/95 dark:bg-[#0e1222]/95 shadow-glass backdrop-blur-lg p-6 text-[#1d1d1f] dark:text-white"
      >
        <div className="text-center mb-6">
          <h3 className="text-xl font-bold font-sans">
            {isSuccess && "Transaction Completed"}
            {isFailed && "Transaction Failed"}
            {!isSuccess && !isFailed && "Processing Transaction"}
          </h3>
          <p className="text-sm text-[#1d1d1f]/60 dark:text-white/60 mt-1">{message}</p>
        </div>

        {/* Steps Flow Chart */}
        {!isSuccess && !isFailed && (
          <div className="flex flex-col gap-4 mb-6">
            {STEPS.map((step, idx) => {
              const isActive = step.status === status;
              const isCompleted = idx < currentStepIndex && currentStepIndex !== -1;

              return (
                <div key={step.status} className="flex items-center gap-3">
                  <div className="relative flex items-center justify-center">
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold border-2 transition-all duration-300 ${
                        isActive
                          ? "bg-primary-500 border-primary-500 text-white shadow-[0_0_10px_rgba(0,113,227,0.4)]"
                          : isCompleted
                          ? "bg-emerald-500 border-emerald-500 text-white"
                          : "border-black/20 dark:border-white/20 text-[#1d1d1f]/30 dark:text-white/30 bg-transparent"
                      }`}
                    >
                      {isCompleted ? "✓" : idx + 1}
                    </div>
                    {idx < STEPS.length - 1 && (
                      <div
                        className={`absolute top-7 left-3.5 w-[2px] h-4 -z-10 ${
                          isCompleted ? "bg-emerald-500" : "bg-black/10 dark:bg-white/10"
                        }`}
                      />
                    )}
                  </div>
                  <span
                    className={`text-sm font-medium ${
                      isActive ? "text-primary-600 dark:text-primary-400" : isCompleted ? "text-emerald-600 dark:text-emerald-400" : "text-[#1d1d1f]/40 dark:text-white/40"
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Success State Visual */}
        {isSuccess && (
          <div className="flex flex-col items-center gap-4 mb-6">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500 flex items-center justify-center text-emerald-600 dark:text-emerald-400 text-3xl font-bold"
            >
              ✓
            </motion.div>
            <p className="text-center text-sm text-emerald-600 dark:text-emerald-400 font-medium">
              Funds are securely verified on-chain.
            </p>
          </div>
        )}

        {/* Failed State Visual */}
        {isFailed && (
          <div className="flex flex-col items-center gap-4 mb-6">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="w-16 h-16 rounded-full bg-rose-500/20 border border-rose-500 flex items-center justify-center text-rose-500 dark:text-rose-400 text-3xl font-bold"
            >
              ✕
            </motion.div>
            <div className="w-full bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-500/20 rounded-xl p-3 text-xs text-rose-600 dark:text-rose-300 font-mono break-all max-h-32 overflow-y-auto">
              {error || "Unknown execution error."}
            </div>
          </div>
        )}

        {/* Action Links & Buttons */}
        <div className="flex flex-col gap-3">
          {txHash && (
            <a
              href={`https://stellar.expert/explorer/testnet/tx/${txHash}`}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-center text-primary-500 dark:text-primary-400 hover:underline font-medium"
            >
              View on Stellar.expert explorer ↗
            </a>
          )}

          {(isSuccess || isFailed) && (
            <button
              onClick={onClose}
              className="w-full py-3 rounded-xl bg-primary-500 hover:bg-primary-600 text-sm font-semibold transition-colors shadow-md text-white"
            >
              Close Panel
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
};
export default TransactionStatus;

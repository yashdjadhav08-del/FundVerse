import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useWallet } from "../hooks/useWallet";
import { useTransactions } from "../hooks/useTransactions";
import { useToast } from "../components/ToastProvider";
import { TransactionStatus } from "../components/TransactionStatus";
import { ContractService } from "../services/contract";
import { CATEGORIES } from "../config/constants";
import { validateCampaignInput } from "../utils/validators";

export const CreateCampaign: React.FC = () => {
  const { walletAddress, isConnected, connect } = useWallet();
  const { progress, setProgress, resetProgress } = useTransactions();
  const { toast } = useToast();
  const navigate = useNavigate();

  // Form states
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [goal, setGoal] = useState("");
  const [deadline, setDeadline] = useState("");
  const [imageUrl, setImageUrl] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!walletAddress) {
      toast("Please connect your wallet first.", "warning");
      return;
    }

    // 1. Client-Side input validation
    const errorMsg = validateCampaignInput(
      title,
      description,
      category,
      goal,
      deadline,
      imageUrl
    );

    if (errorMsg) {
      toast(errorMsg, "error");
      return;
    }

    try {
      const goalXlm = parseFloat(goal);
      const deadlineTimestamp = Math.floor(new Date(deadline).getTime() / 1000);

      // 2. Trigger transaction call
      await ContractService.createCampaign(
        walletAddress,
        {
          title,
          description,
          category,
          goal: goalXlm,
          deadline: deadlineTimestamp,
          imageUrl,
        },
        setProgress
      );

      toast("Campaign created successfully on Stellar!", "success");
      
      // Reset form
      setTitle("");
      setDescription("");
      setGoal("");
      setDeadline("");
      setImageUrl("");

      // Redirect to explorer
      navigate("/explore");
    } catch (err: any) {
      console.error("Create campaign failed:", err);
      toast("Failed to create campaign. See progress panel.", "error");
    }
  };

  if (!isConnected) {
    return (
      <div className="bg-[#F5F5F7] dark:bg-[#060813] min-h-[80vh] flex items-center justify-center text-[#1D1D1F] dark:text-white py-12 relative overflow-hidden">
        <div className="absolute top-[-10%] left-[-5%] w-[450px] h-[450px] bg-sky-100/30 dark:bg-sky-950/15 rounded-full blur-[120px] pointer-events-none animate-blob-1" />
        <div className="max-w-md w-full border border-white/40 dark:border-white/10 bg-white/40 dark:bg-white/5 p-8 rounded-2xl text-center shadow-glass backdrop-blur-md mx-4 relative z-10">
          <h3 className="text-xl font-bold font-sans mb-4">Start Your Campaign</h3>
          <p className="text-sm text-[#1D1D1F]/50 dark:text-white/50 mb-6">
            You must connect your Stellar wallet to build and launch decentralized campaigns.
          </p>
          <button
            onClick={connect}
            className="w-full py-3 rounded-xl bg-primary-500 hover:bg-primary-600 font-semibold text-white transition-all shadow-md cursor-pointer"
          >
            Connect Wallet
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F5F5F7] dark:bg-[#060813] min-h-screen text-[#1D1D1F] dark:text-white py-12 relative overflow-hidden">
      
      {/* Background Blobs */}
      <div className="absolute top-[-10%] left-[-5%] w-[450px] h-[450px] bg-sky-100/30 dark:bg-sky-950/15 rounded-full blur-[120px] pointer-events-none animate-blob-1" />
      <div className="absolute bottom-[10%] right-[-10%] w-[550px] h-[550px] bg-purple-100/30 dark:bg-purple-950/15 rounded-full blur-[140px] pointer-events-none animate-blob-2" />

      <div className="mx-auto max-w-2xl px-4 relative z-10">
        
        {/* Progress Overlay Modal */}
        <TransactionStatus progress={progress} onClose={resetProgress} />

        <div className="mb-8 text-center sm:text-left">
          <h2 className="text-3xl font-extrabold font-sans">Start a Campaign</h2>
          <p className="text-sm text-[#1D1D1F]/50 dark:text-white/50 mt-1">
            Fill in the details below to deploy your contract campaign on Stellar Testnet.
          </p>
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="space-y-6 rounded-2xl border border-white/40 dark:border-white/10 bg-white/40 dark:bg-white/5 p-6 backdrop-blur-md shadow-glass-sm">
          <div>
            <label className="block text-xs font-bold text-[#1D1D1F]/60 dark:text-white/60 uppercase tracking-wider mb-2">
              Campaign Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Save the Forests"
              maxLength={50}
              className="w-full rounded-xl border border-black/10 dark:border-white/10 bg-white/60 dark:bg-white/5 hover:bg-white/95 dark:hover:bg-white/10 px-4 py-3 text-sm text-[#1D1D1F] dark:text-white focus:outline-none focus:border-primary-500 transition-all shadow-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#1D1D1F]/60 dark:text-white/60 uppercase tracking-wider mb-2">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide a comprehensive narrative about your campaign goals..."
              rows={4}
              maxLength={500}
              className="w-full rounded-xl border border-black/10 dark:border-white/10 bg-white/60 dark:bg-white/5 hover:bg-white/95 dark:hover:bg-white/10 px-4 py-3 text-sm text-[#1D1D1F] dark:text-white focus:outline-none focus:border-primary-500 transition-all resize-none shadow-sm"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold text-[#1D1D1F]/60 dark:text-white/60 uppercase tracking-wider mb-2">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-black/10 dark:border-white/10 bg-white/60 dark:bg-white/5 hover:bg-white/95 dark:hover:bg-white/10 px-4 py-3 text-sm text-[#1D1D1F] dark:text-white focus:outline-none focus:border-primary-500 transition-all cursor-pointer shadow-sm"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} className="bg-white dark:bg-[#0e1222] text-[#1D1D1F] dark:text-white">
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1D1D1F]/60 dark:text-white/60 uppercase tracking-wider mb-2">
                Goal (XLM)
              </label>
              <input
                type="number"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                placeholder="e.g. 1000"
                min="0.0000001"
                step="any"
                className="w-full rounded-xl border border-black/10 dark:border-white/10 bg-white/60 dark:bg-white/5 hover:bg-white/95 dark:hover:bg-white/10 px-4 py-3 text-sm text-[#1D1D1F] dark:text-white focus:outline-none focus:border-primary-500 transition-all shadow-sm"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold text-[#1D1D1F]/60 dark:text-white/60 uppercase tracking-wider mb-2">
                Deadline Date
              </label>
              <input
                type="datetime-local"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full rounded-xl border border-black/10 dark:border-white/10 bg-white/60 dark:bg-white/5 hover:bg-white/95 dark:hover:bg-white/10 px-4 py-3 text-sm text-[#1D1D1F] dark:text-white focus:outline-none focus:border-primary-500 transition-all cursor-pointer shadow-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1D1D1F]/60 dark:text-white/60 uppercase tracking-wider mb-2">
                Campaign Image URL
              </label>
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://example.com/banner.jpg"
                className="w-full rounded-xl border border-black/10 dark:border-white/10 bg-white/60 dark:bg-white/5 hover:bg-white/95 dark:hover:bg-white/10 px-4 py-3 text-sm text-[#1D1D1F] dark:text-white focus:outline-none focus:border-primary-500 transition-all shadow-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={progress.status !== "IDLE" && progress.status !== "SUCCESS" && progress.status !== "FAILED"}
            className="w-full py-3.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-bold text-sm transition-all duration-300 shadow-md disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            Deploy Campaign On-Chain
          </button>
        </form>
      </div>
    </div>
  );
};
export default CreateCampaign;

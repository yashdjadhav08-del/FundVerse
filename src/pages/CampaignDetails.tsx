import React, { useState, useEffect, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import { useWallet } from "../hooks/useWallet";
import { useTransactions } from "../hooks/useTransactions";
import { useEvents } from "../hooks/useEvents";
import { useToast } from "../components/ToastProvider";
import { TransactionStatus } from "../components/TransactionStatus";
import { ContractService } from "../services/contract";
import { Campaign } from "../types/campaign";
import { formatXlm } from "../utils/formatAmount";
import { truncateAddress } from "../utils/truncateAddress";
import { formatDate, getDaysLeft, isExpired } from "../utils/formatDate";
import { calculateProgress } from "../utils/calculateProgress";
import { STELLAR_CONFIG } from "../config/stellar";

export const CampaignDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const campaignId = Number(id);

  const { walletAddress, isConnected, connect, refreshBalance } = useWallet();
  const { progress, setProgress, resetProgress } = useTransactions();
  const { events, refresh: refreshEvents } = useEvents(campaignId);
  const { toast } = useToast();

  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [donateAmount, setDonateAmount] = useState("");

  const fetchDetails = useCallback(async () => {
    try {
      const data = await ContractService.getCampaign(campaignId);
      setCampaign(data);
    } catch (error) {
      console.error("Failed to load campaign details:", error);
    } finally {
      setLoading(false);
    }
  }, [campaignId]);

  // Load and setup background sync
  useEffect(() => {
    fetchDetails();
    const intervalId = setInterval(() => {
      fetchDetails();
      refreshEvents();
    }, 4500);

    return () => clearInterval(intervalId);
  }, [campaignId, fetchDetails, refreshEvents]);

  const handleDonate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!walletAddress) {
      toast("Please connect your wallet first.", "warning");
      return;
    }

    const amount = parseFloat(donateAmount);
    if (isNaN(amount) || amount <= 0) {
      toast("Please enter a valid positive XLM amount.", "error");
      return;
    }

    try {
      await ContractService.donate(walletAddress, campaignId, amount, setProgress);
      toast("Thank you for your donation!", "success");
      setDonateAmount("");
      fetchDetails();
      refreshEvents();
      refreshBalance(); // Update navbar balance immediately
    } catch (err) {
      console.error("Donation failed:", err);
      toast("Donation failed. Check progress details.", "error");
    }
  };

  const handleWithdraw = async () => {
    if (!walletAddress) return;
    try {
      await ContractService.withdraw(walletAddress, campaignId, setProgress);
      toast("Funds successfully withdrawn to your wallet!", "success");
      fetchDetails();
      refreshEvents();
    } catch (err) {
      console.error("Withdrawal failed:", err);
      toast("Withdrawal failed. Check progress details.", "error");
    }
  };

  const handleClose = async () => {
    if (!walletAddress) return;
    try {
      await ContractService.closeCampaign(walletAddress, campaignId, setProgress);
      toast("Campaign closed successfully.", "success");
      fetchDetails();
      refreshEvents();
    } catch (err) {
      console.error("Failed to close campaign:", err);
      toast("Closure failed. Check progress details.", "error");
    }
  };

  if (loading) {
    return (
      <div className="bg-[#F5F5F7] dark:bg-[#060813] min-h-screen flex items-center justify-center text-[#1D1D1F] dark:text-white">
        <div className="w-12 h-12 rounded-full border-2 border-primary-500 border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="bg-[#F5F5F7] dark:bg-[#060813] min-h-screen flex flex-col items-center justify-center text-[#1D1D1F] dark:text-white p-4">
        <h3 className="text-xl font-bold mb-2">Campaign Not Found</h3>
        <p className="text-[#1D1D1F]/45 dark:text-white/45 mb-6">The campaign does not exist or has been deleted from ledger state.</p>
        <Link to="/explore" className="rounded-xl bg-primary-500 px-6 py-2.5 text-sm font-semibold text-white">
          Back to Explore
        </Link>
      </div>
    );
  }

  const { owner, title, description, category, goal, raised, closed, deadline, imageUrl } = campaign;
  const isOwner = walletAddress && owner.toLowerCase() === walletAddress.toLowerCase();
  
  const donationEvents = events.filter((e) => e.type === "DonationReceived");
  const totalRaisedFromEvents = donationEvents.reduce((sum, e) => sum + (e.data.amount ?? 0), 0);
  const displayRaised = Math.max(raised, totalRaisedFromEvents);

  const progressPercent = calculateProgress(displayRaised, goal);
  const daysLeft = getDaysLeft(deadline);
  const expired = isExpired(deadline);
  const goalReached = displayRaised >= goal;
  const canDonate = !closed && !expired && !goalReached;
  
  // canWithdraw: contract allows withdrawal if goal met OR deadline passed, regardless of closed state
  // raised == 0 means funds were already withdrawn (contract resets raised to 0 after withdraw)
  const withdrawEvents = events.filter((e) => e.type === "FundsWithdrawn");
  const alreadyWithdrawn = withdrawEvents.length > 0 || (raised === 0 && closed && displayRaised > 0);
  const canWithdraw = isOwner && !alreadyWithdrawn && (displayRaised >= goal || expired) && raised > 0;

  return (
    <div className="bg-[#F5F5F7] dark:bg-[#060813] min-h-screen text-[#1D1D1F] dark:text-white py-12 relative overflow-hidden">
      
      {/* Background Blobs */}
      <div className="absolute top-[-10%] left-[-5%] w-[450px] h-[450px] bg-sky-100/30 dark:bg-sky-950/15 rounded-full blur-[120px] pointer-events-none animate-blob-1" />
      <div className="absolute bottom-[10%] right-[-10%] w-[550px] h-[550px] bg-purple-100/30 dark:bg-purple-950/15 rounded-full blur-[140px] pointer-events-none animate-blob-2" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Transaction Modal */}
        <TransactionStatus progress={progress} onClose={resetProgress} />

        {/* Campaign Banner Header */}
        <div className="relative h-80 w-full rounded-2xl overflow-hidden border border-white/40 dark:border-white/10 bg-slate-100 dark:bg-slate-900 mb-8 shadow-glass-sm">
          <img
            src={imageUrl || "https://images.unsplash.com/photo-1543269865-cbf427effbad?q=80&w=1200&auto=format&fit=crop"}
            alt={title}
            className="h-full w-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).src =
                "https://images.unsplash.com/photo-1543269865-cbf427effbad?q=80&w=1200&auto=format&fit=crop";
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
          
          <div className="absolute bottom-6 left-6 right-6">
            <span className="rounded-full border border-white/10 bg-white/20 backdrop-blur-md px-3 py-1 text-xs font-semibold text-white">
              {category}
            </span>
            <h1 className="text-3xl font-extrabold sm:text-4xl mt-3 tracking-tight font-sans text-white">
              {title}
            </h1>
            <p className="text-xs text-white/70 mt-2 font-medium">
              Deployed Contract: <span className="font-mono text-cyan-300 select-all">{STELLAR_CONFIG.contractId}</span>
            </p>
          </div>

          {closed && (
            <span className="absolute top-6 right-6 rounded-full bg-rose-500/90 backdrop-blur-md px-4 py-1.5 text-xs font-bold text-white uppercase tracking-widest">
              Closed
            </span>
          )}
          {!closed && expired && (
            <span className="absolute top-6 right-6 rounded-full bg-amber-500/90 backdrop-blur-md px-4 py-1.5 text-xs font-bold text-white uppercase tracking-widest">
              Expired
            </span>
          )}
        </div>

        {/* Main Grid Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Story and Donation History */}
          <div className="lg:col-span-8 space-y-8">
            <div className="rounded-2xl border border-white/40 dark:border-white/10 bg-white/40 dark:bg-white/5 p-6 backdrop-blur-md shadow-glass-sm">
              <h3 className="text-lg font-bold mb-4 font-sans border-b border-black/[0.05] dark:border-white/[0.05] pb-2">Campaign Description</h3>
              <p className="text-sm text-[#1D1D1F]/70 dark:text-white/70 leading-relaxed whitespace-pre-wrap">{description}</p>
            </div>

            {/* Donation History Timeline */}
            <div className="rounded-2xl border border-white/40 dark:border-white/10 bg-white/40 dark:bg-white/5 p-6 backdrop-blur-md shadow-glass-sm">
              <h3 className="text-lg font-bold mb-6 font-sans border-b border-black/[0.05] dark:border-white/[0.05] pb-2">Campaign Activity</h3>
              
              {donationEvents.length > 0 ? (
                <div className="relative border-l border-black/10 dark:border-white/10 pl-6 space-y-6">
                  {donationEvents.map((evt, idx) => (
                    <div key={idx} className="relative">
                      {/* Timeline dot */}
                      <div className="absolute -left-[31px] top-1.5 w-2.5 h-2.5 rounded-full bg-primary-500 border border-background shadow-[0_0_8px_rgba(0,113,227,0.3)]" />
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-sm">
                        <div>
                          <span className="font-bold text-[#1D1D1F] dark:text-white">
                            {truncateAddress(evt.data.donor, 6)}
                          </span>
                          <span className="text-[#1D1D1F]/40 dark:text-white/40 text-xs ml-2">pledged support</span>
                        </div>
                        <span className="font-extrabold text-emerald-600 dark:text-emerald-400">
                          +{formatXlm(evt.data.amount)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#1D1D1F]/40 dark:text-white/40 text-center py-6">No pledge events detected on-chain yet.</p>
              )}
            </div>
          </div>

          {/* Right Column: Funding Widget and Creator Panel */}
          <div className="lg:col-span-4 space-y-8">
            
            {/* Funding Progress Widget */}
            <div className="rounded-2xl border border-white/40 dark:border-white/10 bg-white/40 dark:bg-white/5 p-6 backdrop-blur-md shadow-glass-sm">
              <h3 className="text-base font-bold mb-4 font-sans">Campaign Statistics</h3>

              <div className="space-y-4">
                <div>
                  <span className="text-xs text-[#1D1D1F]/40 dark:text-white/40 uppercase font-bold">Raised</span>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-2xl font-extrabold text-[#1D1D1F] dark:text-white">{formatXlm(displayRaised)}</span>
                    <span className="text-xs text-[#1D1D1F]/50 dark:text-white/50">of {formatXlm(goal)}</span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="flex flex-col gap-1.5">
                  <div className="h-2.5 w-full rounded-full bg-black/5 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-primary-500 to-accent-500"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#1D1D1F]/40 dark:text-white/40">Percentage</span>
                    <span className="font-bold text-primary-500 dark:text-primary-400">{progressPercent}%</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 border-t border-black/[0.05] dark:border-white/[0.05] pt-4">
                  <div>
                    <span className="text-xs text-[#1D1D1F]/40 dark:text-white/40 uppercase font-bold">Deadline</span>
                    <p className="text-xs font-semibold text-[#1D1D1F]/80 dark:text-white/80 mt-1">{formatDate(deadline)}</p>
                  </div>
                  <div>
                    <span className="text-xs text-[#1D1D1F]/40 dark:text-white/40 uppercase font-bold">Time Left</span>
                    <p className={`text-xs font-semibold mt-1 ${closed ? "text-rose-500" : expired ? "text-amber-500" : "text-[#1D1D1F]/80 dark:text-white/80"}`}>
                      {closed ? "Closed" : expired ? "Ended" : daysLeft > 1 ? `${daysLeft} days` : daysLeft === 1 ? "1 day" : "Ending today"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Donate / Actions Widget */}
            <div className="rounded-2xl border border-white/40 dark:border-white/10 bg-white/50 dark:bg-[#0e1222]/50 p-6 backdrop-blur-md shadow-glass">
              <h3 className="text-base font-bold mb-4 font-sans">
                {isOwner ? "Creator Panel" : "Support Campaign"}
              </h3>

              {!isConnected ? (
                <div className="text-center">
                  <p className="text-xs text-[#1D1D1F]/50 dark:text-white/50 mb-4 leading-relaxed font-medium">
                    Connect your wallet to pledge support or execute manager functions.
                  </p>
                  <button
                    onClick={connect}
                    className="w-full py-3 rounded-xl bg-primary-500 hover:bg-primary-600 text-white text-sm font-semibold transition-all shadow-md cursor-pointer"
                  >
                    Connect Wallet
                  </button>
                </div>
              ) : isOwner ? (
                /* Creator Actions */
                <div className="space-y-4">
                  {canWithdraw && (
                    <button
                      onClick={handleWithdraw}
                      className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold transition-all shadow-md cursor-pointer"
                    >
                      Withdraw Raised Funds ({formatXlm(raised)})
                    </button>
                  )}
                  
                  {!closed && (
                    <button
                      onClick={handleClose}
                      className="w-full py-3 rounded-xl bg-rose-50 dark:bg-rose-950/20 hover:bg-rose-100 dark:hover:bg-rose-900/35 border border-rose-200 dark:border-rose-900/40 text-rose-600 dark:text-rose-400 text-sm font-bold transition-all cursor-pointer shadow-sm"
                    >
                      Close Campaign
                    </button>
                  )}

                  {/* Explicit withdrawn state: either via events or contract (raised==0 && closed) */}
                  {!canWithdraw && (alreadyWithdrawn || (closed && raised === 0)) && (
                    <p className="text-xs text-center text-emerald-600 dark:text-emerald-400 py-2 font-semibold">
                      ✓ Funds successfully withdrawn to your wallet.
                    </p>
                  )}
                  {/* Campaign closed but funds NOT yet withdrawn (raised > 0 still in contract) */}
                  {closed && raised > 0 && !canWithdraw && (
                    <button
                      onClick={handleWithdraw}
                      className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold transition-all shadow-md cursor-pointer"
                    >
                      Withdraw Raised Funds ({formatXlm(raised)})
                    </button>
                  )}
                  {!canWithdraw && !alreadyWithdrawn && !(closed && raised === 0) && !closed && (
                    <p className="text-xs text-center text-[#1D1D1F]/40 dark:text-white/40 py-2 leading-relaxed">
                      Withdrawal is available once the target goal is met or the deadline has expired.
                    </p>
                  )}
                  {canWithdraw && closed && (
                    <p className="text-xs text-center text-amber-600 dark:text-amber-400 py-1 leading-relaxed">
                      Campaign is closed. Withdraw your raised funds below.
                    </p>
                  )}
                </div>
              ) : (
                /* Supporter Donate Actions */
                <div>
                  {goalReached ? (
                    /* Goal Reached — Completed State */
                    <div className="flex flex-col items-center gap-3 py-4">
                      <div className="w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                        <svg className="w-7 h-7 text-emerald-600 dark:text-emerald-400" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">Goal Reached!</p>
                      <p className="text-xs text-center text-[#1D1D1F]/50 dark:text-white/50 leading-relaxed">
                        This campaign has been fully funded. Thank you to all supporters!
                      </p>
                      <div className="w-full py-3 rounded-xl bg-emerald-600/10 dark:bg-emerald-400/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-sm font-bold text-center">
                        ✓ Completed
                      </div>
                    </div>
                  ) : canDonate ? (
                    <form onSubmit={handleDonate} className="space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-[#1D1D1F]/60 dark:text-white/60 mb-2 uppercase tracking-wide">
                          Pledge Amount (XLM)
                        </label>
                        <input
                          type="number"
                          value={donateAmount}
                          onChange={(e) => setDonateAmount(e.target.value)}
                          placeholder="e.g. 50"
                          min="0.0000001"
                          step="any"
                          className="w-full rounded-xl border border-black/10 dark:border-white/10 bg-white/60 dark:bg-[#060813]/60 px-4 py-3 text-sm text-[#1D1D1F] dark:text-white focus:outline-none focus:border-primary-500 transition-all shadow-sm"
                          required
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full py-3.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-bold text-sm transition-all duration-300 shadow-md cursor-pointer"
                      >
                        Donate to Campaign
                      </button>
                    </form>
                  ) : (
                    <div className="text-center py-4 text-xs text-[#1D1D1F]/40 dark:text-white/40">
                      Support is closed for this campaign (either terminated or expired).
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default CampaignDetails;

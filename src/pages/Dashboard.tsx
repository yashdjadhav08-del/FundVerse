import React, { useState, useMemo, useEffect } from "react";
import { useWallet } from "../hooks/useWallet";
import { useData } from "../context/DataContext";
import { CampaignCard } from "../components/CampaignCard";
import { formatXlm } from "../utils/formatAmount";
import { truncateAddress } from "../utils/truncateAddress";
import { Link } from "react-router-dom";
import { ContractService } from "../services/contract";

export const Dashboard: React.FC = () => {
  const { walletAddress, walletBalance, isConnected, connect } = useWallet();
  const { campaigns, loading } = useData();

  const [activeTab, setActiveTab] = useState<"created" | "backed">("created");
  const [donorTotalDonated, setDonorTotalDonated] = useState<number>(0);
  const [backedCampaignIds, setBackedCampaignIds] = useState<Set<number>>(new Set());

  // 1. campaigns created by this user
  const myCampaigns = useMemo(() => {
    if (!walletAddress) return [];
    return campaigns.filter((c) => c.owner.toLowerCase() === walletAddress.toLowerCase());
  }, [campaigns, walletAddress]);

  // 2. Fetch on-chain donor statistics
  useEffect(() => {
    let active = true;
    if (!walletAddress) {
      setDonorTotalDonated(0);
      setBackedCampaignIds(new Set());
      return;
    }

    const fetchDonorStats = async () => {
      try {
        const [totalDonated, backedIds] = await Promise.all([
          ContractService.getDonorTotalDonated(walletAddress),
          ContractService.getDonorBackedCampaigns(walletAddress),
        ]);
        if (!active) return;
        setDonorTotalDonated(totalDonated);
        setBackedCampaignIds(new Set(backedIds));
      } catch (err) {
        console.error("Failed to fetch donor on-chain stats:", err);
      }
    };

    fetchDonorStats();

    return () => {
      active = false;
    };
  }, [walletAddress, campaigns]);

  // 3. campaigns backed by this user
  const backedCampaigns = useMemo(() => {
    return campaigns.filter((c) => backedCampaignIds.has(c.id));
  }, [campaigns, backedCampaignIds]);

  // 4. Summarize statistics
  const totalRaised = useMemo(() => {
    return myCampaigns.reduce((sum, c) => sum + (c.raised ?? 0), 0);
  }, [myCampaigns]);

  // 5. Calculate Withdrawable Balance
  const totalWithdrawable = useMemo(() => {
    return myCampaigns.reduce((sum, c) => sum + (c.withdrawable ?? 0), 0);
  }, [myCampaigns]);

  if (!isConnected) {
    return (
      <div className="bg-[#F5F5F7] dark:bg-[#060813] min-h-[85vh] flex items-center justify-center text-[#1D1D1F] dark:text-white py-12 relative overflow-hidden">
        <div className="absolute top-[-10%] left-[-5%] w-[450px] h-[450px] bg-sky-100/30 dark:bg-sky-950/15 rounded-full blur-[120px] pointer-events-none animate-blob-1" />
        <div className="max-w-md w-full border border-white/40 dark:border-white/10 bg-white/40 dark:bg-white/5 p-8 rounded-2xl text-center shadow-glass backdrop-blur-md mx-4 relative z-10">
          <h3 className="text-xl font-bold font-sans mb-4">Access Dashboard</h3>
          <p className="text-sm text-[#1D1D1F]/50 dark:text-white/50 mb-6">
            Please connect your Stellar wallet to view your portfolio, manager options, and backing history.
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

  const isLoading = loading;

  return (
    <div className="bg-[#F5F5F7] dark:bg-[#060813] min-h-screen text-[#1D1D1F] dark:text-white py-12 relative overflow-hidden">
      
      {/* Background Blobs */}
      <div className="absolute top-[-10%] left-[-5%] w-[450px] h-[450px] bg-sky-100/30 dark:bg-sky-950/15 rounded-full blur-[120px] pointer-events-none animate-blob-1" />
      <div className="absolute bottom-[10%] right-[-10%] w-[550px] h-[550px] bg-purple-100/30 dark:bg-purple-950/15 rounded-full blur-[140px] pointer-events-none animate-blob-2" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Header section */}
        <div className="mb-10 text-center sm:text-left flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-extrabold font-sans">My Dashboard</h2>
            <p className="text-sm text-[#1D1D1F]/50 dark:text-white/50 mt-1">
              Account: <span className="font-mono text-primary-600 dark:text-primary-400 select-all">{truncateAddress(walletAddress || "", 8)}</span>
            </p>
          </div>
          <div className="rounded-xl border border-white/40 dark:border-white/10 bg-white/45 dark:bg-white/5 px-5 py-3 backdrop-blur-md text-center sm:text-right shadow-glass-sm">
            <span className="text-[10px] text-[#1D1D1F]/40 dark:text-white/40 block font-bold uppercase tracking-wide">Wallet Balance</span>
            <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
              {walletBalance !== null ? formatXlm(walletBalance) : "0.00 XLM"}
            </span>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          <div className="rounded-2xl border border-white/40 dark:border-white/10 bg-white/40 dark:bg-white/5 p-6 backdrop-blur-md shadow-glass-sm">
            <span className="text-xs text-[#1D1D1F]/40 dark:text-white/40 uppercase tracking-widest font-bold">My Campaigns</span>
            <p className="text-2xl font-extrabold mt-2 text-[#1D1D1F] dark:text-white">{myCampaigns.length}</p>
          </div>
          <div className="rounded-2xl border border-white/40 dark:border-white/10 bg-white/40 dark:bg-white/5 p-6 backdrop-blur-md shadow-glass-sm">
            <span className="text-xs text-[#1D1D1F]/40 dark:text-white/40 uppercase tracking-widest font-bold">Total Raised</span>
            <p className="text-2xl font-extrabold mt-2 text-primary-500 dark:text-primary-400">{formatXlm(totalRaised)}</p>
          </div>
          <div className="rounded-2xl border border-white/40 dark:border-white/10 bg-white/40 dark:bg-white/5 p-6 backdrop-blur-md shadow-glass-sm">
            <span className="text-xs text-[#1D1D1F]/40 dark:text-white/40 uppercase tracking-widest font-bold">Campaigns Backed</span>
            <p className="text-2xl font-extrabold mt-2 text-[#1D1D1F] dark:text-white">{backedCampaignIds.size}</p>
          </div>
          <div className="rounded-2xl border border-white/40 dark:border-white/10 bg-white/40 dark:bg-white/5 p-6 backdrop-blur-md shadow-glass-sm">
            <span className="text-xs text-[#1D1D1F]/40 dark:text-white/40 uppercase tracking-widest font-bold">Total Donated</span>
            <p className="text-2xl font-extrabold mt-2 text-emerald-600 dark:text-emerald-400">{formatXlm(donorTotalDonated)}</p>
          </div>
          <div className="rounded-2xl border border-white/40 dark:border-white/10 bg-white/40 dark:bg-white/5 p-6 backdrop-blur-md shadow-glass-sm">
            <span className="text-xs text-[#1D1D1F]/40 dark:text-white/40 uppercase tracking-widest font-bold">Withdrawable Balance</span>
            <p className="text-2xl font-extrabold mt-2 text-primary-500 dark:text-primary-400">{formatXlm(totalWithdrawable)}</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-4 border-b border-black/[0.05] dark:border-white/[0.05] mb-8">
          <button
            onClick={() => setActiveTab("created")}
            className={`pb-4 px-2 text-sm font-semibold border-b-2 transition-all cursor-pointer ${
              activeTab === "created"
                ? "border-primary-500 text-primary-500"
                : "border-transparent text-[#1D1D1F]/50 dark:text-white/50 hover:text-[#1D1D1F] dark:hover:text-white"
            }`}
          >
            My Campaigns ({myCampaigns.length})
          </button>
          <button
            onClick={() => setActiveTab("backed")}
            className={`pb-4 px-2 text-sm font-semibold border-b-2 transition-all cursor-pointer ${
              activeTab === "backed"
                ? "border-primary-500 text-primary-500"
                : "border-transparent text-[#1D1D1F]/50 dark:text-white/50 hover:text-[#1D1D1F] dark:hover:text-white"
            }`}
          >
            Backed Campaigns ({backedCampaigns.length})
          </button>
        </div>

        {/* Tab Contents */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-96 rounded-2xl bg-white/40 dark:bg-white/5 animate-pulse border border-black/5 dark:border-white/5" />
            ))}
          </div>
        ) : activeTab === "created" ? (
          myCampaigns.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {myCampaigns.map((c) => (
                <CampaignCard key={c.id} campaign={c} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-white/40 dark:border-white/10 bg-white/30 dark:bg-white/5 p-16 text-center backdrop-blur-md shadow-glass-sm text-[#1D1D1F] dark:text-white">
              <p className="text-[#1D1D1F]/40 dark:text-white/40 text-sm">You haven't launched any crowdfunding campaigns yet.</p>
              <Link
                to="/create"
                className="mt-4 inline-block rounded-xl bg-primary-500 px-5 py-2.5 text-xs font-bold text-white hover:bg-primary-600 transition-all shadow-sm"
              >
                Create a Campaign
              </Link>
            </div>
          )
        ) : (
          backedCampaigns.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {backedCampaigns.map((c) => (
                <CampaignCard key={c.id} campaign={c} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-white/40 dark:border-white/10 bg-white/30 dark:bg-white/5 p-16 text-center backdrop-blur-md shadow-glass-sm text-[#1D1D1F] dark:text-white">
              <p className="text-[#1D1D1F]/40 dark:text-white/40 text-sm">You haven't backed any campaigns yet.</p>
              <Link
                to="/explore"
                className="mt-4 inline-block rounded-xl bg-primary-500 px-5 py-2.5 text-xs font-bold text-white hover:bg-primary-600 transition-all shadow-sm"
              >
                Explore Campaigns
              </Link>
            </div>
          )
        )}
      </div>
    </div>
  );
};
export default Dashboard;

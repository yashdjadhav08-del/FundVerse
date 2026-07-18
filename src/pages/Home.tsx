import React from "react";
import { Link } from "react-router-dom";
import { useCampaigns } from "../hooks/useCampaigns";
import { useWallet } from "../hooks/useWallet";
import { useEvents } from "../hooks/useEvents";
import { CampaignCard } from "../components/CampaignCard";
import { formatXlm } from "../utils/formatAmount";

export const Home: React.FC = () => {
  const { campaigns, loading } = useCampaigns();
  const { isConnected, connect } = useWallet();
  const { events } = useEvents();

  // Get top 3 featured campaigns (open and not expired)
  const featuredCampaigns = campaigns
    .filter((c) => !c.closed)
    .slice(0, 3);

  // Total raised = sum of all DonationReceived events (accurate even after withdrawal resets c.raised)
  const totalRaisedFromEvents = events
    .filter((e) => e.type === "DonationReceived")
    .reduce((acc, e) => acc + (e.data.amount ?? 0), 0);

  const activeCampaignsCount = campaigns.filter((c) => !c.closed).length;

  return (
    <div className="relative overflow-hidden bg-[#F5F5F7] dark:bg-[#060813] min-h-screen text-[#1D1D1F] dark:text-white pb-20">
      
      {/* Apple Dynamic Liquid Glass Background Blobs */}
      <div className="absolute top-[-10%] left-[-5%] w-[450px] h-[450px] bg-sky-200/40 dark:bg-sky-950/20 rounded-full blur-[120px] pointer-events-none animate-blob-1" />
      <div className="absolute top-[20%] right-[-10%] w-[550px] h-[550px] bg-purple-200/40 dark:bg-purple-950/20 rounded-full blur-[140px] pointer-events-none animate-blob-2" />
      <div className="absolute bottom-[10%] left-[5%] w-[500px] h-[500px] bg-pink-200/30 dark:bg-pink-950/15 rounded-full blur-[130px] pointer-events-none animate-blob-3" />
      <div className="absolute bottom-[-10%] right-[10%] w-[400px] h-[400px] bg-amber-100/40 dark:bg-amber-950/20 rounded-full blur-[110px] pointer-events-none animate-blob-1" />

      {/* Hero Header with Simplified Information */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-24 pb-16 text-center relative z-10">
        <h1 className="text-4xl font-extrabold sm:text-6xl tracking-tight leading-none text-[#1D1D1F] dark:text-white">
          Fund the Future of Innovation <br />
          <span className="bg-gradient-to-r from-primary-500 to-accent-500 bg-clip-text text-transparent">
            on Stellar Soroban
          </span>
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-base sm:text-lg text-[#1D1D1F]/60 dark:text-white/60 leading-relaxed font-medium">
          FundVerse is a production decentralized crowdfunding platform where creators raise XLM securely via self-executing smart contracts. No middlemen, full transparency, real-time ledger settlement.
        </p>
        <div className="mt-10 flex justify-center gap-4">
          <Link
            to="/explore"
            className="rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold px-6 py-3.5 transition-all shadow-md hover:shadow-lg text-sm cursor-pointer"
          >
            Explore Campaigns
          </Link>
          {!isConnected ? (
            <button
              onClick={connect}
              className="rounded-xl border border-black/10 dark:border-white/10 bg-white/60 dark:bg-white/5 hover:bg-white/90 dark:hover:bg-white/10 text-[#1d1d1f] dark:text-white font-semibold px-6 py-3.5 transition-all text-sm cursor-pointer shadow-sm"
            >
              Connect Wallet
            </button>
          ) : (
            <Link
              to="/create"
              className="rounded-xl border border-primary-500/20 dark:border-primary-500/10 bg-primary-500/10 dark:bg-primary-500/5 hover:bg-primary-500/20 dark:hover:bg-primary-500/10 text-primary-600 dark:text-primary-400 font-semibold px-6 py-3.5 transition-all text-sm cursor-pointer"
            >
              Start a Campaign
            </Link>
          )}
        </div>
      </section>

      {/* Trust & Stats Section */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-2xl border border-white/40 dark:border-white/10 bg-white/40 dark:bg-white/5 p-6 text-center backdrop-blur-md shadow-glass-sm">
            <span className="text-3xl font-extrabold text-primary-500 dark:text-primary-400">
              {formatXlm(totalRaisedFromEvents)}
            </span>
            <p className="text-xs text-[#1D1D1F]/50 dark:text-white/50 uppercase tracking-widest mt-2 font-bold">Total Funds Raised</p>
          </div>
          <div className="rounded-2xl border border-white/40 dark:border-white/10 bg-white/40 dark:bg-white/5 p-6 text-center backdrop-blur-md shadow-glass-sm">
            <span className="text-3xl font-extrabold text-primary-500 dark:text-primary-400">
              {campaigns.length}
            </span>
            <p className="text-xs text-[#1D1D1F]/50 dark:text-white/50 uppercase tracking-widest mt-2 font-bold">Total Projects Launched</p>
          </div>
          <div className="rounded-2xl border border-white/40 dark:border-white/10 bg-white/40 dark:bg-white/5 p-6 text-center backdrop-blur-md shadow-glass-sm">
            <span className="text-3xl font-extrabold text-primary-500 dark:text-primary-400">
              {activeCampaignsCount}
            </span>
            <p className="text-xs text-[#1D1D1F]/50 dark:text-white/50 uppercase tracking-widest mt-2 font-bold">Active Fundings</p>
          </div>
        </div>
      </section>

      {/* Featured Projects Grid */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 relative z-10">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-bold font-sans text-[#1D1D1F] dark:text-white">Featured Campaigns</h2>
          <Link to="/explore" className="text-xs font-bold text-primary-500 dark:text-primary-400 hover:underline">
            View All Campaigns →
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-96 rounded-2xl bg-white/40 dark:bg-white/5 animate-pulse border border-black/5 dark:border-white/5" />
            ))}
          </div>
        ) : featuredCampaigns.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredCampaigns.map((c) => (
              <CampaignCard key={c.id} campaign={c} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-white/40 dark:border-white/10 bg-white/30 dark:bg-white/5 p-12 text-center text-[#1D1D1F]/40 dark:text-white/40 backdrop-blur-md">
            No active crowdfunding campaigns found. Be the first to launch one!
          </div>
        )}
      </section>

      {/* How it Works Section */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 border-t border-black/[0.05] dark:border-white/[0.05] mt-10 relative z-10">
        <h2 className="text-3xl font-extrabold text-center mb-12 text-[#1D1D1F] dark:text-white">How FundVerse Works</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-2xl bg-primary-500/10 dark:bg-primary-500/5 border border-primary-500/20 dark:border-primary-500/10 flex items-center justify-center text-primary-500 dark:text-primary-400 text-lg font-bold mb-4 shadow-sm">
              1
            </div>
            <h3 className="font-bold text-base text-[#1D1D1F] dark:text-white">Connect Wallet</h3>
            <p className="text-xs text-[#1D1D1F]/50 dark:text-white/50 mt-2 px-4 leading-relaxed font-medium">
              Connect your favorite Stellar wallet (Freighter, Albedo, Lobstr, xBull) in seconds.
            </p>
          </div>
          <div className="flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-2xl bg-primary-500/10 dark:bg-primary-500/5 border border-primary-500/20 dark:border-primary-500/10 flex items-center justify-center text-primary-500 dark:text-primary-400 text-lg font-bold mb-4 shadow-sm">
              2
            </div>
            <h3 className="font-bold text-base text-[#1D1D1F] dark:text-white">Create Campaign</h3>
            <p className="text-xs text-[#1D1D1F]/50 dark:text-white/50 mt-2 px-4 leading-relaxed font-medium">
              Define your title, target goal, deadline, and story on-chain.
            </p>
          </div>
          <div className="flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-2xl bg-primary-500/10 dark:bg-primary-500/5 border border-primary-500/20 dark:border-primary-500/10 flex items-center justify-center text-primary-500 dark:text-primary-400 text-lg font-bold mb-4 shadow-sm">
              3
            </div>
            <h3 className="font-bold text-base text-[#1D1D1F] dark:text-white">Raise XLM</h3>
            <p className="text-xs text-[#1D1D1F]/50 dark:text-white/50 mt-2 px-4 leading-relaxed font-medium">
              Share your campaign. Supporters pledge funds directly to the smart contract.
            </p>
          </div>
          <div className="flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-2xl bg-primary-500/10 dark:bg-primary-500/5 border border-primary-500/20 dark:border-primary-500/10 flex items-center justify-center text-primary-500 dark:text-primary-400 text-lg font-bold mb-4 shadow-sm">
              4
            </div>
            <h3 className="font-bold text-base text-[#1D1D1F] dark:text-white">Secure Settlements</h3>
            <p className="text-xs text-[#1D1D1F]/50 dark:text-white/50 mt-2 px-4 leading-relaxed font-medium">
              Withdraw raised funds directly to your wallet once goals are achieved or closed.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
export default Home;

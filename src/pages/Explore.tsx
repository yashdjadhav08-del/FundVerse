import React, { useState, useMemo } from "react";
import { useCampaigns } from "../hooks/useCampaigns";
import { CampaignCard } from "../components/CampaignCard";
import { CATEGORIES } from "../config/constants";
import { isExpired } from "../utils/formatDate";

export const Explore: React.FC = () => {
  const { campaigns, loading } = useCampaigns();
  
  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [sortBy, setSortBy] = useState<string>("newest"); // "newest", "goal-asc", "goal-desc", "progress-desc"
  const [showActiveOnly, setShowActiveOnly] = useState<boolean>(true);

  // Compute filtered & sorted campaigns list
  const processedCampaigns = useMemo(() => {
    let list = [...campaigns];

    // 1. Filter by active status
    if (showActiveOnly) {
      list = list.filter((c) => !c.closed && !isExpired(c.deadline));
    }

    // 2. Filter by category
    if (selectedCategory !== "All") {
      list = list.filter((c) => c.category === selectedCategory);
    }

    // 3. Filter by search query (title / description)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q) ||
          c.owner.toLowerCase().includes(q)
      );
    }

    // 4. Sort
    list.sort((a, b) => {
      if (sortBy === "newest") {
        return b.id - a.id;
      }
      if (sortBy === "goal-asc") {
        return a.goal - b.goal;
      }
      if (sortBy === "goal-desc") {
        return b.goal - a.goal;
      }
      if (sortBy === "progress-desc") {
        const progressA = a.goal > 0 ? a.raised / a.goal : 0;
        const progressB = b.goal > 0 ? b.raised / b.goal : 0;
        return progressB - progressA;
      }
      return 0;
    });

    return list;
  }, [campaigns, showActiveOnly, selectedCategory, searchQuery, sortBy]);

  return (
    <div className="bg-[#F5F5F7] dark:bg-[#060813] min-h-screen text-[#1D1D1F] dark:text-white py-12 relative overflow-hidden">
      
      {/* Background Blobs for Liquid Glass aesthetics */}
      <div className="absolute top-[-10%] left-[-5%] w-[450px] h-[450px] bg-sky-200/30 dark:bg-sky-950/15 rounded-full blur-[120px] pointer-events-none animate-blob-1" />
      <div className="absolute bottom-[10%] right-[-10%] w-[550px] h-[550px] bg-purple-200/30 dark:bg-purple-950/15 rounded-full blur-[140px] pointer-events-none animate-blob-2" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Header Title */}
        <div className="mb-10 text-center md:text-left">
          <h2 className="text-3xl font-extrabold font-sans text-[#1D1D1F] dark:text-white">Explore Campaigns</h2>
          <p className="text-sm text-[#1D1D1F]/50 dark:text-white/50 mt-2">
            Discover and support boundary-pushing creators on Stellar Testnet.
          </p>
        </div>

        {/* Filter Controls Row */}
        <div className="flex flex-col gap-6 rounded-2xl border border-white/40 dark:border-white/10 bg-white/40 dark:bg-white/5 p-6 backdrop-blur-md shadow-glass-sm mb-10">
          
          {/* Search and Sort inputs */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-6 relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by campaign title, description or owner..."
                className="w-full rounded-xl border border-black/10 dark:border-white/10 bg-white/60 dark:bg-white/5 hover:bg-white/95 dark:hover:bg-white/10 px-4 py-3 text-sm text-[#1D1D1F] dark:text-white placeholder-[#1D1D1F]/30 dark:placeholder-white/30 focus:outline-none focus:border-primary-500 transition-all shadow-sm"
              />
            </div>
            
            <div className="md:col-span-3">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full rounded-xl border border-black/10 dark:border-white/10 bg-white/60 dark:bg-white/5 hover:bg-white/95 dark:hover:bg-white/10 px-4 py-3 text-sm text-[#1D1D1F] dark:text-white focus:outline-none focus:border-primary-500 transition-all cursor-pointer shadow-sm"
              >
                <option value="newest" className="bg-white dark:bg-[#0e1222] text-[#1D1D1F] dark:text-white">Newest First</option>
                <option value="goal-asc" className="bg-white dark:bg-[#0e1222] text-[#1D1D1F] dark:text-white">Goal: Low to High</option>
                <option value="goal-desc" className="bg-white dark:bg-[#0e1222] text-[#1D1D1F] dark:text-white">Goal: High to Low</option>
                <option value="progress-desc" className="bg-white dark:bg-[#0e1222] text-[#1D1D1F] dark:text-white">Highest Progress</option>
              </select>
            </div>

            <div className="md:col-span-3 flex items-center justify-between border border-black/10 dark:border-white/10 bg-white/60 dark:bg-white/5 rounded-xl px-4 py-3 shadow-sm">
              <label htmlFor="active-toggle" className="text-xs font-bold text-[#1D1D1F]/50 dark:text-white/50 cursor-pointer">
                Active Campaigns Only
              </label>
              <input
                id="active-toggle"
                type="checkbox"
                checked={showActiveOnly}
                onChange={(e) => setShowActiveOnly(e.target.checked)}
                className="w-4 h-4 rounded text-primary-500 bg-white border-black/10 cursor-pointer"
              />
            </div>
          </div>

          {/* Categories Horizontal scrolling Selector */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-black/5 dark:scrollbar-thumb-white/5">
            <button
              onClick={() => setSelectedCategory("All")}
              className={`rounded-lg px-4 py-1.5 text-xs font-bold tracking-wide transition-all cursor-pointer shadow-sm ${
                selectedCategory === "All"
                  ? "bg-primary-500 text-white"
                  : "bg-white/60 dark:bg-white/5 border border-black/[0.08] dark:border-white/10 text-[#1D1D1F]/60 dark:text-white/60 hover:text-[#1D1D1F] dark:hover:text-white"
              }`}
            >
              All
            </button>
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-lg px-4 py-1.5 text-xs font-bold tracking-wide transition-all cursor-pointer shadow-sm whitespace-nowrap ${
                  selectedCategory === cat
                    ? "bg-primary-500 text-white"
                    : "bg-white/60 dark:bg-white/5 border border-black/[0.08] dark:border-white/10 text-[#1D1D1F]/60 dark:text-white/60 hover:text-[#1D1D1F] dark:hover:text-white"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Campaign cards grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-96 rounded-2xl bg-white/40 dark:bg-white/5 animate-pulse border border-black/5 dark:border-white/5" />
            ))}
          </div>
        ) : processedCampaigns.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {processedCampaigns.map((c) => (
              <CampaignCard key={c.id} campaign={c} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-white/40 dark:border-white/10 bg-white/40 dark:bg-white/5 p-16 text-center backdrop-blur-md shadow-glass-sm">
            <p className="text-[#1D1D1F]/40 dark:text-white/40 text-sm">No campaigns match your selected search criteria.</p>
            <button
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("All");
                setShowActiveOnly(false);
              }}
              className="mt-4 rounded-xl bg-primary-500/10 border border-primary-500/20 text-primary-600 px-5 py-2 text-xs font-bold hover:bg-primary-500 hover:text-white transition-all cursor-pointer"
            >
              Clear Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
export default Explore;

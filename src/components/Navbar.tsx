import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useWallet } from "../hooks/useWallet";
import { useTheme } from "../hooks/useTheme";
import { truncateAddress } from "../utils/truncateAddress";
import { formatXlm } from "../utils/formatAmount";

export const Navbar: React.FC = () => {
  const { walletAddress, walletBalance, isConnected, connect, disconnect } = useWallet();
  const { theme, toggleTheme } = useTheme();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="sticky top-0 z-40 w-full border-b border-black/[0.05] dark:border-white/[0.05] bg-white/70 dark:bg-[#060813]/70 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo Brand */}
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2">
              <span className="bg-gradient-to-r from-primary-500 to-accent-500 bg-clip-text text-2xl font-extrabold tracking-wider text-transparent font-sans">
                FundVerse
              </span>
            </Link>
            
            {/* Nav Items */}
            <div className="hidden md:flex items-center gap-6">
              <Link
                to="/"
                className={`flex items-center gap-1.5 text-sm font-medium transition-colors ${
                  isActive("/") 
                    ? "text-primary-500 font-semibold" 
                    : "text-[#1d1d1f]/70 dark:text-white/70 hover:text-[#1d1d1f] dark:hover:text-white"
                }`}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-4 h-4"
                >
                  <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                  <polyline points="9 22 9 12 15 12 15 22" />
                </svg>
                Home
              </Link>
              <Link
                to="/explore"
                className={`text-sm font-medium transition-colors ${
                  isActive("/explore") 
                    ? "text-primary-500 font-semibold" 
                    : "text-[#1d1d1f]/70 dark:text-white/70 hover:text-[#1d1d1f] dark:hover:text-white"
                }`}
              >
                Explore Campaigns
              </Link>
              {isConnected && (
                <>
                  <Link
                    to="/dashboard"
                    className={`text-sm font-medium transition-colors ${
                      isActive("/dashboard") 
                        ? "text-primary-500 font-semibold" 
                        : "text-[#1d1d1f]/70 dark:text-white/70 hover:text-[#1d1d1f] dark:hover:text-white"
                    }`}
                  >
                    Dashboard
                  </Link>
                  <Link
                    to="/create"
                    className={`text-sm font-medium transition-colors ${
                      isActive("/create") 
                        ? "text-primary-500 font-semibold" 
                        : "text-[#1d1d1f]/70 dark:text-white/70 hover:text-[#1d1d1f] dark:hover:text-white"
                    }`}
                  >
                    Create Campaign
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Connection Profile Actions */}
          <div className="flex items-center gap-4">
            
            {/* Theme Toggle Button */}
            <button
              onClick={toggleTheme}
              className="rounded-xl border border-black/10 dark:border-white/10 bg-white/60 dark:bg-white/5 hover:bg-white/95 dark:hover:bg-white/10 p-2.5 text-[#1d1d1f] dark:text-white transition-all cursor-pointer shadow-glass-sm"
              aria-label="Toggle Theme"
            >
              {theme === "light" ? (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-4 h-4"
                >
                  <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
                </svg>
              ) : (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-4 h-4"
                >
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2" />
                  <path d="M12 20v2" />
                  <path d="m4.93 4.93 1.41 1.41" />
                  <path d="m17.66 17.66 1.41 1.41" />
                  <path d="M2 12h2" />
                  <path d="M20 12h2" />
                  <path d="m6.34 17.66-1.41 1.41" />
                  <path d="m19.07 4.93-1.41 1.41" />
                </svg>
              )}
            </button>

            {isConnected && walletAddress ? (
              <div className="relative">
                <button
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="flex items-center gap-3 rounded-full border border-black/10 dark:border-white/10 bg-white/80 dark:bg-white/5 hover:bg-white/95 dark:hover:bg-white/10 p-1.5 pl-4 pr-3 text-[#1d1d1f] dark:text-white transition-all cursor-pointer shadow-glass-sm"
                >
                  <div className="flex flex-col items-end">
                    <span className="text-[10px] text-[#1d1d1f]/40 dark:text-white/40 font-medium">Balance</span>
                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      {walletBalance !== null ? formatXlm(walletBalance) : "0.00 XLM"}
                    </span>
                  </div>
                  <div className="h-7 w-[1px] bg-black/10 dark:bg-white/10" />
                  <span className="text-sm font-medium text-[#1d1d1f] dark:text-white">
                    {truncateAddress(walletAddress, 4)}
                  </span>
                  <span className="text-xs text-[#1d1d1f]/40 dark:text-white/40">▼</span>
                </button>

                {dropdownOpen && (
                  <div className="absolute right-0 mt-2 w-48 rounded-xl border border-black/10 dark:border-white/10 bg-white/90 dark:bg-[#0e1222]/90 p-2 shadow-glass backdrop-blur-xl text-[#1d1d1f] dark:text-white">
                    <Link
                      to="/dashboard"
                      onClick={() => setDropdownOpen(false)}
                      className="block rounded-lg px-4 py-2 text-sm text-[#1d1d1f]/80 dark:text-white/80 hover:bg-black/5 dark:hover:bg-white/5 hover:text-[#1d1d1f] dark:hover:text-white transition-all"
                    >
                      My Dashboard
                    </Link>
                    <Link
                      to="/create"
                      onClick={() => setDropdownOpen(false)}
                      className="block rounded-lg px-4 py-2 text-sm text-[#1d1d1f]/80 dark:text-white/80 hover:bg-black/5 dark:hover:bg-white/5 hover:text-[#1d1d1f] dark:hover:text-white transition-all"
                    >
                      New Campaign
                    </Link>
                    <div className="my-1 h-[1px] bg-black/10 dark:bg-white/10" />
                    <button
                      onClick={() => {
                        setDropdownOpen(false);
                        disconnect();
                      }}
                      className="w-full text-left rounded-lg px-4 py-2 text-sm text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 hover:text-rose-700 dark:hover:text-rose-300 transition-all cursor-pointer font-medium"
                    >
                      Disconnect Wallet
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={connect}
                className="rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold text-sm px-6 py-2.5 transition-all duration-300 hover:shadow-[0_4px_16px_rgba(0,113,227,0.3)] cursor-pointer"
              >
                Connect Wallet
              </button>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};
export default Navbar;

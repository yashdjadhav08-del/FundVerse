import React from "react";
import { Link } from "react-router-dom";

export const Footer: React.FC = () => {
  return (
    <footer className="w-full border-t border-black/[0.05] dark:border-white/[0.05] bg-white/20 dark:bg-black/20 py-10 mt-auto backdrop-blur-md text-[#1d1d1f] dark:text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col items-center md:items-start gap-2">
            <span className="text-lg font-bold bg-gradient-to-r from-primary-500 to-accent-500 bg-clip-text text-transparent">
              FundVerse
            </span>
            <p className="text-xs text-[#1d1d1f]/50 dark:text-white/50">
              Decentralized crowdfunding powered by Stellar Soroban smart contracts.
            </p>
          </div>

          <div className="flex items-center gap-6">
            <Link to="/explore" className="text-xs text-[#1d1d1f]/60 dark:text-white/60 hover:text-[#1d1d1f] dark:hover:text-white transition-colors font-medium">
              Explore
            </Link>
            <a 
              href="https://stellar.org" 
              target="_blank" 
              rel="noreferrer" 
              className="text-xs text-[#1d1d1f]/60 dark:text-white/60 hover:text-[#1d1d1f] dark:hover:text-white transition-colors font-medium"
            >
              Stellar Network ↗
            </a>
          </div>
        </div>

        <div className="mt-8 border-t border-black/[0.05] dark:border-white/[0.05] pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-[10px] text-[#1d1d1f]/40 dark:text-white/40">
            © {new Date().getFullYear()} FundVerse. All rights reserved. Built for Stellar Journey to Mastery Level 2.
          </p>
          <div className="flex items-center gap-2">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[10px] text-[#1d1d1f]/50 dark:text-white/50 font-medium">Stellar Testnet Status: Active</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
export default Footer;

import React from "react";
import { Link } from "react-router-dom";
import { Campaign } from "../types/campaign";
import { truncateAddress } from "../utils/truncateAddress";
import { formatXlm } from "../utils/formatAmount";
import { getDaysLeft, isExpired } from "../utils/formatDate";
import { calculateProgress } from "../utils/calculateProgress";

interface CampaignCardProps {
  campaign: Campaign;
}

export const CampaignCard: React.FC<CampaignCardProps> = ({ campaign }) => {
  const { id, owner, title, description, category, goal, raised, closed, deadline, imageUrl } = campaign;

  const progress = calculateProgress(raised, goal);
  const daysLeft = getDaysLeft(deadline);
  const expired = isExpired(deadline);

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/40 dark:border-white/10 bg-white/50 dark:bg-[#0e1222]/50 backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-white/80 dark:hover:border-white/20 hover:bg-white/85 dark:hover:bg-[#0e1222]/70 shadow-glass-sm hover:shadow-glass">
      {/* Banner Cover Image */}
      <div className="relative h-48 w-full overflow-hidden bg-slate-100 dark:bg-slate-900">
        <img
          src={imageUrl || "https://images.unsplash.com/photo-1543269865-cbf427effbad?q=80&w=600&auto=format&fit=crop"}
          alt={title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-103"
          onError={(e) => {
            (e.target as HTMLImageElement).src =
              "https://images.unsplash.com/photo-1543269865-cbf427effbad?q=80&w=600&auto=format&fit=crop";
          }}
        />
        {/* Category Tag */}
        <span className="absolute top-4 left-4 rounded-full border border-black/5 dark:border-white/5 bg-white/80 dark:bg-[#0e1222]/80 backdrop-blur-md px-3 py-1 text-xs font-semibold text-primary-600 dark:text-primary-400">
          {category}
        </span>

        {/* Closed/Expired Badge overlay */}
        {closed && (
          <span className="absolute top-4 right-4 rounded-full bg-rose-500/90 backdrop-blur-md px-3 py-1 text-xs font-bold text-white uppercase tracking-wider">
            Closed
          </span>
        )}
        {!closed && expired && (
          <span className="absolute top-4 right-4 rounded-full bg-amber-500/90 backdrop-blur-md px-3 py-1 text-xs font-bold text-white uppercase tracking-wider">
            Expired
          </span>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-5">
        <span className="text-[10px] uppercase tracking-wider text-[#1d1d1f]/40 dark:text-white/40 font-medium">
          By {truncateAddress(owner, 5)}
        </span>
        <h4 className="mt-1.5 text-lg font-bold text-[#1d1d1f] dark:text-white line-clamp-1 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
          {title}
        </h4>
        <p className="mt-2 text-xs text-[#1d1d1f]/60 dark:text-white/60 line-clamp-2 leading-relaxed">
          {description}
        </p>

        {/* Progress Section */}
        <div className="mt-5 flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-[#1d1d1f]/50 dark:text-white/50">Progress</span>
            <span className="text-primary-500 dark:text-primary-400">{progress}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-black/5 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-primary-500 to-accent-500 transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Stats Row */}
        <div className="mt-5 grid grid-cols-2 gap-4 border-t border-black/[0.05] dark:border-white/[0.05] pt-4">
          <div>
            <span className="text-[10px] uppercase text-[#1d1d1f]/40 dark:text-white/40 font-medium">Raised</span>
            <p className="text-sm font-extrabold text-[#1d1d1f] dark:text-white mt-0.5">{formatXlm(raised)}</p>
          </div>
          <div>
            <span className="text-[10px] uppercase text-[#1d1d1f]/40 dark:text-white/40 font-medium">Target</span>
            <p className="text-sm font-bold text-[#1d1d1f]/80 dark:text-white/80 mt-0.5">{formatXlm(goal)}</p>
          </div>
        </div>

        {/* Footer Details Action button */}
        <div className="mt-6 border-t border-black/[0.05] dark:border-white/[0.05] pt-4 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {closed ? (
              <span className="text-xs font-bold text-rose-500 dark:text-rose-400">Closed</span>
            ) : expired ? (
              <span className="text-xs font-bold text-amber-500 dark:text-amber-400">Ended</span>
            ) : daysLeft > 0 ? (
              <>
                <span className="text-xs font-bold text-[#1d1d1f]/80 dark:text-white/80">{daysLeft}</span>
                <span className="text-xs text-[#1d1d1f]/40 dark:text-white/40">{daysLeft === 1 ? "day left" : "days left"}</span>
              </>
            ) : (
              <span className="text-xs font-bold text-amber-500 dark:text-amber-400">Ending today</span>
            )}
          </div>
          <Link
            to={`/campaign/${id}`}
            className="rounded-xl bg-primary-500 hover:bg-primary-600 text-white px-4 py-2 text-xs font-semibold transition-all shadow-glass-sm"
          >
            View Details
          </Link>
        </div>
      </div>
    </div>
  );
};
export default CampaignCard;

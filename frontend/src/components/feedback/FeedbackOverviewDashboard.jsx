import React from 'react';
import { Star, Train, BarChart3 } from 'lucide-react';

const BREAKDOWN_CATEGORIES = [
  { key: 'averageRating', label: 'Overall Experience', barClass: 'bg-[#059669]' },
  { key: 'punctualityRating', label: 'Punctuality', barClass: 'bg-[#2563EB]' },
  { key: 'cleanlinessRating', label: 'Cleanliness', barClass: 'bg-[#059669]' },
  { key: 'comfortRating', label: 'Comfort', barClass: 'bg-[#2563EB]' },
  { key: 'staffServiceRating', label: 'Staff Service', barClass: 'bg-[#059669]' },
];

const FeedbackOverviewDashboard = ({ summary, selectedTrain, loading = false }) => {
  if (loading) {
    return (
      <section className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-7 shadow-sm animate-pulse">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-4">
            <div className="h-4 w-32 bg-slate-200 rounded" />
            <div className="h-12 w-28 bg-slate-200 rounded" />
            <div className="h-4 w-44 bg-slate-100 rounded" />
            <div className="space-y-2 pt-2">
              {[5, 4, 3, 2, 1].map((n) => (
                <div key={n} className="h-2.5 w-full bg-slate-100 rounded-full" />
              ))}
            </div>
          </div>
          <div className="lg:col-span-7 space-y-4">
            <div className="h-4 w-40 bg-slate-200 rounded" />
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="space-y-1.5">
                <div className="h-3 w-48 bg-slate-100 rounded" />
                <div className="h-2.5 w-full bg-slate-100 rounded-full" />
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  const totalReviews = summary?.totalReviews || 0;
  const averageRating = summary?.averageRating || 0;
  const distribution = summary?.distribution || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

  if (totalReviews === 0) {
    return (
      <section className="bg-white rounded-2xl border border-slate-200/90 p-8 sm:p-10 shadow-sm text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-[#F5F7FA] border border-slate-200 flex items-center justify-center mx-auto">
          <Train className="w-6 h-6 text-[#059669]" />
        </div>
        <h2 className="text-lg font-extrabold text-[#101D2B]">
          {selectedTrain ? `${selectedTrain.trainName} (#${selectedTrain.trainNumber})` : 'Selected Train'} — No Reviews Yet
        </h2>
        <p className="text-sm text-[#64748B] max-w-md mx-auto">
          Be the first passenger to review this train.
        </p>
      </section>
    );
  }

  return (
    <section className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-7 shadow-[0_10px_32px_-14px_rgba(16,29,43,0.08)]">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Overall Rating + Distribution Analytics */}
        <div className="lg:col-span-5 space-y-5 lg:pr-6 lg:border-r border-slate-100">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] block">
              Overall Train Rating
            </span>
            <div className="flex items-baseline gap-2.5 mt-2">
              <span className="text-4xl sm:text-5xl font-black text-[#101D2B] tabular-nums">
                {averageRating.toFixed(1)}
              </span>
              <span className="text-sm font-semibold text-[#64748B]">/ 5.0</span>
            </div>

            <div className="flex items-center gap-1 mt-2" aria-label={`Average rating ${averageRating} out of 5`}>
              {[1, 2, 3, 4, 5].map((star) => {
                const filled = star <= Math.round(averageRating);
                return (
                  <Star
                    key={star}
                    className={`w-4 h-4 ${
                      filled ? 'text-amber-400 fill-amber-400' : 'text-slate-200 fill-slate-200'
                    }`}
                  />
                );
              })}
              <span className="text-xs font-semibold text-[#64748B] ml-2">
                Based on {totalReviews} {totalReviews === 1 ? 'review' : 'reviews'}
              </span>
            </div>
          </div>

          {/* Rating Distribution Bars (Real MongoDB Counts) */}
          <div className="pt-4 border-t border-slate-100 space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#64748B] mb-2">
              <BarChart3 className="w-3.5 h-3.5 text-[#2563EB]" />
              <span>Rating Distribution</span>
            </div>
            {[5, 4, 3, 2, 1].map((star) => {
              const count = distribution[star] || 0;
              const pct = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
              return (
                <div key={star} className="flex items-center gap-2.5 text-xs">
                  <span className="w-8 font-semibold text-[#101D2B] flex items-center gap-0.5 tabular-nums">
                    {star}
                    <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                  </span>
                  <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#059669] rounded-full transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-10 text-right font-mono text-[11px] text-[#64748B] tabular-nums">
                    {count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Category Rating Breakdown */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
              Category Rating Breakdown
            </span>
            <span className="text-[11px] font-medium text-[#64748B]">
              Aggregated passenger scores
            </span>
          </div>

          <div className="space-y-3.5">
            {BREAKDOWN_CATEGORIES.map((cat) => {
              const val = Number(summary?.[cat.key] || 0);
              const pct = Math.min(100, Math.max(0, (val / 5) * 100));
              return (
                <div key={cat.key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="font-semibold text-[#101D2B]">{cat.label}</span>
                    <span className="font-bold text-[#101D2B] tabular-nums">
                      {val.toFixed(1)}{' '}
                      <span className="text-xs font-normal text-[#64748B]">/ 5</span>
                    </span>
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${cat.barClass}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default FeedbackOverviewDashboard;

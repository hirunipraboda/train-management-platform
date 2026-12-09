import React, { useState, useMemo } from 'react';
import {
  Star,
  Train,
  Calendar,
  Ticket,
  Clock,
  Sparkles,
  Armchair,
  Users,
  AlertCircle,
  RefreshCw,
  ArrowUpDown,
} from 'lucide-react';

const STAR_FILTERS = [
  { value: 'ALL', label: 'All Reviews' },
  { value: '5', label: '5 Stars' },
  { value: '4', label: '4 Stars' },
  { value: '3', label: '3 Stars' },
  { value: '2', label: '2 Stars' },
  { value: '1', label: '1 Star' },
];

const PassengerReviewsSection = ({
  reviews = [],
  selectedTrain,
  loading = false,
  error = '',
  onRetry,
}) => {
  const [starFilter, setStarFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('recent');

  const filteredAndSorted = useMemo(() => {
    const filtered = reviews.filter((r) => {
      if (starFilter === 'ALL') return true;
      return Number(r.rating) === Number(starFilter);
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'highest') {
        return (b.rating || 0) - (a.rating || 0);
      }
      if (sortBy === 'lowest') {
        return (a.rating || 0) - (b.rating || 0);
      }
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });
  }, [reviews, starFilter, sortBy]);

  return (
    <section className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#101D2B] tracking-tight">
            Passenger Experiences
          </h2>
          <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
            Discover what other passengers think about their railway journeys.
          </p>
        </div>

        {/* Sort Control */}
        <div className="inline-flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs self-start md:self-auto">
          <ArrowUpDown className="w-3.5 h-3.5 text-[#64748B]" />
          <select
            aria-label="Sort passenger reviews"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="bg-transparent font-semibold text-[#101D2B] focus:outline-none cursor-pointer"
          >
            <option value="recent">Most Recent</option>
            <option value="highest">Highest Rated</option>
            <option value="lowest">Lowest Rated</option>
          </select>
        </div>
      </div>

      {/* Star Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {STAR_FILTERS.map((f) => {
          const active = starFilter === f.value;
          return (
            <button
              key={f.value}
              type="button"
              onClick={() => setStarFilter(f.value)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                active
                  ? 'bg-[#101D2B] text-white border-[#101D2B] shadow-sm'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Error State */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white border border-red-200 text-xs font-bold text-red-700 hover:bg-red-100 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          )}
        </div>
      )}

      {/* Loading Skeletons */}
      {loading && (
        <div className="space-y-4">
          {[1, 2].map((idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-sm animate-pulse space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="h-4 w-36 bg-slate-200 rounded" />
                <div className="h-4 w-24 bg-slate-100 rounded" />
              </div>
              <div className="h-3 w-full bg-slate-100 rounded" />
              <div className="h-3 w-3/4 bg-slate-100 rounded" />
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && filteredAndSorted.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-10 text-center space-y-2.5 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-[#F5F7FA] border border-slate-200 flex items-center justify-center mx-auto">
            <Train className="w-6 h-6 text-[#64748B]" />
          </div>
          <h3 className="text-base font-extrabold text-[#101D2B]">
            No feedback available yet.
          </h3>
          <p className="text-xs sm:text-sm text-[#64748B] max-w-md mx-auto">
            {starFilter !== 'ALL'
              ? `No ${starFilter}-star reviews match the current filter. Try selecting "All Reviews".`
              : 'Be the first passenger to share your experience.'}
          </p>
        </div>
      )}

      {/* Review Cards */}
      {!loading && !error && filteredAndSorted.length > 0 && (
        <div className="space-y-4">
          {filteredAndSorted.map((rev) => {
            const trainObj = typeof rev.trainId === 'object' && rev.trainId ? rev.trainId : selectedTrain;
            const submittedDate = rev.createdAt
              ? new Date(rev.createdAt).toLocaleDateString('en-GB', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })
              : '';

            return (
              <article
                key={rev._id}
                className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-sm hover:border-slate-300 transition-all space-y-4"
              >
                {/* Top Row: Stars & Submission Date */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`w-4 h-4 ${
                            star <= (rev.rating || 0)
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-slate-200 fill-slate-200'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-sm font-extrabold text-[#101D2B] tabular-nums">
                      {Number(rev.rating || 0).toFixed(1)}
                    </span>
                  </div>

                  {submittedDate && (
                    <span className="text-xs text-[#64748B]">
                      Submitted {submittedDate}
                    </span>
                  )}
                </div>

                {/* Comment */}
                {rev.comment ? (
                  <p className="text-sm text-[#101D2B] leading-relaxed">
                    {rev.comment}
                  </p>
                ) : (
                  <p className="text-xs italic text-[#64748B]">
                    No written comment provided.
                  </p>
                )}

                {/* Individual Category Ratings */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                  <div className="px-3 py-2 rounded-xl bg-[#F5F7FA] border border-slate-200/70 text-xs flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-[#64748B]">
                      <Clock className="w-3 h-3 text-[#2563EB]" />
                      Punctuality
                    </span>
                    <strong className="text-[#101D2B] tabular-nums">{rev.punctualityRating}/5</strong>
                  </div>
                  <div className="px-3 py-2 rounded-xl bg-[#F5F7FA] border border-slate-200/70 text-xs flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-[#64748B]">
                      <Sparkles className="w-3 h-3 text-[#059669]" />
                      Cleanliness
                    </span>
                    <strong className="text-[#101D2B] tabular-nums">{rev.cleanlinessRating}/5</strong>
                  </div>
                  <div className="px-3 py-2 rounded-xl bg-[#F5F7FA] border border-slate-200/70 text-xs flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-[#64748B]">
                      <Armchair className="w-3 h-3 text-[#2563EB]" />
                      Comfort
                    </span>
                    <strong className="text-[#101D2B] tabular-nums">{rev.comfortRating}/5</strong>
                  </div>
                  <div className="px-3 py-2 rounded-xl bg-[#F5F7FA] border border-slate-200/70 text-xs flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-[#64748B]">
                      <Users className="w-3 h-3 text-[#059669]" />
                      Staff
                    </span>
                    <strong className="text-[#101D2B] tabular-nums">{rev.staffServiceRating}/5</strong>
                  </div>
                </div>

                {/* Metadata Footer: Train, Travel Date, Travel Class */}
                <div className="flex flex-wrap items-center gap-2.5 pt-2 text-xs text-[#64748B]">
                  {trainObj && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F5F7FA] border border-slate-200/80 font-semibold text-[#101D2B]">
                      <Train className="w-3.5 h-3.5 text-[#059669]" />
                      <span>
                        {trainObj.trainName} (#{trainObj.trainNumber})
                      </span>
                    </span>
                  )}

                  {rev.travelDate && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F5F7FA] border border-slate-200/80">
                      <Calendar className="w-3.5 h-3.5 text-[#2563EB]" />
                      <span>Travel Date: {rev.travelDate}</span>
                    </span>
                  )}

                  {rev.travelClass && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F5F7FA] border border-slate-200/80">
                      <Ticket className="w-3.5 h-3.5 text-[#059669]" />
                      <span>{rev.travelClass}</span>
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default PassengerReviewsSection;

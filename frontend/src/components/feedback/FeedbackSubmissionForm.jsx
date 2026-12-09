import React, { useState } from 'react';
import TrainSearchSelect from './TrainSearchSelect';
import {
  Star,
  Clock,
  Sparkles,
  Armchair,
  Users,
  Award,
  Calendar,
  Ticket,
  Send,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

const RATING_LABELS = {
  1: '1 – Poor',
  2: '2 – Fair',
  3: '3 – Average',
  4: '4 – Good',
  5: '5 – Excellent',
};

const StarSelector = ({ value, onChange, size = 'md', ariaLabelPrefix = 'Rate' }) => {
  const [hoverVal, setHoverVal] = useState(0);
  const activeVal = hoverVal || value;
  const starSize = size === 'lg' ? 'w-7 h-7 sm:w-8 sm:h-8' : 'w-5 h-5';

  return (
    <div
      className="inline-flex items-center gap-1 sm:gap-1.5"
      onMouseLeave={() => setHoverVal(0)}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= activeVal;
        return (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            onMouseEnter={() => setHoverVal(star)}
            aria-label={`${ariaLabelPrefix} ${star} out of 5`}
            className="p-1 rounded-lg transition-transform duration-150 hover:scale-110 active:scale-95 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30"
          >
            <Star
              className={`${starSize} transition-colors duration-150 ${
                filled
                  ? 'text-amber-400 fill-amber-400'
                  : 'text-slate-200 fill-slate-100 hover:text-amber-200'
              }`}
            />
          </button>
        );
      })}
    </div>
  );
};

const FeedbackSubmissionForm = ({
  trains,
  trainsLoading,
  selectedTrainId,
  onSelectTrain,
  travelDate,
  onChangeTravelDate,
  travelClass,
  onChangeTravelClass,
  overallRating,
  onChangeOverallRating,
  punctuality,
  onChangePunctuality,
  cleanliness,
  onChangeCleanliness,
  comfort,
  onChangeComfort,
  staffService,
  onChangeStaffService,
  comment,
  onChangeComment,
  submitting,
  successNotice,
  errorNotice,
  onSubmit,
}) => {
  const categories = [
    {
      id: 'overall',
      title: 'Overall Experience',
      subtitle: 'How satisfied were you with your journey?',
      icon: Award,
      value: overallRating,
      onChange: onChangeOverallRating,
    },
    {
      id: 'punctuality',
      title: 'Punctuality',
      subtitle: 'Did the train arrive and depart on time?',
      icon: Clock,
      value: punctuality,
      onChange: onChangePunctuality,
    },
    {
      id: 'cleanliness',
      title: 'Cleanliness',
      subtitle: 'How clean were the train and facilities?',
      icon: Sparkles,
      value: cleanliness,
      onChange: onChangeCleanliness,
    },
    {
      id: 'comfort',
      title: 'Comfort',
      subtitle: 'How comfortable was your journey?',
      icon: Armchair,
      value: comfort,
      onChange: onChangeComfort,
    },
    {
      id: 'staffService',
      title: 'Staff Service',
      subtitle: 'How helpful and professional was the railway staff?',
      icon: Users,
      value: staffService,
      onChange: onChangeStaffService,
    },
  ];

  return (
    <section className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 shadow-[0_12px_36px_-14px_rgba(16,29,43,0.10)] space-y-6">
      <div className="border-b border-slate-100 pb-4">
        <h2 className="text-xl font-extrabold text-[#101D2B] tracking-tight">
          Share Your Journey Experience
        </h2>
        <p className="text-xs sm:text-sm text-[#64748B] mt-1">
          Tell us about your recent train journey.
        </p>
      </div>

      {successNotice && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-[#059669] shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-[#101D2B]">
              Thank you for sharing your experience!
            </p>
            <p className="text-xs text-emerald-800 mt-0.5">{successNotice}</p>
          </div>
        </div>
      )}

      {errorNotice && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm font-medium">{errorNotice}</p>
        </div>
      )}

      <form onSubmit={onSubmit} className="space-y-6">
        {/* C. Journey Information */}
        <div className="space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
            Journey Information
          </h3>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-[#101D2B] mb-1.5">
                Selected Train
              </label>
              <TrainSearchSelect
                trains={trains}
                selectedTrainId={selectedTrainId}
                onSelect={onSelectTrain}
                loading={trainsLoading}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label
                  htmlFor="feedback-travel-date"
                  className="block text-xs font-bold text-[#101D2B] mb-1.5"
                >
                  Travel Date
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-[#2563EB] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="feedback-travel-date"
                    type="date"
                    required
                    value={travelDate}
                    onChange={(e) => onChangeTravelDate(e.target.value)}
                    className="w-full h-11 pl-9 pr-3 bg-slate-50/80 border border-slate-200 rounded-xl text-sm font-medium text-[#101D2B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] transition-all"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="feedback-travel-class"
                  className="block text-xs font-bold text-[#101D2B] mb-1.5"
                >
                  Travel Class
                </label>
                <div className="relative">
                  <Ticket className="w-4 h-4 text-[#059669] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    id="feedback-travel-class"
                    value={travelClass}
                    onChange={(e) => onChangeTravelClass(e.target.value)}
                    className="w-full h-11 pl-9 pr-3 bg-slate-50/80 border border-slate-200 rounded-xl text-sm font-medium text-[#101D2B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#059669]/20 focus:border-[#059669] transition-all cursor-pointer"
                  >
                    <option value="First Class A/C">First Class A/C</option>
                    <option value="Second Class Reserved">Second Class Reserved</option>
                    <option value="Third Class">Third Class</option>
                    <option value="Observation Saloon">Observation Saloon</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* A. Overall Experience */}
        <div className="rounded-xl bg-[#F5F7FA] border border-slate-200/80 p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="text-sm font-bold text-[#101D2B] block">
                How was your overall journey?
              </span>
              <span className="text-xs text-[#64748B]">
                Select an overall star rating for your trip.
              </span>
            </div>
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-white border border-slate-200 text-xs font-bold text-[#101D2B] self-start sm:self-auto">
              {RATING_LABELS[overallRating] || 'Select a rating'}
            </span>
          </div>

          <StarSelector
            value={overallRating}
            onChange={onChangeOverallRating}
            size="lg"
            ariaLabelPrefix="Overall journey rating"
          />
        </div>

        {/* B. Detailed Experience Ratings */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
            Detailed Experience Ratings
          </h3>

          <div className="space-y-2.5">
            {categories.map((cat) => {
              const Icon = cat.icon;
              return (
                <div
                  key={cat.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200/80 bg-white hover:border-slate-300 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <span className="w-9 h-9 rounded-xl bg-[#F5F7FA] text-[#101D2B] border border-slate-200/80 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 text-[#059669]" />
                    </span>
                    <div>
                      <span className="text-sm font-bold text-[#101D2B] block">
                        {cat.title}
                      </span>
                      <span className="text-xs text-[#64748B]">{cat.subtitle}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 pl-12 sm:pl-0">
                    <StarSelector
                      value={cat.value}
                      onChange={cat.onChange}
                      ariaLabelPrefix={cat.title}
                    />
                    <span className="text-xs font-bold text-[#101D2B] bg-[#F5F7FA] border border-slate-200 px-2.5 py-1 rounded-lg tabular-nums shrink-0">
                      {cat.value > 0 ? `${cat.value}/5` : '—/5'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* D. Written Review */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="feedback-comment"
              className="text-sm font-bold text-[#101D2B]"
            >
              Tell us more about your experience
            </label>
            <span
              className={`text-xs font-mono tabular-nums ${
                comment.length >= 480 ? 'text-amber-600 font-bold' : 'text-[#64748B]'
              }`}
            >
              {comment.length}/500
            </span>
          </div>
          <textarea
            id="feedback-comment"
            rows={4}
            maxLength={500}
            value={comment}
            onChange={(e) => onChangeComment(e.target.value)}
            placeholder="Share your thoughts about the journey, facilities, punctuality or anything we could improve..."
            className="w-full p-3.5 bg-slate-50/80 border border-slate-200 rounded-xl text-sm text-[#101D2B] placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] transition-all resize-y"
          />
        </div>

        {/* E. Submission */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={submitting || !selectedTrainId}
            className="w-full sm:w-auto sm:min-w-[210px] h-12 inline-flex items-center justify-center gap-2 bg-[#101D2B] hover:bg-[#192D42] disabled:opacity-60 text-white font-bold text-sm px-6 rounded-xl shadow-sm transition-all active:scale-[0.99]"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span>{submitting ? 'Submitting...' : 'Submit Feedback'}</span>
          </button>
        </div>
      </form>
    </section>
  );
};

export default FeedbackSubmissionForm;

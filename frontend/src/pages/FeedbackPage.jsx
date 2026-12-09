import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { trainService } from '../services/trainService';
import { feedbackService } from '../services/feedbackService';
import TrainSearchSelect from '../components/feedback/TrainSearchSelect';
import FeedbackOverviewDashboard from '../components/feedback/FeedbackOverviewDashboard';
import FeedbackSubmissionForm from '../components/feedback/FeedbackSubmissionForm';
import PassengerReviewsSection from '../components/feedback/PassengerReviewsSection';
import { Train, ShieldCheck } from 'lucide-react';

const getTodayColomboStr = () => {
  const now = new Date();
  const colombo = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  return colombo.toISOString().split('T')[0];
};

const EMPTY_SUMMARY = {
  totalReviews: 0,
  averageRating: 0,
  punctualityRating: 0,
  cleanlinessRating: 0,
  comfortRating: 0,
  staffServiceRating: 0,
  distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
};

const FeedbackPage = () => {
  const [searchParams] = useSearchParams();
  const paramTrainNumber = searchParams.get('trainNumber');
  const paramTrainId = searchParams.get('trainId');

  const todayStr = useMemo(() => getTodayColomboStr(), []);

  const [trains, setTrains] = useState([]);
  const [trainsLoading, setTrainsLoading] = useState(true);
  const [selectedTrainId, setSelectedTrainId] = useState('');
  const [travelDate, setTravelDate] = useState(todayStr);
  const [travelClass, setTravelClass] = useState('Second Class Reserved');

  // Star ratings (start unselected so passengers choose their own ratings)
  const [overallRating, setOverallRating] = useState(0);
  const [punctuality, setPunctuality] = useState(0);
  const [cleanliness, setCleanliness] = useState(0);
  const [comfort, setComfort] = useState(0);
  const [staffService, setStaffService] = useState(0);
  const [comment, setComment] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [successNotice, setSuccessNotice] = useState('');
  const [submitError, setSubmitError] = useState('');

  // Real MongoDB summary & reviews state
  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewsError, setReviewsError] = useState('');

  const loadSummaryForTrain = useCallback(async (trainId) => {
    if (!trainId) return;
    setSummaryLoading(true);
    try {
      const sum = await feedbackService.getFeedbackSummary(trainId);
      setSummary(sum || EMPTY_SUMMARY);
    } catch (err) {
      console.error('Failed to load feedback summary:', err);
      setSummary(EMPTY_SUMMARY);
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  const loadFeedbackList = useCallback(async (trainId) => {
    if (!trainId) return;
    setReviewsLoading(true);
    setReviewsError('');
    try {
      const data = await feedbackService.getFeedbackByTrain(trainId);
      setReviews(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load feedback reviews:', err);
      setReviews([]);
      setReviewsError(err.message || 'Unable to load passenger reviews from the server.');
    } finally {
      setReviewsLoading(false);
    }
  }, []);

  useEffect(() => {
    setTrainsLoading(true);
    trainService
      .getAllTrains()
      .then((data) => {
        setTrains(data || []);
        if (data && data.length > 0) {
          const matched = data.find(
            (t) =>
              (paramTrainId && t._id === paramTrainId) ||
              (paramTrainNumber && t.trainNumber === paramTrainNumber)
          );
          const initialTrain = matched || data[0];
          setSelectedTrainId(initialTrain._id);
          loadSummaryForTrain(initialTrain._id);
          loadFeedbackList(initialTrain._id);
        }
      })
      .catch((err) => {
        console.error(err);
        setReviewsError(err.message || 'Unable to load trains.');
      })
      .finally(() => {
        setTrainsLoading(false);
      });
  }, [paramTrainId, paramTrainNumber, loadSummaryForTrain, loadFeedbackList]);

  const handleTrainSelect = (trainId) => {
    setSelectedTrainId(trainId);
    setSuccessNotice('');
    setSubmitError('');
    loadSummaryForTrain(trainId);
    loadFeedbackList(trainId);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedTrainId) {
      setSubmitError('Please select a train before submitting feedback.');
      return;
    }
    if (!overallRating || !punctuality || !cleanliness || !comfort || !staffService) {
      setSubmitError('Please select a star rating (1–5) for all five experience categories before submitting.');
      return;
    }

    setSubmitting(true);
    setSubmitError('');
    setSuccessNotice('');

    try {
      await feedbackService.createFeedback({
        trainId: selectedTrainId,
        rating: overallRating,
        punctualityRating: punctuality,
        cleanlinessRating: cleanliness,
        comfortRating: comfort,
        staffServiceRating: staffService,
        comment,
        travelDate,
        travelClass,
      });

      setSuccessNotice('Your feedback has been recorded and added to the community rating summary.');
      setComment('');
      setOverallRating(0);
      setPunctuality(0);
      setCleanliness(0);
      setComfort(0);
      setStaffService(0);

      await Promise.all([
        loadSummaryForTrain(selectedTrainId),
        loadFeedbackList(selectedTrainId),
      ]);
    } catch (err) {
      setSubmitError(err.message || 'Feedback could not be submitted. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedTrain = useMemo(
    () => trains.find((t) => t._id === selectedTrainId) || null,
    [trains, selectedTrainId]
  );

  return (
    <div className="bg-[#F5F7FA] min-h-screen pb-16">
      {/* 2. Page Header */}
      <header className="bg-white border-b border-slate-200/90 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-[11px] font-bold text-[#059669] tracking-wider uppercase">
              <Train className="w-3.5 h-3.5 text-[#059669]" />
              <span>PASSENGER EXPERIENCE</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#101D2B] tracking-tight">
              Passenger Feedback
            </h1>
            <p className="text-sm text-[#64748B] leading-relaxed">
              Your journey matters. Share your experience and help us improve Sri Lanka&apos;s railway services.
            </p>
          </div>

          <div className="inline-flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#F5F7FA] border border-slate-200/90 self-start lg:self-auto">
            <span className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200/80 text-[#059669] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <p className="text-xs font-semibold text-[#101D2B]">
              Every review helps improve our railway experience.
            </p>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        {/* 4. Train Selection Section */}
        <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-sm space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <label className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
              Select Train Service
            </label>
            <span className="text-xs text-[#64748B]">
              Showing live ratings &amp; reviews for the selected train
            </span>
          </div>
          <TrainSearchSelect
            trains={trains}
            selectedTrainId={selectedTrainId}
            onSelect={handleTrainSelect}
            loading={trainsLoading}
          />
        </section>

        {/* 3 & 7. Feedback Overview Dashboard + Analytics */}
        <FeedbackOverviewDashboard
          summary={summary}
          selectedTrain={selectedTrain}
          loading={summaryLoading}
        />

        {/* 5 & 6. Two-Column Layout: Submission Form & Passenger Reviews */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6">
            <FeedbackSubmissionForm
              trains={trains}
              trainsLoading={trainsLoading}
              selectedTrainId={selectedTrainId}
              onSelectTrain={handleTrainSelect}
              travelDate={travelDate}
              onChangeTravelDate={setTravelDate}
              travelClass={travelClass}
              onChangeTravelClass={setTravelClass}
              overallRating={overallRating}
              onChangeOverallRating={setOverallRating}
              punctuality={punctuality}
              onChangePunctuality={setPunctuality}
              cleanliness={cleanliness}
              onChangeCleanliness={setCleanliness}
              comfort={comfort}
              onChangeComfort={setComfort}
              staffService={staffService}
              onChangeStaffService={setStaffService}
              comment={comment}
              onChangeComment={setComment}
              submitting={submitting}
              successNotice={successNotice}
              errorNotice={submitError}
              onSubmit={handleSubmit}
            />
          </div>

          <div className="lg:col-span-6">
            <PassengerReviewsSection
              reviews={reviews}
              selectedTrain={selectedTrain}
              loading={reviewsLoading}
              error={reviewsError}
              onRetry={() => loadFeedbackList(selectedTrainId)}
            />
          </div>
        </div>
      </main>
    </div>
  );
};

export default FeedbackPage;

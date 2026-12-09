import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { trainService } from '../services/trainService';
import { stationService } from '../services/stationService';
import { issueService } from '../services/issueService';
import TrainSearchSelect from '../components/feedback/TrainSearchSelect';
import StationSearchSelect from '../components/routes/StationSearchSelect';
import IssueConfirmationCard from '../components/issues/IssueConfirmationCard';
import IssueReportModal from '../components/issues/IssueReportModal';
import MyReportedIssuesSection from '../components/issues/MyReportedIssuesSection';
import { ISSUE_CATEGORIES, SEVERITY_OPTIONS } from '../components/issues/issueConstants';
import {
  Train,
  FileText,
  Calendar,
  Clock,
  Route as RouteIcon,
  Send,
  Loader2,
  AlertCircle,
  RotateCcw,
} from 'lucide-react';

const getTodayColomboStr = () => {
  const now = new Date();
  const colombo = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  return colombo.toISOString().split('T')[0];
};

const ROUTE_PRESETS = [
  'Colombo Fort → Kandy',
  'Colombo Fort → Galle',
  'Colombo Fort → Matara',
  'Colombo Fort → Jaffna',
  'Colombo Fort → Badulla',
  'Main Line',
  'Coastal Line',
  'Northern Line',
];

const PROCESS_STEPS = [
  {
    step: 'Step 1',
    title: 'Report an Issue',
    desc: 'Provide details about the problem.',
  },
  {
    step: 'Step 2',
    title: 'Under Review',
    desc: 'The railway administration reviews the submitted report.',
  },
  {
    step: 'Step 3',
    title: 'Resolution',
    desc: 'Track the progress until the issue is resolved.',
  },
];

const ReportIssuePage = () => {
  const [searchParams] = useSearchParams();
  const paramTrainNumber = searchParams.get('trainNumber');
  const paramTrainId = searchParams.get('trainId');

  const todayStr = useMemo(() => getTodayColomboStr(), []);
  const formSectionRef = useRef(null);

  const [trains, setTrains] = useState([]);
  const [trainsLoading, setTrainsLoading] = useState(true);
  const [stations, setStations] = useState([]);

  // My Reported Issues state
  const [myReports, setMyReports] = useState([]);
  const [reportsLoading, setReportsLoading] = useState(true);
  const [reportsError, setReportsError] = useState('');

  // Form state (start unselected unless URL query params preselect a train)
  const [selectedTrainId, setSelectedTrainId] = useState('');
  const [journeyRoute, setJourneyRoute] = useState('');
  const [category, setCategory] = useState('');
  const [stationLocation, setStationLocation] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [severity, setSeverity] = useState('');
  const [description, setDescription] = useState('');
  const [descriptionError, setDescriptionError] = useState('');

  // Submission & confirmation state
  const [submitting, setSubmitting] = useState(false);
  const [submittedReport, setSubmittedReport] = useState(null);
  const [submitError, setSubmitError] = useState('');

  // Detail modal state (GET /api/issues/:id)
  const [detailIssue, setDetailIssue] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');

  const deriveRouteForTrain = (train) => {
    if (!train) return 'Main Line';
    if (train.trainName?.includes('Podi') || train.trainName?.includes('Udarata')) {
      return 'Colombo Fort → Kandy';
    }
    if (train.trainName?.includes('Ruhunu') || train.trainName?.includes('Galu')) {
      return 'Colombo Fort → Matara';
    }
    if (train.trainName?.includes('Yal Devi')) {
      return 'Colombo Fort → Jaffna';
    }
    return 'Colombo Fort → Kandy';
  };

  const fetchIssues = useCallback(async () => {
    setReportsLoading(true);
    setReportsError('');
    try {
      const data = await issueService.getAllIssues();
      setMyReports(Array.isArray(data) ? data : []);
    } catch (err) {
      setReportsError(err.message || 'Unable to load reported issues from the server.');
    } finally {
      setReportsLoading(false);
    }
  }, []);

  useEffect(() => {
    setTrainsLoading(true);
    trainService
      .getAllTrains()
      .then((data) => {
        setTrains(data || []);
        if (data && data.length > 0 && (paramTrainId || paramTrainNumber)) {
          const matched = data.find(
            (t) =>
              (paramTrainId && t._id === paramTrainId) ||
              (paramTrainNumber && t.trainNumber === paramTrainNumber)
          );
          if (matched) {
            setSelectedTrainId(matched._id);
            setJourneyRoute(deriveRouteForTrain(matched));
          }
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setTrainsLoading(false));

    stationService
      .getAllStations()
      .then((data) => {
        setStations(data || []);
      })
      .catch((err) => console.error(err));

    fetchIssues();
  }, [paramTrainId, paramTrainNumber, fetchIssues]);

  const handleTrainChange = (trainId) => {
    setSelectedTrainId(trainId);
    const found = trains.find((t) => t._id === trainId);
    if (found) {
      setJourneyRoute(deriveRouteForTrain(found));
    }
  };

  const handleDiscardForm = () => {
    if (
      description.trim().length > 0 &&
      !window.confirm('Discard your entered issue details and reset the form?')
    ) {
      return;
    }
    setSelectedTrainId('');
    setJourneyRoute('');
    setStationLocation('');
    setDescription('');
    setDescriptionError('');
    setCategory('');
    setSeverity('');
    setDate('');
    setTime('');
    setSubmitError('');
  };

  const handleViewDetails = async (idOrReportId) => {
    setDetailIssue(null);
    setDetailError('');
    setDetailLoading(true);
    try {
      const data = await issueService.getIssueById(idOrReportId);
      setDetailIssue(data);
    } catch (err) {
      setDetailError(err.message || 'Failed to load issue details.');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!category) {
      setSubmitError('Please select an issue category.');
      return;
    }
    if (!severity) {
      setSubmitError('Please select a severity level.');
      return;
    }
    const trimmed = description.trim();
    if (trimmed.length < 5) {
      setDescriptionError('Please provide an issue description of at least 5 characters.');
      return;
    }
    if (trimmed.length > 1000) {
      setDescriptionError('Description cannot exceed 1000 characters.');
      return;
    }

    setDescriptionError('');
    setSubmitError('');
    setSubmittedReport(null);
    setSubmitting(true);

    try {
      const created = await issueService.createIssue({
        trainId: selectedTrainId || null,
        issueType: category,
        severity,
        description: trimmed,
        journeyRoute,
        stationLocation,
        incidentDate: date,
        incidentTime: time,
      });

      setSubmittedReport(created);
      setMyReports((prev) => [created, ...prev]);
      setSelectedTrainId('');
      setJourneyRoute('');
      setStationLocation('');
      setCategory('');
      setSeverity('');
      setDate('');
      setTime('');
      setDescription('');
    } catch (err) {
      setSubmitError(err.message || 'Failed to submit report. Please verify your inputs and retry.');
    } finally {
      setSubmitting(false);
    }
  };

  const scrollToForm = () => {
    formSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="bg-[#F5F7FA] min-h-screen pb-16">
      {/* 1. Page Header */}
      <header className="bg-white border-b border-slate-200/90 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-[11px] font-bold text-[#059669] tracking-wider uppercase">
              <Train className="w-3.5 h-3.5 text-[#059669]" />
              <span>PASSENGER SUPPORT</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#101D2B] tracking-tight">
              Report an Issue
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Help us improve your railway experience. Report delays, safety concerns, service problems or other issues encountered during your journey.
            </p>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        {/* 2. Reporting Process Overview */}
        <section aria-label="Reporting process overview" className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {PROCESS_STEPS.map((item, idx) => (
            <div
              key={item.step}
              className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-sm flex items-start gap-3.5"
            >
              <span className="w-8 h-8 rounded-xl bg-[#101D2B] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                {idx + 1}
              </span>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#2563EB] block">
                  {item.step}
                </span>
                <h2 className="text-sm font-bold text-[#101D2B]">{item.title}</h2>
                <p className="text-xs text-slate-500 mt-0.5">{item.desc}</p>
              </div>
            </div>
          ))}
        </section>

        {/* 4. Successful Report Confirmation */}
        {submittedReport && (
          <IssueConfirmationCard
            report={submittedReport}
            onViewDetails={handleViewDetails}
            onDismiss={() => setSubmittedReport(null)}
          />
        )}

        {/* 3. Main Reporting Form */}
        <section
          ref={formSectionRef}
          className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 shadow-[0_12px_36px_-14px_rgba(16,29,43,0.10)] space-y-7"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-xl bg-[#F5F7FA] border border-slate-200 text-[#101D2B] flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5 text-[#2563EB]" />
              </span>
              <div>
                <h2 className="text-xl font-extrabold text-[#101D2B] tracking-tight">
                  Tell Us What Happened
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Provide accurate details so the railway administration can investigate your report.
                </p>
              </div>
            </div>

            {description.trim().length > 0 && (
              <button
                type="button"
                onClick={handleDiscardForm}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F5F7FA] hover:bg-slate-200 text-xs font-semibold text-slate-600 self-start sm:self-auto transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Form</span>
              </button>
            )}
          </div>

          {submitError && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <p className="text-xs sm:text-sm font-medium">{submitError}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-7">
            {/* A. Train Information */}
            <div className="space-y-2.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                A. Train Information
              </label>
              <TrainSearchSelect
                trains={trains}
                selectedTrainId={selectedTrainId}
                onSelect={handleTrainChange}
                loading={trainsLoading}
              />
            </div>

            {/* B. Issue Category */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  B. Issue Category
                </label>
                <span className="text-xs text-slate-400">Select one category</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {ISSUE_CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  const isSelected = category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      aria-pressed={isSelected}
                      className={`text-left p-3.5 rounded-xl border transition-all flex items-start gap-3 ${
                        isSelected
                          ? 'bg-blue-50/70 border-[#2563EB] ring-2 ring-[#2563EB]/20 shadow-sm'
                          : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/60'
                      }`}
                    >
                      <span
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-[#2563EB] text-white'
                            : 'bg-[#F5F7FA] text-[#101D2B] border border-slate-200/80'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <span className="text-xs sm:text-sm font-bold text-[#101D2B] block">
                          {cat.label}
                        </span>
                        <span className="text-[11px] text-slate-500 leading-snug block mt-0.5">
                          {cat.desc}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* C. Severity Level */}
            <div className="space-y-2.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                C. Severity Level
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {SEVERITY_OPTIONS.map((lvl) => {
                  const isSelected = severity === lvl.id;
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => setSeverity(lvl.id)}
                      aria-pressed={isSelected}
                      className={`text-left p-4 rounded-xl border transition-all ${
                        isSelected
                          ? lvl.activeCardClass
                          : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/60'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full ${lvl.dotClass}`} />
                        <span className="text-sm font-bold text-[#101D2B]">{lvl.label}</span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">{lvl.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* D. Journey Information */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                D. Journey Information
              </label>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                <div className="md:col-span-4">
                  <label
                    htmlFor="issue-journey-route"
                    className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5"
                  >
                    Journey Route
                  </label>
                  <div className="relative">
                    <RouteIcon className="w-4 h-4 text-[#059669] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      id="issue-journey-route"
                      value={journeyRoute}
                      onChange={(e) => setJourneyRoute(e.target.value)}
                      className="w-full h-12 pl-9 pr-3 bg-slate-50/80 border border-slate-200 rounded-xl text-sm font-semibold text-[#101D2B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#059669]/20 focus:border-[#059669] cursor-pointer"
                    >
                      <option value="">Select route (optional)</option>
                      {ROUTE_PRESETS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="md:col-span-4">
                  <StationSearchSelect
                    id="issue-station-location"
                    label="Station Location"
                    value={stationLocation}
                    onChange={setStationLocation}
                    stations={stations}
                    accentColor="blue"
                  />
                </div>

                <div className="md:col-span-2">
                  <label
                    htmlFor="issue-travel-date"
                    className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5"
                  >
                    Travel Date
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-[#2563EB] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="issue-travel-date"
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full h-12 pl-9 pr-2 bg-slate-50/80 border border-slate-200 rounded-xl text-xs font-semibold text-[#101D2B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                    />
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label
                    htmlFor="issue-travel-time"
                    className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5"
                  >
                    Travel Time
                  </label>
                  <div className="relative">
                    <Clock className="w-4 h-4 text-[#059669] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="issue-travel-time"
                      type="time"
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      className="w-full h-12 pl-9 pr-2 bg-slate-50/80 border border-slate-200 rounded-xl text-xs font-semibold text-[#101D2B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#059669]/20 focus:border-[#059669]"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* E. Issue Description */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label
                    htmlFor="issue-description"
                    className="text-sm font-bold text-[#101D2B] block"
                  >
                    Describe the Issue
                  </label>
                  <span className="text-xs text-slate-500">
                    Please provide as much detail as possible to help us understand and investigate the problem.
                  </span>
                </div>
                <span
                  className={`text-xs font-mono tabular-nums ${
                    description.length > 950 ? 'text-amber-600 font-bold' : 'text-slate-400'
                  }`}
                >
                  {description.length}/1000
                </span>
              </div>

              <textarea
                id="issue-description"
                rows={4}
                minLength={5}
                maxLength={1000}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (descriptionError && e.target.value.trim().length >= 5) {
                    setDescriptionError('');
                  }
                }}
                placeholder="Describe what happened, where it occurred and any additional information that may help us investigate..."
                className={`w-full p-4 bg-slate-50/80 border rounded-xl text-sm text-[#101D2B] placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 transition-all resize-y ${
                  descriptionError
                    ? 'border-red-400 focus:ring-red-200'
                    : 'border-slate-200 focus:ring-[#2563EB]/20 focus:border-[#2563EB]'
                }`}
              />

              {descriptionError && (
                <p className="text-xs font-semibold text-red-600 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>{descriptionError}</span>
                </p>
              )}
            </div>

            {/* F. Submission Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto sm:min-w-[230px] h-12 inline-flex items-center justify-center gap-2 bg-[#101D2B] hover:bg-[#192D42] disabled:opacity-60 text-white font-bold text-sm px-6 rounded-xl shadow-sm transition-all active:scale-[0.99]"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>{submitting ? 'Submitting Report...' : 'Submit Issue Report'}</span>
              </button>
            </div>
          </form>
        </section>

        {/* 5, 6, 7. My Reported Issues Section */}
        <MyReportedIssuesSection
          issues={myReports}
          loading={reportsLoading}
          error={reportsError}
          onRetry={fetchIssues}
          onViewDetails={handleViewDetails}
          onScrollToForm={scrollToForm}
        />
      </main>

      {/* Report Detail Modal (GET /api/issues/:id) */}
      <IssueReportModal
        issue={detailIssue}
        loading={detailLoading}
        error={detailError}
        onClose={() => {
          setDetailIssue(null);
          setDetailError('');
          setDetailLoading(false);
        }}
      />
    </div>
  );
};

export default ReportIssuePage;

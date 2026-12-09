import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { stationService } from '../services/stationService';
import { fareService } from '../services/fareService';
import StationSearchSelect from '../components/routes/StationSearchSelect';
import FareResultCard from '../components/fare/FareResultCard';
import PopularFareRoutes from '../components/fare/PopularFareRoutes';
import {
  Ticket,
  ArrowRightLeft,
  User,
  Baby,
  Crown,
  Armchair,
  Train,
  Plus,
  Minus,
  Calculator,
  Loader2,
  Info,
  AlertCircle,
} from 'lucide-react';

const PASSENGER_OPTIONS = [
  {
    id: 'ADULT',
    label: 'Adult',
    desc: 'Standard adult fare.',
    icon: User,
  },
  {
    id: 'CHILD',
    label: 'Child',
    desc: 'Child fare.',
    icon: Baby,
  },
];

const CLASS_OPTIONS = [
  {
    id: 'FIRST',
    label: 'First Class',
    desc: 'Premium travel. First-class fare.',
    icon: Crown,
    activeClass: 'border-[#2563EB] bg-blue-50/60 ring-2 ring-[#2563EB]/20',
    iconActiveClass: 'bg-[#2563EB] text-white',
  },
  {
    id: 'SECOND',
    label: 'Second Class',
    desc: 'Standard travel. Second-class fare.',
    icon: Armchair,
    activeClass: 'border-[#059669] bg-emerald-50/60 ring-2 ring-[#059669]/20',
    iconActiveClass: 'bg-[#059669] text-white',
  },
  {
    id: 'THIRD',
    label: 'Third Class',
    desc: 'Economy travel. Third-class fare.',
    icon: Train,
    activeClass: 'border-[#101D2B] bg-slate-100/80 ring-2 ring-[#101D2B]/15',
    iconActiveClass: 'bg-[#101D2B] text-white',
  },
];

const FareCalculatorPage = () => {
  const [searchParams] = useSearchParams();
  const urlOrigin = searchParams.get('origin');
  const urlDestination = searchParams.get('destination');

  const formRef = useRef(null);

  const [stations, setStations] = useState([]);
  const [allFares, setAllFares] = useState([]);
  const [faresLoading, setFaresLoading] = useState(true);

  const [origin, setOrigin] = useState(urlOrigin || '');
  const [destination, setDestination] = useState(urlDestination || '');
  const [passengerType, setPassengerType] = useState('');
  const [trainClass, setTrainClass] = useState('');
  const [passengers, setPassengers] = useState(1);

  const [fareResult, setFareResult] = useState(null);
  const [calculating, setCalculating] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [apiError, setApiError] = useState('');

  const runCalculation = useCallback(
    async ({ orig, dest, pType, tClass, count }) => {
      if (!orig || !dest) {
        setValidationError('Please select both departure and destination stations.');
        return;
      }
      if (orig.trim().toLowerCase() === dest.trim().toLowerCase()) {
        setValidationError('Departure and destination stations must be different.');
        setApiError('');
        setFareResult(null);
        return;
      }
      if (!pType) {
        setValidationError('Please select a passenger type (Adult or Child).');
        return;
      }
      if (!tClass) {
        setValidationError('Please select a travel class (First, Second, or Third Class).');
        return;
      }

      setValidationError('');
      setApiError('');
      setCalculating(true);

      try {
        const data = await fareService.calculateFare({
          origin: orig,
          destination: dest,
          passengerType: pType,
          trainClass: tClass,
          passengers: Number(count),
        });
        setFareResult(data);
      } catch (err) {
        setFareResult(null);
        if (err.status === 404) {
          setApiError('Fare information is currently unavailable for this journey and travel class.');
        } else {
          setApiError('Unable to calculate the fare right now. Please try again.');
        }
      } finally {
        setCalculating(false);
      }
    },
    []
  );

  useEffect(() => {
    stationService
      .getAllStations()
      .then((data) => setStations(data || []))
      .catch((err) => console.error(err));

    setFaresLoading(true);
    fareService
      .getAllFares()
      .then((data) => setAllFares(data || []))
      .catch((err) => console.error(err))
      .finally(() => setFaresLoading(false));

    if (urlOrigin && urlDestination) {
      setPassengerType('ADULT');
      setTrainClass('SECOND');
      runCalculation({
        orig: urlOrigin,
        dest: urlDestination,
        pType: 'ADULT',
        tClass: 'SECOND',
        count: 1,
      });
    }
  }, [urlOrigin, urlDestination, runCalculation]);

  const handleSwapStations = () => {
    setOrigin(destination);
    setDestination(origin);
    setValidationError('');
  };

  const handleSwapAndRecalculate = () => {
    const nextOrigin = destination;
    const nextDest = origin;
    setOrigin(nextOrigin);
    setDestination(nextDest);
    runCalculation({
      orig: nextOrigin,
      dest: nextDest,
      pType: passengerType,
      tClass: trainClass,
      count: passengers,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (calculating) return;
    runCalculation({
      orig: origin,
      dest: destination,
      pType: passengerType,
      tClass: trainClass,
      count: passengers,
    });
  };

  const handleQuickRouteSelect = (orig, dest, cls) => {
    const resolvedType = passengerType || 'ADULT';
    const resolvedClass = cls || trainClass || 'SECOND';
    setOrigin(orig);
    setDestination(dest);
    setPassengerType(resolvedType);
    setTrainClass(resolvedClass);
    runCalculation({
      orig,
      dest,
      pType: resolvedType,
      tClass: resolvedClass,
      count: passengers,
    });
    formRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="bg-[#F5F7FA] min-h-screen pb-16">
      {/* 2. Page Header */}
      <header className="bg-white border-b border-slate-200/90 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-[11px] font-bold text-[#059669] tracking-wider uppercase">
              <Ticket className="w-3.5 h-3.5 text-[#059669]" />
              <span>TRAVEL PLANNING</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#101D2B] tracking-tight">
              Railway Fare Calculator
            </h1>
            <p className="text-sm text-[#64748B] leading-relaxed">
              Plan your journey and estimate your Sri Lankan railway ticket fare before travelling.
            </p>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-10">
        {/* Top Two-Column Calculator + Results */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* 3. Main Fare Calculator Card */}
          <section
            ref={formRef}
            className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 shadow-[0_12px_36px_-14px_rgba(16,29,43,0.10)] space-y-6"
          >
            <div className="border-b border-slate-100 pb-4">
              <h2 className="text-xl font-extrabold text-[#101D2B] tracking-tight">
                Calculate Your Journey Fare
              </h2>
              <p className="text-xs sm:text-sm text-[#64748B] mt-1">
                Select your departure and destination stations to calculate the estimated railway fare.
              </p>
            </div>

            {validationError && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-medium flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{validationError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* A, B, C: Departure, Swap, Destination */}
              <div className="grid grid-cols-1 md:grid-cols-11 gap-3.5 items-end">
                <div className="md:col-span-5">
                  <StationSearchSelect
                    id="fare-origin"
                    label="Departure Station"
                    value={origin}
                    onChange={(val) => {
                      setOrigin(val);
                      setValidationError('');
                    }}
                    stations={stations}
                    accentColor="blue"
                  />
                </div>

                <div className="md:col-span-1 flex justify-center md:pb-0.5">
                  <button
                    type="button"
                    onClick={handleSwapStations}
                    title="Swap departure and destination stations"
                    aria-label="Swap departure and destination stations"
                    className="w-11 h-11 rounded-full bg-[#F5F7FA] hover:bg-blue-50 text-[#101D2B] hover:text-[#2563EB] border border-slate-200 hover:border-[#2563EB]/40 flex items-center justify-center transition-all duration-300 hover:rotate-180 active:scale-95"
                  >
                    <ArrowRightLeft className="w-4 h-4" />
                  </button>
                </div>

                <div className="md:col-span-5">
                  <StationSearchSelect
                    id="fare-destination"
                    label="Destination Station"
                    value={destination}
                    onChange={(val) => {
                      setDestination(val);
                      setValidationError('');
                    }}
                    stations={stations}
                    accentColor="emerald"
                  />
                </div>
              </div>

              {/* D. Passenger Type */}
              <div className="space-y-2.5">
                <label className="text-xs font-bold uppercase tracking-wider text-[#64748B] block">
                  Passenger Type
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {PASSENGER_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = passengerType === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPassengerType(opt.id)}
                        aria-pressed={active}
                        className={`text-left p-3.5 rounded-xl border transition-all flex items-center gap-3 ${
                          active
                            ? 'border-[#2563EB] bg-blue-50/60 ring-2 ring-[#2563EB]/20'
                            : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                        }`}
                      >
                        <span
                          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                            active
                              ? 'bg-[#2563EB] text-white'
                              : 'bg-[#F5F7FA] text-[#101D2B] border border-slate-200/80'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                        <div>
                          <span className="text-sm font-bold text-[#101D2B] block">{opt.label}</span>
                          <span className="text-xs text-[#64748B]">{opt.desc}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* E. Travel Class */}
              <div className="space-y-2.5">
                <label className="text-xs font-bold uppercase tracking-wider text-[#64748B] block">
                  Travel Class
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {CLASS_OPTIONS.map((cls) => {
                    const Icon = cls.icon;
                    const active = trainClass === cls.id;
                    return (
                      <button
                        key={cls.id}
                        type="button"
                        onClick={() => setTrainClass(cls.id)}
                        aria-pressed={active}
                        className={`text-left p-3.5 rounded-xl border transition-all space-y-2 ${
                          active
                            ? cls.activeClass
                            : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                        }`}
                      >
                        <span
                          className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                            active
                              ? cls.iconActiveClass
                              : 'bg-[#F5F7FA] text-[#101D2B] border border-slate-200/80'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                        <div>
                          <span className="text-sm font-bold text-[#101D2B] block">{cls.label}</span>
                          <span className="text-[11px] text-[#64748B] leading-snug block mt-0.5">
                            {cls.desc}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* F. Number of Passengers */}
              <div className="p-4 rounded-xl bg-[#F5F7FA] border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-sm font-bold text-[#101D2B] block">
                    Number of Passengers
                  </span>
                  <span className="text-xs text-[#64748B]">
                    {passengerType
                      ? <>Calculating for <strong>{passengerType === 'CHILD' ? 'Child' : 'Adult'}</strong> fare (1–10 passengers)</>
                      : 'Select passenger type above (1–10 passengers)'}
                  </span>
                </div>

                <div className="inline-flex items-center gap-3 bg-white border border-slate-200 rounded-xl p-1.5 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => setPassengers((p) => Math.max(1, p - 1))}
                    disabled={passengers <= 1}
                    aria-label="Decrease passenger count"
                    className="w-8 h-8 rounded-lg text-[#101D2B] hover:bg-[#F5F7FA] disabled:opacity-40 flex items-center justify-center transition-colors"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-7 text-center font-extrabold text-sm text-[#101D2B] tabular-nums">
                    {passengers}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPassengers((p) => Math.min(10, p + 1))}
                    disabled={passengers >= 10}
                    aria-label="Increase passenger count"
                    className="w-8 h-8 rounded-lg text-[#101D2B] hover:bg-[#F5F7FA] disabled:opacity-40 flex items-center justify-center transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* G. Calculate Button */}
              <div className="pt-1">
                <button
                  type="submit"
                  disabled={calculating}
                  className="w-full sm:w-auto sm:min-w-[210px] h-12 inline-flex items-center justify-center gap-2 bg-[#101D2B] hover:bg-[#192D42] disabled:opacity-60 text-white font-bold text-sm px-6 rounded-xl shadow-sm transition-all active:scale-[0.99]"
                >
                  {calculating ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Calculator className="w-4 h-4" />
                  )}
                  <span>{calculating ? 'Calculating Fare...' : 'Calculate Fare'}</span>
                </button>
              </div>
            </form>
          </section>

          {/* 4 & 5. Fare Calculation Results */}
          <aside className="lg:col-span-5">
            <FareResultCard
              result={fareResult}
              loading={calculating}
              error={apiError}
              onRetry={() =>
                runCalculation({
                  orig: origin,
                  dest: destination,
                  pType: passengerType,
                  tClass: trainClass,
                  count: passengers,
                })
              }
              onSwapAndRecalculate={handleSwapAndRecalculate}
              onRecalculate={() =>
                runCalculation({
                  orig: origin,
                  dest: destination,
                  pType: passengerType,
                  tClass: trainClass,
                  count: passengers,
                })
              }
              onChangeJourney={() => formRef.current?.scrollIntoView({ behavior: 'smooth' })}
            />
          </aside>
        </div>

        {/* 6. Popular Routes (from actual MongoDB Fare records) */}
        <PopularFareRoutes
          fares={allFares}
          loading={faresLoading}
          onSelectRoute={handleQuickRouteSelect}
        />

        {/* 7. Fare Information and Disclaimer */}
        <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-sm flex items-start gap-3">
          <span className="w-9 h-9 rounded-xl bg-blue-50 text-[#2563EB] border border-blue-200/80 flex items-center justify-center shrink-0">
            <Info className="w-4 h-4" />
          </span>
          <div className="space-y-1 text-xs sm:text-sm text-[#64748B] leading-relaxed">
            <p className="font-bold text-[#101D2B]">Fare Estimate Information</p>
            <p>
              Fare estimates are calculated using the railway fare information currently available in our system. Actual ticket prices may be subject to official railway tariff updates. This calculator provides a fare estimate and does not constitute a seat reservation or ticket booking.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
};

export default FareCalculatorPage;

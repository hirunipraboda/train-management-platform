import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Clock,
  MapPin,
  Calendar,
  ArrowRightLeft,
  ArrowRight,
  Train,
  AlertCircle,
  ChevronDown,
} from 'lucide-react';
import { stationService } from '../../services/stationService';
import ScrollReveal from '../ScrollReveal';

import kandyImg from '../../assets/trains/podi-menike.jpg';
import galleImg from '../../assets/trains/ruhunu-kumari.jpg';
import jaffnaImg from '../../assets/trains/yal-devi.jpg';
import mataraImg from '../../assets/hero-nine-arch-bridge.jpg';

const POPULAR_CORRIDORS = [
  {
    from: 'Colombo Fort',
    to: 'Kandy',
    line: 'Main Line',
    duration: '2h 55m',
    image: kandyImg,
  },
  {
    from: 'Colombo Fort',
    to: 'Galle',
    line: 'Coastal Line',
    duration: '2h 15m',
    image: galleImg,
  },
  {
    from: 'Colombo Fort',
    to: 'Jaffna',
    line: 'Northern Line',
    duration: '6h 30m',
    image: jaffnaImg,
  },
  {
    from: 'Colombo Fort',
    to: 'Matara',
    line: 'Coastal Line',
    duration: '2h 45m',
    image: mataraImg,
  },
];

const StationCombobox = ({ label, dotColor, value, onChange, stations, placeholder }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(value || '');
  const containerRef = useRef(null);

  useEffect(() => {
    setQuery(value || '');
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
        setQuery(value || '');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [value]);

  const filtered = stations.filter((s) =>
    s.name.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div ref={containerRef} className="relative flex-1 w-full">
      <label className="text-[13px] font-medium text-slate-700 mb-2 flex items-center gap-2">
        <span className={`w-2 h-2 rounded-full ${dotColor}`} />
        <span>{label}</span>
      </label>
      <div className="relative">
        <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            const exact = stations.find(
              (s) => s.name.toLowerCase() === e.target.value.trim().toLowerCase()
            );
            if (exact) onChange(exact.name);
          }}
          placeholder={placeholder}
          aria-label={label}
          className="w-full h-12 pl-10 pr-9 bg-slate-50/90 border border-slate-200 rounded-xl text-[15px] font-medium text-[#101D2B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-[#059669] transition-all"
        />
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setOpen((o) => !o)}
          aria-label={`Toggle ${label} list`}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
        >
          <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {open && (
        <ul className="absolute z-30 left-0 right-0 mt-1.5 max-h-56 overflow-y-auto rounded-xl bg-white border border-slate-200 shadow-xl py-1">
          {filtered.length === 0 ? (
            <li className="px-3.5 py-2.5 text-xs text-slate-500">No matching stations</li>
          ) : (
            filtered.map((s) => (
              <li key={s._id || s.name}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(s.name);
                    setQuery(s.name);
                    setOpen(false);
                  }}
                  className={`w-full text-left px-3.5 py-2 text-sm flex items-center justify-between hover:bg-emerald-50 transition-colors ${
                    value === s.name
                      ? 'font-bold text-[#059669] bg-emerald-50/60'
                      : 'text-[#101D2B]'
                  }`}
                >
                  <span>{s.name}</span>
                  {s.code && (
                    <span className="font-mono text-[11px] text-slate-400">{s.code}</span>
                  )}
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
};

const PlanJourneySection = () => {
  const navigate = useNavigate();
  const [stations, setStations] = useState([]);
  const [from, setFrom] = useState('Colombo Fort');
  const [to, setTo] = useState('Kandy');
  const [date, setDate] = useState('2026-09-04');
  const [trainType, setTrainType] = useState('');
  const [errorNotice, setErrorNotice] = useState('');
  const [swapSpin, setSwapSpin] = useState(false);

  useEffect(() => {
    stationService
      .getAllStations()
      .then((data) => setStations(Array.isArray(data) ? data : []))
      .catch((err) => console.error(err));
  }, []);

  const handleSwap = () => {
    setFrom(to);
    setTo(from);
    setSwapSpin((s) => !s);
  };

  const handleSearch = (e) => {
    if (e) e.preventDefault();
    if (!from || !to) {
      setErrorNotice('Please select both departure and destination stations.');
      return;
    }
    if (from === to) {
      setErrorNotice('Departure and destination stations cannot be the same.');
      return;
    }
    setErrorNotice('');
    const query = new URLSearchParams({
      from,
      to,
      date,
      ...(trainType ? { trainType } : {}),
    }).toString();
    navigate(`/routes?${query}`);
  };

  const selectCorridor = (corridor) => {
    setFrom(corridor.from);
    setTo(corridor.to);
    setErrorNotice('');
  };

  return (
    <section id="plan-your-journey" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <ScrollReveal>
        <div className="rounded-3xl bg-white border border-slate-200/90 p-5 sm:p-8 lg:p-10 shadow-sm space-y-8">
          {/* Header */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-2.5 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-xs font-semibold text-[#059669] uppercase tracking-wide">
                <Train className="w-3.5 h-3.5 text-[#059669]" />
                <span>Passenger Timetable &amp; Route Planner</span>
              </div>
              <h2 className="text-[clamp(1.75rem,3vw,2.5rem)] font-bold text-[#101D2B] leading-[1.2] tracking-[-0.015em]">
                Plan Your Journey
              </h2>
              <p className="text-[15px] sm:text-base font-normal text-slate-600 leading-[1.65]">
                Search Sri Lanka Railways stations, pick your travel date, and explore matching express, intercity, and slow services.
              </p>
            </div>
          </div>

          {/* Spacious Search Card */}
          <form
            onSubmit={handleSearch}
            className="bg-[#F5F7FA] rounded-2xl border border-slate-200/90 p-5 sm:p-7 space-y-5"
          >
            {errorNotice && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-xs text-red-700 font-medium">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorNotice}</span>
              </div>
            )}

            {/* Origin & Destination with Animated Swap Button */}
            <div className="flex flex-col md:flex-row items-stretch md:items-end gap-3.5">
              <StationCombobox
                label="From Station"
                dotColor="bg-[#059669]"
                value={from}
                onChange={setFrom}
                stations={stations}
                placeholder="Search departure station..."
              />

              <div className="flex justify-center md:pb-1">
                <button
                  type="button"
                  onClick={handleSwap}
                  title="Swap departure and destination"
                  aria-label="Swap stations"
                  className="w-10 h-10 rounded-full bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-slate-600 hover:text-[#059669] flex items-center justify-center transition-all shadow-xs"
                >
                  <ArrowRightLeft
                    className={`w-4 h-4 transition-transform duration-300 ${
                      swapSpin ? 'rotate-180' : 'rotate-0'
                    }`}
                  />
                </button>
              </div>

              <StationCombobox
                label="To Station"
                dotColor="bg-[#2563EB]"
                value={to}
                onChange={setTo}
                stations={stations}
                placeholder="Search destination station..."
              />
            </div>

            {/* Date, Service Type, and Submit */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
              <div>
                <label className="text-[13px] font-medium text-slate-700 mb-2 flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-[#059669]" />
                  <span>Travel Date</span>
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full h-12 px-3.5 bg-white border border-slate-200 rounded-xl text-[15px] font-medium text-[#101D2B] focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-[#059669] transition-all"
                />
              </div>

              <div>
                <label className="text-[13px] font-medium text-slate-700 mb-2 flex items-center gap-2">
                  <Train className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>Train Type / Service</span>
                </label>
                <select
                  value={trainType}
                  onChange={(e) => setTrainType(e.target.value)}
                  className="w-full h-12 px-3.5 bg-white border border-slate-200 rounded-xl text-[15px] font-medium text-[#101D2B] focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-[#2563EB] transition-all cursor-pointer"
                >
                  <option value="">All Services (Express, Intercity, Slow)</option>
                  <option value="Express">Express Trains</option>
                  <option value="Intercity">Intercity AC Services</option>
                  <option value="Normal">Normal Slow Trains</option>
                </select>
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full h-12 inline-flex items-center justify-center gap-2 bg-[#059669] hover:bg-[#047857] text-white font-semibold text-sm sm:text-[15px] leading-none px-6 rounded-xl shadow-md shadow-emerald-600/20 hover:shadow-lg transition-all active:scale-[0.99]"
                >
                  <Search className="w-4 h-4" />
                  <span>Find Train Schedules</span>
                </button>
              </div>
            </div>
          </form>

          {/* Popular Railway Corridors */}
          <div className="space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold text-slate-600 uppercase tracking-wide">
                Popular Railway Corridors
              </span>
              <span className="text-xs font-medium text-slate-400 hidden sm:inline">
                Click a corridor to populate the search form
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {POPULAR_CORRIDORS.map((corridor) => {
                const isSelected = from === corridor.from && to === corridor.to;
                return (
                  <button
                    key={corridor.to}
                    type="button"
                    onClick={() => selectCorridor(corridor)}
                    className={`group text-left rounded-2xl border overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md flex flex-col ${
                      isSelected
                        ? 'bg-emerald-50/50 border-[#059669] ring-1 ring-[#059669]/30 shadow-sm'
                        : 'bg-white border-slate-200/90 hover:border-slate-300'
                    }`}
                  >
                    <div className="relative h-24 w-full bg-[#101D2B] overflow-hidden">
                      <img
                        src={corridor.image}
                        alt={`${corridor.from} to ${corridor.to} railway corridor`}
                        loading="lazy"
                        className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#101D2B]/80 via-[#101D2B]/20 to-transparent" />
                      <span className="absolute bottom-2 left-3 text-xs font-semibold text-emerald-300 tracking-wide">
                        {corridor.line}
                      </span>
                      <span className="absolute top-2 right-2 inline-flex items-center gap-1 text-xs font-medium text-white bg-[#101D2B]/75 backdrop-blur-xs px-2 py-0.5 rounded-full">
                        <Clock className="w-3 h-3 text-emerald-400" />
                        {corridor.duration}
                      </span>
                    </div>

                    <div className="p-3.5 w-full flex items-center justify-between gap-2">
                      <div className="font-semibold text-[15px] text-[#101D2B] truncate">
                        {corridor.from} → {corridor.to}
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#059669] shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
};

export default PlanJourneySection;

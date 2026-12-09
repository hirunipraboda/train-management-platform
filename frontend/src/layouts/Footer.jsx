import React from 'react';
import { Link } from 'react-router-dom';
import {
  Train,
  Compass,
  Phone,
  ChevronRight,
  Route as RouteIcon,
  Info,
} from 'lucide-react';

const RAILWAY_LINES = [
  { name: 'Main Line (Colombo Fort – Badulla)', dot: 'bg-emerald-400', to: '/routes?from=Colombo%20Fort&to=Kandy' },
  { name: 'Coastal Line (Colombo Fort – Beliatta)', dot: 'bg-blue-400', to: '/routes?from=Colombo%20Fort&to=Galle' },
  { name: 'Northern Line (Polgahawela – Kankesanthurai)', dot: 'bg-amber-400', to: '/routes?from=Colombo%20Fort&to=Jaffna' },
  { name: 'Kelani Valley Line (Colombo – Avissawella)', dot: 'bg-teal-400', to: '/routes' },
  { name: 'Batticaloa & Trincomalee Lines', dot: 'bg-indigo-400', to: '/routes' },
  { name: 'Puttalam Line', dot: 'bg-sky-400', to: '/routes' },
];

const QUICK_LINKS = [
  { label: 'Train Schedules', to: '/routes' },
  { label: 'Live Seat Availability', to: '/routes' },
  { label: 'Intercity Express Schedules', to: '/routes?type=Intercity' },
  { label: 'Platform Departure Displays', to: '/routes' },
  { label: 'Fare Calculator', to: '/fare-calculator' },
  { label: 'Seasonal Season Tickets', to: '/fare-calculator' },
  { label: 'Railway Gazette & Regulations', to: '/fare-calculator' },
  { label: 'Lost & Found Depot', to: '/report-issue' },
];

const Footer = () => {
  return (
    <footer className="bg-gradient-to-b from-[#0B1928] to-[#081725] text-[#94A3B8] text-sm mt-auto border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-10">
        {/* Main 4-Column Footer Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">
          {/* Column 1: Brand Identity */}
          <div className="space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-xl bg-[#102438] border border-white/10 flex items-center justify-center shadow-sm">
                <Train className="w-5 h-5 text-emerald-400" />
              </div>
              <div className="flex flex-col leading-tight">
                <span className="text-[18px] font-bold tracking-tight text-[#F8FAFC]">
                  TrainTrack
                </span>
                <span className="text-[11px] font-semibold tracking-wider uppercase text-emerald-400 mt-0.5">
                  Sri Lanka Railways
                </span>
              </div>
            </Link>

            <p className="text-[#94A3B8] text-sm leading-relaxed max-w-xs">
              Your trusted railway companion for train schedules, journey planning and passenger services across Sri Lanka.
            </p>

            <div className="inline-flex items-center gap-2 bg-[#102438] border border-white/10 rounded-xl px-3.5 py-2 text-[13px] text-[#F8FAFC]">
              <Info className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="font-medium">Railway Information Platform</span>
            </div>
          </div>

          {/* Column 2: Railway Network */}
          <div>
            <h4 className="text-[#F8FAFC] font-semibold text-[13px] uppercase tracking-wider mb-4 flex items-center gap-2">
              <RouteIcon className="w-3.5 h-3.5 text-emerald-400" />
              <span>Railway Network</span>
            </h4>
            <ul className="space-y-2.5 text-[14px]">
              {RAILWAY_LINES.map((line) => (
                <li key={line.name}>
                  <Link
                    to={line.to}
                    className="group flex items-start gap-2.5 text-[#94A3B8] hover:text-[#F8FAFC] transition-colors"
                  >
                    <span className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${line.dot}`} />
                    <span className="leading-snug">{line.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Quick Links */}
          <div>
            <h4 className="text-[#F8FAFC] font-semibold text-[13px] uppercase tracking-wider mb-4 flex items-center gap-2">
              <Compass className="w-3.5 h-3.5 text-blue-400" />
              <span>Quick Links</span>
            </h4>
            <ul className="space-y-2 text-[14px]">
              {QUICK_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.to}
                    className="group inline-flex items-center gap-1.5 text-[#94A3B8] hover:text-[#F8FAFC] transition-colors"
                  >
                    <ChevronRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-all shrink-0" />
                    <span>{link.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Passenger Support / Helpline */}
          <div>
            <h4 className="text-[#F8FAFC] font-semibold text-[13px] uppercase tracking-wider mb-4 flex items-center gap-2">
              <Phone className="w-3.5 h-3.5 text-emerald-400" />
              <span>Passenger Support</span>
            </h4>
            <div className="bg-[#102438] p-5 rounded-2xl border border-white/10 space-y-3 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-400/20 text-emerald-400 flex items-center justify-center shrink-0">
                  <Phone className="w-3.5 h-3.5" />
                </span>
                <span className="text-xs uppercase tracking-wider text-[#94A3B8] font-medium">
                  Sri Lanka Railways Helpline
                </span>
              </div>

              <a
                href="tel:1971"
                className="text-3xl font-bold text-[#F8FAFC] hover:text-emerald-400 tracking-tight block transition-colors"
              >
                1971
              </a>

              <p className="text-[13px] text-[#94A3B8] leading-relaxed">
                Passenger assistance and railway information.
              </p>

              <div className="pt-3 border-t border-white/10 text-[13px] text-[#94A3B8] space-y-1">
                <span className="block text-xs uppercase tracking-wider text-slate-400 font-medium">
                  Central Train Control Office
                </span>
                <div>
                  Colombo Fort Operations:{' '}
                  <a
                    href="tel:+94112434215"
                    className="font-semibold text-[#F8FAFC] hover:text-emerald-400 transition-colors whitespace-nowrap"
                  >
                    +94 11 2434215
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Section */}
        <div className="pt-6 border-t border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4 text-[13px] text-[#94A3B8]">
          <div className="space-y-0.5 text-center md:text-left">
            <p className="text-[#F8FAFC] font-medium">
              © 2026 TrainTrack. All rights reserved.
            </p>
            <p className="text-[#94A3B8]">
              Designed and developed as an academic software initiative.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center md:justify-end gap-3 shrink-0">
            <Link to="/report-issue" className="hover:text-[#F8FAFC] transition-colors">
              Privacy Policy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

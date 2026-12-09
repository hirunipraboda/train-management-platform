import React from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, Calculator, Radio, MessageSquareHeart, ArrowRight, Compass } from 'lucide-react';
import ScrollReveal from '../ScrollReveal';

const QUICK_SERVICES = [
  {
    title: 'Train Schedules',
    description: 'Search daily timetables, intermediate stops, and departure times across all lines.',
    actionLabel: 'View Timetables',
    to: '/routes',
    icon: CalendarClock,
    iconBg: 'bg-emerald-50 text-[#059669] border-emerald-200/70 group-hover:bg-[#059669] group-hover:text-white',
    accentBorder: 'hover:border-emerald-400/60',
    accentText: 'text-[#059669]',
  },
  {
    title: 'Fare Calculator',
    description: 'Estimate 1st, 2nd, and 3rd class LKR ticket fares before your railway journey.',
    actionLabel: 'Estimate Fares',
    to: '/fare-calculator',
    icon: Calculator,
    iconBg: 'bg-blue-50 text-[#2563EB] border-blue-200/70 group-hover:bg-[#2563EB] group-hover:text-white',
    accentBorder: 'hover:border-blue-400/60',
    accentText: 'text-[#2563EB]',
  },
  {
    title: 'Live Railway Tracking',
    description: 'Inspect railway corridors, station markers, and verified operational train updates.',
    actionLabel: 'Open Live Map',
    to: '/live-tracking',
    icon: Radio,
    iconBg: 'bg-teal-50 text-teal-700 border-teal-200/70 group-hover:bg-teal-600 group-hover:text-white',
    accentBorder: 'hover:border-teal-400/60',
    accentText: 'text-teal-700',
  },
  {
    title: 'Passenger Feedback',
    description: 'Share journey ratings, service reviews, and feedback to improve passenger travel.',
    actionLabel: 'Share Feedback',
    to: '/feedback',
    icon: MessageSquareHeart,
    iconBg: 'bg-slate-100 text-[#101D2B] border-slate-200/80 group-hover:bg-[#101D2B] group-hover:text-white',
    accentBorder: 'hover:border-slate-400/70',
    accentText: 'text-[#101D2B]',
  },
];

const QuickAccessSection = () => {
  return (
    <section id="quick-access" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-xs font-semibold text-[#059669] tracking-wide uppercase">
            <Compass className="w-3.5 h-3.5" />
            <span>Railway Services</span>
          </div>
          <h2 className="text-[clamp(1.75rem,3vw,2.5rem)] font-bold text-[#101D2B] leading-[1.2] tracking-[-0.015em]">
            Everything You Need for Your Journey
          </h2>
          <p className="text-[15px] sm:text-base font-normal text-slate-600 leading-[1.6]">
            Your railway journey starts with the right information.
          </p>
        </div>
      </div>

      {/* Desktop: 4 in 1 row | Tablet & Mobile: 2 columns */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
        {QUICK_SERVICES.map((service, idx) => {
          const Icon = service.icon;
          return (
            <ScrollReveal key={service.title} delay={idx * 75}>
              <Link
                to={service.to}
                className={`group h-full bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-6 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between gap-4 ${service.accentBorder}`}
              >
                <div className="space-y-3.5">
                  <span
                    className={`w-11 h-11 rounded-xl border flex items-center justify-center transition-all duration-300 group-hover:scale-105 ${service.iconBg}`}
                  >
                    <Icon className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="text-[18px] sm:text-[20px] font-semibold text-[#101D2B] leading-[1.3]">
                      {service.title}
                    </h3>
                    <p className="text-[14px] sm:text-[15px] font-normal text-slate-600 leading-[1.6] mt-1.5 hidden sm:block">
                      {service.description}
                    </p>
                  </div>
                </div>

                <div
                  className={`flex items-center justify-between text-sm font-semibold pt-3 border-t border-slate-100 ${service.accentText}`}
                >
                  <span>{service.actionLabel}</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1.5" />
                </div>
              </Link>
            </ScrollReveal>
          );
        })}
      </div>
    </section>
  );
};

export default QuickAccessSection;

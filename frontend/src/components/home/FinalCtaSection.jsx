import React from 'react';
import { Link } from 'react-router-dom';
import { Route as RouteIcon, Ticket, ArrowRight } from 'lucide-react';
import ctaLandscapeImg from '../../assets/trains/udarata-menike.jpg';
import ScrollReveal from '../ScrollReveal';

const FinalCtaSection = () => {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <ScrollReveal>
        <div className="relative overflow-hidden rounded-3xl bg-[#081725] text-white shadow-xl border border-slate-800">
          <img
            src={ctaLandscapeImg}
            alt="Sri Lankan upcountry passenger train travelling through scenic green hills"
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#081725]/95 via-[#101D2B]/85 to-[#081725]/65" />

          <div className="relative z-10 px-6 py-12 sm:px-12 sm:py-16 lg:py-20 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-2xl space-y-3">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-xs font-semibold uppercase tracking-wide text-emerald-300">
                TrainTrack • Sri Lanka Railways
              </span>
              <h2 className="text-[clamp(1.75rem,3vw,2.5rem)] font-bold tracking-[-0.015em] leading-[1.2] text-white">
                Your Next Journey Begins Here.
              </h2>
              <p className="text-[15px] sm:text-base font-normal text-slate-200 leading-[1.65] max-w-xl">
                Explore railway routes, discover destinations and make every journey memorable.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
              <Link
                to="/routes"
                className="inline-flex items-center justify-center gap-2 bg-[#059669] hover:bg-[#047857] text-white font-semibold text-sm sm:text-[15px] leading-none px-6 py-3.5 rounded-xl shadow-lg shadow-emerald-950/30 transition-all"
              >
                <RouteIcon className="w-4 h-4" />
                <span>Explore Train Routes</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                to="/booking"
                className="inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 backdrop-blur-md text-white font-semibold text-sm sm:text-[15px] leading-none px-6 py-3.5 rounded-xl border border-white/25 transition-all"
              >
                <Ticket className="w-4 h-4 text-emerald-300" />
                <span>Plan Your Journey</span>
              </Link>
            </div>
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
};

export default FinalCtaSection;

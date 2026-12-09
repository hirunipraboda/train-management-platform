import React, { useState, useEffect, useRef } from 'react';
import { History, ExternalLink, Compass, Train, MapPin, Milestone } from 'lucide-react';
import cgrSteamImg from '../../assets/trains/cgr-steam-history.jpg';

const HISTORICAL_MILESTONES = [
  {
    year: '1858',
    title: 'Construction Begins',
    desc: "The foundation of Sri Lanka's railway development began under Governor Sir Henry Ward.",
    icon: Milestone,
  },
  {
    year: '1864',
    title: 'First Train Journey',
    desc: 'The first train ran between Colombo and Ambepussa.',
    icon: Train,
  },
  {
    year: '1867',
    title: 'Railway Reaches Kandy',
    desc: 'The Main Line was extended to Kandy.',
    icon: MapPin,
  },
  {
    year: '1895',
    title: 'Coastal Line Development',
    desc: 'The railway network expanded along the southern coastal region.',
    icon: Compass,
  },
  {
    year: '1924',
    title: 'Main Line Reaches Badulla',
    desc: 'The upcountry railway extension reached Badulla.',
    icon: History,
  },
];

const RailwayHistorySection = () => {
  const timelineRef = useRef(null);
  const [timelineVisible, setTimelineVisible] = useState(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  });

  useEffect(() => {
    if (timelineVisible) return;
    const el = timelineRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setTimelineVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setTimelineVisible(true);
            observer.unobserve(el);
          }
        });
      },
      { rootMargin: '60px 0px', threshold: 0.15 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [timelineVisible]);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 lg:p-10 shadow-sm space-y-8">
        {/* Header */}
        <div className="max-w-2xl space-y-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-xs font-semibold text-[#059669] tracking-wide uppercase">
            <History className="w-3.5 h-3.5 text-[#059669]" />
            <span>Our Railway Heritage</span>
          </div>
          <h2 className="text-[clamp(1.75rem,3vw,2.5rem)] font-bold text-[#101D2B] leading-[1.2] tracking-[-0.015em]">
            A Journey Through Time
          </h2>
          <p className="text-[15px] sm:text-base font-normal text-slate-600 leading-[1.65]">
            Discover the history behind the railway network that connects our island.
          </p>
        </div>

        {/* Two-Column Editorial Storytelling Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Historical Ceylon Government Railway Photograph */}
          <div className="lg:col-span-5 space-y-3 lg:sticky lg:top-24">
            <div className="group relative rounded-2xl overflow-hidden border border-slate-200 bg-[#101D2B] shadow-md">
              <div className="aspect-[4/3] sm:aspect-[16/11] lg:aspect-[4/5] overflow-hidden">
                <img
                  src={cgrSteamImg}
                  alt="Historical Ceylon Government Railway J2 class Hunslet steam locomotive No. 177 at Maradana railway station, 1913"
                  loading="lazy"
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
                />
              </div>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#101D2B]/95 via-[#101D2B]/65 to-transparent p-5 text-white">
                <span className="text-xs font-semibold uppercase tracking-wide text-emerald-400 block">
                  Ceylon Government Railway Archive (1913)
                </span>
                <p className="text-[13px] sm:text-sm font-normal text-slate-200 mt-1 leading-relaxed">
                  J2 Class Hunslet steam locomotive No. 177 at Maradana Railway Station.
                </p>
              </div>
            </div>
          </div>

          {/* Right: Editorial Introduction & Scroll-Triggered Timeline */}
          <div className="lg:col-span-7 space-y-6">
            <div className="p-5 rounded-2xl bg-[#F5F7FA] border border-slate-200/80">
              <p className="text-[15px] sm:text-base font-normal text-[#101D2B] leading-[1.7]">
                Sri Lanka&apos;s railway story began in 1864, initially developed to transport coffee and tea from the hill country to Colombo for export. Over time, railway lines expanded across the island, connecting communities, industries and important destinations. Today, the railway remains an important part of Sri Lanka&apos;s transport history and cultural identity.
              </p>
            </div>

            {/* Vertical Animated Timeline */}
            <div ref={timelineRef} className="relative pl-8 space-y-4">
              {/* Animated vertical track */}
              <div
                aria-hidden="true"
                className={`absolute left-[13px] top-3 bottom-3 w-0.5 bg-gradient-to-b from-[#059669] via-[#2563EB] to-slate-300 origin-top transition-transform duration-1000 ease-out motion-reduce:transition-none ${
                  timelineVisible ? 'scale-y-100' : 'scale-y-0'
                }`}
              />

              {HISTORICAL_MILESTONES.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.year}
                    style={{ transitionDelay: timelineVisible ? `${idx * 120}ms` : '0ms' }}
                    className={`relative p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-emerald-300 hover:shadow-md transition-all duration-700 ease-out motion-reduce:transition-none ${
                      timelineVisible
                        ? 'opacity-100 translate-y-0'
                        : 'opacity-0 translate-y-4'
                    }`}
                  >
                    <span
                      style={{ transitionDelay: timelineVisible ? `${idx * 120 + 80}ms` : '0ms' }}
                      className={`w-7 h-7 rounded-full bg-[#101D2B] text-white flex items-center justify-center absolute -left-[32px] top-4 ring-4 ring-white transition-transform duration-500 ${
                        timelineVisible ? 'scale-100' : 'scale-75'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 text-emerald-400" />
                    </span>

                    <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-[#2563EB] border border-blue-200/80 tabular-nums">
                        {item.year}
                      </span>
                      <h3 className="text-base sm:text-[18px] font-semibold text-[#101D2B] leading-snug">
                        {item.title}
                      </h3>
                    </div>
                    <p className="text-[15px] font-normal text-slate-600 leading-[1.6]">
                      {item.desc}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="pt-1">
              <a
                href="https://www.railway.gov.lk/web/index.php?Itemid=181&id=137&lang=en&option=com_content&view=article"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#2563EB] hover:text-[#1D4ED8] bg-blue-50/70 hover:bg-blue-50 border border-blue-200/80 px-4 py-2.5 rounded-xl transition-colors"
              >
                <span>Explore Railway History (Sri Lanka Railways)</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default RailwayHistorySection;

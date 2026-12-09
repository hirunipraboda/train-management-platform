import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Train, ArrowRight, Compass, Route as RouteIcon } from 'lucide-react';
import { trainService } from '../../services/trainService';
import ScrollReveal from '../ScrollReveal';

import podiMenikeImg from '../../assets/trains/podi-menike.jpg';
import udarataMenikeImg from '../../assets/trains/udarata-menike.jpg';
import ruhunuKumariImg from '../../assets/trains/ruhunu-kumari.jpg';
import yalDeviImg from '../../assets/trains/yal-devi.jpg';
import udayaDeviImg from '../../assets/trains/udaya-devi.jpg';
import meenagayaImg from '../../assets/trains/meenagaya.jpg';

const FAMOUS_TRAINS = [
  {
    name: 'Podi Menike',
    category: 'Hill Country Express',
    line: 'Main Line',
    origin: 'Colombo Fort',
    destination: 'Badulla',
    exploreTo: '/routes?from=Colombo%20Fort&to=Kandy',
    image: podiMenikeImg,
    alt: 'Podi Menike express passenger train travelling across a hill-country railway bridge near Ella, Sri Lanka',
    isContextualImage: false,
    description:
      "One of Sri Lanka's well-known upcountry express services, connecting Colombo with Badulla through Kandy, Nanu Oya and Ella.",
  },
  {
    name: 'Udarata Menike',
    category: 'Upcountry Express',
    line: 'Main Line',
    origin: 'Colombo Fort',
    destination: 'Badulla',
    exploreTo: '/routes?from=Colombo%20Fort&to=Kandy',
    image: udarataMenikeImg,
    alt: 'Udarata Menike express train curving along the Colombo–Badulla upcountry railway line',
    isContextualImage: false,
    description:
      'An established express service connecting Colombo with the central highlands and Badulla through scenic upcountry terrain.',
  },
  {
    name: 'Ruhunu Kumari',
    category: 'Coastal Express',
    line: 'Coastal Line',
    origin: 'Maradana',
    destination: 'Matara',
    exploreTo: '/routes?from=Maradana&to=Matara',
    image: ruhunuKumariImg,
    alt: 'Ruhunu Kumari Express train hauled by a Sri Lanka Railways locomotive along the Coastal Line',
    isContextualImage: false,
    description:
      'A popular southern railway service connecting the Colombo area with Matara along the coastal railway corridor.',
  },
  {
    name: 'Yal Devi',
    category: 'Northern Express',
    line: 'Northern Line',
    origin: 'Colombo area',
    destination: 'Kankesanthurai',
    exploreTo: '/routes?from=Colombo%20Fort&to=Jaffna',
    image: yalDeviImg,
    alt: 'Northern Line railway service operating at Jaffna on the Colombo–Kankesanthurai corridor',
    isContextualImage: false,
    description:
      'A well-known northern railway service connecting the Colombo area with the Jaffna region and the northern terminus.',
  },
  {
    name: 'Udaya Devi',
    category: 'Eastern Express',
    line: 'Batticaloa Line',
    origin: 'Colombo Fort',
    destination: 'Batticaloa',
    exploreTo: '/routes?type=Express',
    image: udayaDeviImg,
    alt: 'Udaya Devi express train passing green paddy fields near Pothuhera en route to Batticaloa',
    isContextualImage: false,
    description:
      'An express service connecting Colombo with Batticaloa, providing a vital railway link to the Eastern Province.',
  },
  {
    name: 'Meenagaya',
    category: 'Intercity Express',
    line: 'Batticaloa Line',
    origin: 'Colombo',
    destination: 'Batticaloa',
    exploreTo: '/routes?type=Intercity',
    image: meenagayaImg,
    alt: 'Batticaloa railway station terminus serving the Eastern Line corridor for the Meenagaya intercity service',
    isContextualImage: true,
    description:
      'A long-distance intercity service connecting Colombo and Batticaloa along the Eastern railway corridor.',
  },
];

const FamousTrainsSection = () => {
  const [dbTrains, setDbTrains] = useState([]);

  useEffect(() => {
    trainService
      .getAllTrains()
      .then((data) => setDbTrains(Array.isArray(data) ? data : []))
      .catch(() => setDbTrains([]));
  }, []);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="max-w-2xl space-y-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200/80 text-xs font-semibold text-[#2563EB] tracking-wide uppercase">
            <Compass className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>Iconic Services</span>
          </div>
          <h2 className="text-[clamp(1.75rem,3vw,2.5rem)] font-bold text-[#101D2B] leading-[1.2] tracking-[-0.015em]">
            Discover Sri Lanka&apos;s Famous Trains
          </h2>
          <p className="text-[15px] sm:text-base font-normal text-slate-600 leading-[1.65]">
            Every train has a destination. Every journey has a story.
          </p>
        </div>

        <span className="text-xs font-medium text-slate-500 sm:hidden">
          Swipe to explore →
        </span>
      </div>

      {/* Mobile: Horizontal Swipeable Carousel | Tablet: 2 Columns | Desktop: 3 Columns */}
      <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 pb-3 -mx-4 px-4 no-scrollbar sm:mx-0 sm:px-0 sm:pb-0 sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:gap-6 sm:overflow-visible">
        {FAMOUS_TRAINS.map((item, idx) => {
          const matchedDbTrain = dbTrains.find(
            (t) => t.trainName?.toLowerCase() === item.name.toLowerCase()
          );

          return (
            <ScrollReveal
              key={item.name}
              delay={idx * 70}
              className="min-w-[82%] snap-start sm:min-w-0 flex"
            >
              <article className="group w-full bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-xl hover:-translate-y-1 hover:border-slate-300 transition-all duration-300 overflow-hidden flex flex-col justify-between">
                <div>
                  {/* Train Photograph with consistent aspect ratio */}
                  <div className="relative aspect-[16/10] bg-[#101D2B] overflow-hidden">
                    <img
                      src={item.image}
                      alt={item.alt}
                      loading="lazy"
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#101D2B]/90 via-[#101D2B]/25 to-transparent" />

                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white/95 text-[#101D2B] shadow-xs">
                        {item.category}
                      </span>
                      {matchedDbTrain?.trainNumber && (
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#101D2B]/85 text-emerald-400 border border-white/15 tabular-nums">
                          #{matchedDbTrain.trainNumber}
                        </span>
                      )}
                    </div>

                    {item.isContextualImage && (
                      <span className="absolute top-3 right-3 text-xs font-medium px-2 py-0.5 rounded bg-[#101D2B]/75 text-slate-200 border border-white/15">
                        Route Terminus Photo
                      </span>
                    )}

                    <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2 text-white">
                      <div>
                        <h3 className="text-[20px] font-semibold tracking-tight leading-snug">{item.name}</h3>
                        <span className="text-xs font-medium text-emerald-300 inline-flex items-center gap-1">
                          <RouteIcon className="w-3 h-3" />
                          {item.line}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-5 space-y-4">
                    <p className="text-[15px] font-normal text-slate-600 leading-[1.6] line-clamp-3">
                      {item.description}
                    </p>

                    {/* Route Origin -> Destination */}
                    <div className="p-3.5 rounded-xl bg-[#F5F7FA] border border-slate-200/80 flex items-center justify-between gap-2 text-[13px]">
                      <div>
                        <span className="text-xs font-medium uppercase tracking-wide text-slate-400 block">
                          Origin
                        </span>
                        <span className="font-semibold text-[#101D2B]">{item.origin}</span>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#059669] shrink-0 transition-transform duration-300 group-hover:translate-x-0.5" />
                      <div className="text-right">
                        <span className="text-xs font-medium uppercase tracking-wide text-slate-400 block">
                          Destination
                        </span>
                        <span className="font-semibold text-[#101D2B]">{item.destination}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Footer */}
                <div className="px-5 pb-5">
                  <Link
                    to={item.exploreTo}
                    className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-[#101D2B] hover:bg-[#059669] text-white text-sm font-semibold leading-none transition-colors"
                  >
                    <Train className="w-3.5 h-3.5" />
                    <span>Explore Route</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                  </Link>
                </div>
              </article>
            </ScrollReveal>
          );
        })}
      </div>
    </section>
  );
};

export default FamousTrainsSection;

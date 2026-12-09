import React from 'react';
import { Link } from 'react-router-dom';
import { Route as RouteIcon, ArrowRight, MapPin } from 'lucide-react';
import ScrollReveal from '../ScrollReveal';

import mainLineImg from '../../assets/trains/podi-menike.jpg';
import coastalLineImg from '../../assets/trains/ruhunu-kumari.jpg';
import northernLineImg from '../../assets/trains/yal-devi.jpg';
import easternLineImg from '../../assets/trains/udaya-devi.jpg';

const RAILWAY_CORRIDORS = [
  {
    name: 'Main Line',
    corridor: 'Colombo Fort – Kandy – Badulla',
    badge: 'Upcountry Heritage',
    description:
      'Climbs from Colombo through Kandy, Nanu Oya, and Ella into the central highlands, serving major tea-country towns.',
    image: mainLineImg,
    alt: 'Main Line passenger train crossing a scenic bridge in the Sri Lankan hill country',
    to: '/routes?from=Colombo%20Fort&to=Kandy',
  },
  {
    name: 'Coastal Line',
    corridor: 'Colombo Fort – Galle – Matara',
    badge: 'Southern Coast',
    description:
      'Runs southward along Sri Lanka’s Indian Ocean coastline, linking Colombo with Galle, Matara, and Beliatta.',
    image: coastalLineImg,
    alt: 'Coastal Line express train operating along southern Sri Lanka',
    to: '/routes?from=Colombo%20Fort&to=Matara',
  },
  {
    name: 'Northern Line',
    corridor: 'Polgahawela – Anuradhapura – Jaffna',
    badge: 'North-Central & Peninsula',
    description:
      'Connects the western network via Polgahawela and Anuradhapura to Jaffna and Kankesanthurai in the far north.',
    image: northernLineImg,
    alt: 'Northern Line railway service at Jaffna station',
    to: '/routes?from=Colombo%20Fort&to=Jaffna',
  },
  {
    name: 'Eastern Line',
    corridor: 'Maho – Polonnaruwa – Batticaloa',
    badge: 'East Coast Link',
    description:
      'Crosses the north-central plains to serve Polonnaruwa, Batticaloa, and the Trincomalee branch corridor.',
    image: easternLineImg,
    alt: 'Eastern Line express train passing green paddy fields en route to Batticaloa',
    to: '/routes?type=Express',
  },
];

const RailwayNetworkSection = () => {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="max-w-2xl space-y-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-xs font-semibold text-[#059669] tracking-wide uppercase">
            <RouteIcon className="w-3.5 h-3.5 text-[#059669]" />
            <span>Island-Wide Corridors</span>
          </div>
          <h2 className="text-[clamp(1.75rem,3vw,2.5rem)] font-bold text-[#101D2B] leading-[1.2] tracking-[-0.015em]">
            Explore the Railway Network
          </h2>
          <p className="text-[15px] sm:text-base font-normal text-slate-600 leading-[1.65]">
            Discover the railway lines connecting Sri Lanka&apos;s cities, communities and destinations.
          </p>
        </div>

        <Link
          to="/routes"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#101D2B] hover:text-[#059669] bg-white border border-slate-200 hover:border-emerald-300 px-4 py-2.5 rounded-xl shadow-xs transition-colors self-start md:self-auto"
        >
          <span>Browse All Routes</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* 4 Large Photographic Corridor Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 lg:gap-6">
        {RAILWAY_CORRIDORS.map((line, idx) => (
          <ScrollReveal key={line.name} delay={idx * 90}>
            <Link
              to={line.to}
              className="group relative block rounded-3xl overflow-hidden bg-[#101D2B] border border-slate-200/80 shadow-md hover:shadow-2xl transition-all duration-300 aspect-[16/10] sm:aspect-[16/9]"
            >
              <img
                src={line.image}
                alt={line.alt}
                loading="lazy"
                className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#081725]/95 via-[#081725]/55 to-[#081725]/20 group-hover:via-[#081725]/60 transition-colors" />

              <div className="relative h-full p-5 sm:p-7 flex flex-col justify-between text-white">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-xs font-medium tracking-wide text-emerald-300">
                    {line.badge}
                  </span>
                </div>

                <div className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-200">
                    <MapPin className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                    <span>{line.corridor}</span>
                  </div>
                  <h3 className="text-[20px] sm:text-[22px] font-semibold leading-[1.3] tracking-tight text-white">
                    {line.name}
                  </h3>
                  <p className="text-[15px] font-normal text-slate-200/95 leading-[1.6] line-clamp-2 max-w-lg">
                    {line.description}
                  </p>
                  <div className="pt-2 inline-flex items-center gap-2 text-sm font-semibold text-[#10B981] group-hover:text-emerald-300 transition-colors">
                    <span>Explore Route</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1.5" />
                  </div>
                </div>
              </div>
            </Link>
          </ScrollReveal>
        ))}
      </div>
    </section>
  );
};

export default RailwayNetworkSection;

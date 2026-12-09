import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import heroBridgeImg from '../assets/hero-nine-arch-bridge.jpg';
import ScrollReveal from '../components/ScrollReveal';
import QuickAccessSection from '../components/home/QuickAccessSection';
import RailwayHistorySection from '../components/home/RailwayHistorySection';
import FamousTrainsSection from '../components/home/FamousTrainsSection';
import RailwayNetworkSection from '../components/home/RailwayNetworkSection';
import PlanJourneySection from '../components/home/PlanJourneySection';
import LiveTrackingSection from '../components/home/LiveTrackingSection';
import FinalCtaSection from '../components/home/FinalCtaSection';
import {
  Train,
  Ticket,
  Route as RouteIcon,
  ChevronDown,
} from 'lucide-react';

const useCountUp = (target, duration = 1100) => {
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const [count, setCount] = useState(() => (prefersReducedMotion ? target : 0));

  useEffect(() => {
    if (prefersReducedMotion) {
      setCount(target);
      return;
    }

    let frameId;
    const startTime = performance.now();

    const step = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(eased * target));
      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [target, duration, prefersReducedMotion]);

  return count;
};

const HomePage = () => {
  const networkKm = useCountUp(1508);
  const dailyTrains = useCountUp(300);

  const videoRef = useRef(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(max-width: 767px)').matches
      : false
  );
  const [videoReady, setVideoReady] = useState(false);
  const [videoFallback, setVideoFallback] = useState(() => {
    if (typeof navigator !== 'undefined' && navigator.connection) {
      const { saveData, effectiveType } = navigator.connection;
      if (saveData || effectiveType === 'slow-2g' || effectiveType === '2g') {
        return true;
      }
    }
    return false;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobileQuery = window.matchMedia('(max-width: 767px)');

    const handleMotionChange = (e) => setPrefersReducedMotion(e.matches);
    const handleMobileChange = (e) => setIsMobileViewport(e.matches);

    motionQuery.addEventListener('change', handleMotionChange);
    mobileQuery.addEventListener('change', handleMobileChange);

    return () => {
      motionQuery.removeEventListener('change', handleMotionChange);
      mobileQuery.removeEventListener('change', handleMobileChange);
    };
  }, []);

  const shouldShowVideo = !prefersReducedMotion && !isMobileViewport && !videoFallback;

  useEffect(() => {
    if (!shouldShowVideo || !videoRef.current) return;

    const videoEl = videoRef.current;
    videoEl.muted = true;
    const playPromise = videoEl.play();

    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        setVideoFallback(true);
      });
    }
    const handleVisibilityChange = () => {
      if (!videoRef.current) return;
      if (document.hidden) {
        videoRef.current.pause();
      } else {
        videoRef.current.play()?.catch(() => {});
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [shouldShowVideo]);

  return (
    <div className="bg-[#F5F7FA] space-y-14 sm:space-y-16 pb-16">
      {/* 1. Hero Section – Cinematic Sri Lankan Railway Video Experience */}
      <section className="relative overflow-hidden bg-[#081725] text-white border-b border-slate-800/80 min-h-[580px] sm:min-h-[660px] lg:min-h-[min(88vh,860px)] flex items-center">
        {/* Poster / Fallback Image (renders immediately; used on mobile, reduced motion, or autoplay block) */}
        <img
          src={heroBridgeImg}
          alt="Sri Lankan passenger train crossing the Nine Arch Bridge in the hill country"
          fetchPriority="high"
          className={`absolute inset-0 w-full h-full object-cover object-center ${
            !shouldShowVideo && !prefersReducedMotion ? 'animate-hero-zoom' : ''
          }`}
        />

        {/* Cinematic Sri Lankan Railway Background Video (Desktop & Tablet) */}
        {shouldShowVideo && (
          <video
            ref={videoRef}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            poster={heroBridgeImg}
            disablePictureInPicture
            disableRemotePlayback
            aria-hidden="true"
            tabIndex={-1}
            onPlaying={() => setVideoReady(true)}
            onError={() => setVideoFallback(true)}
            className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-1000 ease-out pointer-events-none ${
              videoReady ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <source src="/videos/sri-lanka-railway-hero.mp4" type="video/mp4" />
          </video>
        )}

        {/* Balanced Dark Navy Gradient Overlays – strong left legibility, clear train & ocean scenery */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#081725]/92 via-[#081725]/55 via-55% to-[#081725]/15"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#081725]/70 via-transparent via-35% to-[#081725]/25"
        />

        <div className="max-w-[1400px] mx-auto w-full px-5 sm:px-8 lg:px-12 xl:px-14 pt-14 pb-20 sm:pt-16 sm:pb-24 lg:py-20 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-10 lg:gap-10 xl:gap-14">
            {/* Left Column (~60%): Main Introduction */}
            <div className="lg:col-span-7 flex flex-col items-start text-left">
              <div
                style={{ animationDelay: '60ms' }}
                className="animate-hero-fade-up inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-[11px] sm:text-xs font-semibold tracking-[0.08em] uppercase text-slate-100 shadow-sm"
              >
                <span className="w-2 h-2 rounded-full bg-[#10B981] shrink-0" />
                <span>Sri Lanka Railway Information Platform</span>
              </div>

              <h1
                style={{ animationDelay: '140ms' }}
                className="animate-hero-fade-up mt-6 text-[36px] sm:text-[46px] md:text-[52px] lg:text-[56px] xl:text-[66px] 2xl:text-[70px] font-bold tracking-[-0.03em] text-white leading-[1.07] drop-shadow-sm"
              >
                <span className="block sm:whitespace-nowrap">Discover Sri Lanka</span>
                <span className="block text-[#10B981]">by Train.</span>
              </h1>

              <p
                style={{ animationDelay: '220ms' }}
                className="animate-hero-fade-up mt-5 text-[15px] sm:text-[17px] lg:text-[18px] font-normal text-slate-100/90 leading-[1.65] max-w-[600px]"
              >
                From misty mountain landscapes to breathtaking coastal journeys, explore the beauty of Sri Lanka through its railway network.
              </p>

              {/* Primary & Secondary CTAs */}
              <div
                style={{ animationDelay: '300ms' }}
                className="animate-hero-fade-up mt-8 w-full sm:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5"
              >
                <Link
                  to="/booking"
                  className="group inline-flex items-center justify-center gap-2.5 h-[52px] px-7 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white font-semibold text-[15px] leading-none shadow-lg shadow-emerald-950/40 hover:shadow-xl hover:shadow-emerald-950/50 hover:-translate-y-0.5 transition-all duration-300 active:translate-y-0 whitespace-nowrap"
                >
                  <Ticket className="w-[18px] h-[18px] shrink-0 transition-transform duration-300 group-hover:scale-110" />
                  <span>Plan Your Journey</span>
                </Link>

                <Link
                  to="/routes"
                  className="group inline-flex items-center justify-center gap-2.5 h-[52px] px-6 rounded-xl bg-white/10 hover:bg-white/[0.18] backdrop-blur-md text-white font-semibold text-[15px] leading-none border border-white/25 hover:border-white/45 hover:-translate-y-0.5 transition-all duration-300 active:translate-y-0 whitespace-nowrap"
                >
                  <RouteIcon className="w-[18px] h-[18px] shrink-0 text-emerald-400 transition-transform duration-300 group-hover:translate-x-0.5" />
                  <span>Explore Train Routes</span>
                </Link>
              </div>
            </div>

            {/* Right Column (~40%): Connected Glassmorphism Railway Statistics Panel */}
            <div
              style={{ animationDelay: '360ms' }}
              className="animate-hero-fade-right lg:col-span-5 w-full sm:max-w-[460px] lg:max-w-[440px] xl:max-w-[470px] lg:justify-self-end"
            >
              <div className="bg-[#081725]/55 backdrop-blur-xl border border-white/15 rounded-2xl p-1.5 sm:p-2 shadow-2xl shadow-black/30">
                <div className="grid grid-cols-2 divide-x divide-white/10">
                  <div className="group px-3.5 py-4 sm:px-5 sm:py-5 lg:px-4 xl:px-6 xl:py-6 rounded-l-xl hover:bg-white/[0.06] transition-colors duration-300 flex flex-col justify-between gap-3.5">
                    <span className="w-9 h-9 rounded-xl bg-[#10B981]/20 border border-[#10B981]/30 text-[#10B981] flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-105">
                      <RouteIcon className="w-[18px] h-[18px]" />
                    </span>
                    <div>
                      <div className="text-[20px] sm:text-[26px] lg:text-[22px] xl:text-[28px] font-bold text-white tracking-tight leading-none tabular-nums whitespace-nowrap">
                        {networkKm.toLocaleString()}+ KM
                      </div>
                      <div className="text-xs sm:text-[13px] font-medium text-slate-300 mt-1.5">
                        Railway Network
                      </div>
                    </div>
                  </div>

                  <div className="group px-3.5 py-4 sm:px-5 sm:py-5 lg:px-4 xl:px-6 xl:py-6 rounded-r-xl hover:bg-white/[0.06] transition-colors duration-300 flex flex-col justify-between gap-3.5">
                    <span className="w-9 h-9 rounded-xl bg-[#2563EB]/25 border border-[#2563EB]/40 text-blue-300 flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-105">
                      <Train className="w-[18px] h-[18px]" />
                    </span>
                    <div>
                      <div className="text-[20px] sm:text-[26px] lg:text-[22px] xl:text-[28px] font-bold text-[#10B981] tracking-tight leading-none tabular-nums whitespace-nowrap">
                        {dailyTrains}+ Trains
                      </div>
                      <div className="text-xs sm:text-[13px] font-medium text-slate-300 mt-1.5">
                        Daily Services
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Scroll-down indicator */}
        <a
          href="#quick-access"
          aria-label="Scroll to railway services"
          className="group hidden sm:inline-flex flex-col items-center gap-1 absolute bottom-6 left-1/2 -translate-x-1/2 z-10 text-xs font-medium text-slate-200/90 hover:text-white transition-colors"
        >
          <span>Scroll to explore</span>
          <ChevronDown className="w-4 h-4 text-emerald-400 transition-transform duration-300 group-hover:translate-y-0.5" />
        </a>
      </section>

      {/* 2. Quick Access / Railway Services */}
      <QuickAccessSection />

      {/* 3. History of Sri Lankan Railways */}
      <ScrollReveal>
        <RailwayHistorySection />
      </ScrollReveal>

      {/* 4. Discover Sri Lanka's Famous Trains */}
      <FamousTrainsSection />

      {/* 5. Explore the Railway Network */}
      <RailwayNetworkSection />

      {/* 6. Plan Your Journey */}
      <PlanJourneySection />

      {/* 7. Live Railway Tracking */}
      <LiveTrackingSection />

      {/* 8. Final Journey Call to Action */}
      <FinalCtaSection />
    </div>
  );
};

export default HomePage;

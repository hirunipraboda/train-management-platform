import React, { useMemo } from 'react';
import { Train, ArrowRight } from 'lucide-react';

/**
 * Popular Railway Routes built dynamically from actual MongoDB Fare records (GET /api/fares).
 */
const PopularFareRoutes = ({ fares = [], loading = false, onSelectRoute }) => {
  const routes = useMemo(() => {
    const map = new Map();

    fares.forEach((f) => {
      const originName = f.originStation?.name;
      const destName = f.destinationStation?.name;
      if (!originName || !destName || f.passengerType !== 'ADULT') return;

      const key = `${originName}::${destName}`;
      if (!map.has(key)) {
        map.set(key, {
          key,
          origin: originName,
          originCode: f.originStation?.code || '',
          destination: destName,
          destinationCode: f.destinationStation?.code || '',
          classes: {},
        });
      }
      const entry = map.get(key);
      entry.classes[f.trainClass] = f.amount;
    });

    return Array.from(map.values()).slice(0, 6);
  }, [fares]);

  if (loading) {
    return (
      <section className="space-y-4">
        <div className="h-6 w-48 bg-slate-200 rounded animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-2xl border border-slate-200 p-5 h-36 animate-pulse" />
          ))}
        </div>
      </section>
    );
  }

  if (routes.length === 0) {
    return null;
  }

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-xl font-extrabold text-[#101D2B] tracking-tight">
          Popular Railway Routes
        </h2>
        <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
          Quickly explore fares for commonly travelled routes.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {routes.map((route) => {
          const classEntries = ['FIRST', 'SECOND', 'THIRD']
            .filter((cls) => route.classes[cls] !== undefined)
            .map((cls) => ({
              cls,
              label: cls === 'FIRST' ? '1st' : cls === 'SECOND' ? '2nd' : '3rd',
              amount: route.classes[cls],
            }));

          return (
            <div
              key={route.key}
              className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm hover:border-slate-300 hover:shadow-md transition-all flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-xl bg-[#F5F7FA] border border-slate-200 text-[#101D2B] flex items-center justify-center shrink-0">
                    <Train className="w-4 h-4 text-[#059669]" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-sm font-extrabold text-[#101D2B] flex-wrap">
                      <span>{route.origin}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                      <span>{route.destination}</span>
                    </div>
                    {(route.originCode || route.destinationCode) && (
                      <span className="font-mono text-[11px] text-[#64748B]">
                        {route.originCode} → {route.destinationCode}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Class quick-select pills backed by actual DB Fare amounts */}
              <div className="flex flex-wrap items-center gap-2">
                {classEntries.map((c) => (
                  <button
                    key={c.cls}
                    type="button"
                    onClick={() => onSelectRoute(route.origin, route.destination, c.cls)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#F5F7FA] hover:bg-blue-50 border border-slate-200 hover:border-[#2563EB]/40 text-xs transition-colors"
                  >
                    <span className="font-semibold text-[#64748B]">{c.label}: </span>
                    <span className="font-bold text-[#101D2B] tabular-nums">
                      LKR {Number(c.amount).toLocaleString()}
                    </span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() =>
                  onSelectRoute(
                    route.origin,
                    route.destination,
                    classEntries[1]?.cls || classEntries[0]?.cls || 'SECOND'
                  )
                }
                className="w-full h-9 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#F5F7FA] hover:bg-[#101D2B] text-[#101D2B] hover:text-white border border-slate-200 text-xs font-bold transition-colors"
              >
                <span>Select Route</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default PopularFareRoutes;

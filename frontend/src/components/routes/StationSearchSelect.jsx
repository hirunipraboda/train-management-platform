import React, { useState, useRef, useEffect } from 'react';
import { MapPin, ChevronDown, Search, Check } from 'lucide-react';

/**
 * Searchable station dropdown displaying "Station Name (CODE)".
 */
const StationSearchSelect = ({
  id,
  label,
  value,
  onChange,
  stations = [],
  accentColor = 'blue',
  placeholder = 'Search station name or code...',
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  const selectedStation = stations.find(
    (s) => s.name?.toLowerCase() === String(value || '').toLowerCase()
  );

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (open && inputRef.current) {
      inputRef.current.focus();
    }
  }, [open]);

  const filteredStations = stations.filter((s) => {
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return (
      s.name?.toLowerCase().includes(q) ||
      s.code?.toLowerCase().includes(q) ||
      s.city?.toLowerCase().includes(q)
    );
  });

  const iconColorClass =
    accentColor === 'emerald'
      ? 'text-[#059669] bg-emerald-50'
      : 'text-[#2563EB] bg-blue-50';

  const displayLabel = selectedStation
    ? `${selectedStation.name} (${selectedStation.code})`
    : value || 'Select station';

  return (
    <div ref={containerRef} className="relative">
      <label
        htmlFor={id}
        className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5"
      >
        {label}
      </label>

      <button
        id={id}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className={`w-full h-12 px-3 bg-slate-50/80 hover:bg-white border rounded-xl text-left flex items-center justify-between gap-2 transition-all focus:outline-none focus:ring-2 ${
          open
            ? 'bg-white border-[#2563EB] ring-2 ring-[#2563EB]/20'
            : 'border-slate-200 hover:border-slate-300'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${iconColorClass}`}>
            <MapPin className="w-3.5 h-3.5" />
          </span>
          <span className="text-sm font-semibold text-[#101D2B] truncate">
            {displayLabel}
          </span>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180 text-[#2563EB]' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 mt-1.5 bg-white rounded-xl border border-slate-200 shadow-xl z-40 overflow-hidden">
          <div className="p-2 border-b border-slate-100 bg-slate-50/70">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={placeholder}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-[#101D2B] placeholder:text-slate-400 focus:outline-none focus:border-[#2563EB]"
              />
            </div>
          </div>

          <ul className="max-h-56 overflow-y-auto py-1" role="listbox">
            {filteredStations.length === 0 ? (
              <li className="px-3 py-4 text-xs text-slate-500 text-center">
                No stations match "{query}"
              </li>
            ) : (
              filteredStations.map((s) => {
                const isSelected = s.name?.toLowerCase() === String(value || '').toLowerCase();
                return (
                  <li key={s._id}>
                    <button
                      type="button"
                      onClick={() => {
                        onChange(s.name);
                        setOpen(false);
                        setQuery('');
                      }}
                      className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 transition-colors ${
                        isSelected
                          ? 'bg-blue-50/80 text-[#2563EB] font-semibold'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="truncate">
                        {s.name}{' '}
                        <span className="font-mono text-[11px] text-slate-400">({s.code})</span>
                      </span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
};

export default StationSearchSelect;

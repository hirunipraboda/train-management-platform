import React, { useState, useRef, useEffect } from 'react';
import { Train, ChevronDown, Search, Check } from 'lucide-react';

/**
 * Searchable train selector displaying Train Name, #Number, and Service Type.
 */
const TrainSearchSelect = ({ trains = [], selectedTrainId, onSelect, loading = false }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  const selectedTrain = trains.find((t) => t._id === selectedTrainId);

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

  const filteredTrains = trains.filter((t) => {
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return (
      t.trainName?.toLowerCase().includes(q) ||
      String(t.trainNumber || '').toLowerCase().includes(q) ||
      t.trainType?.toLowerCase().includes(q)
    );
  });

  const formatType = (type) => (type === 'Normal' ? 'Slow' : type || 'Service');

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        disabled={loading || trains.length === 0}
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className={`w-full px-3.5 py-3 bg-slate-50/80 hover:bg-white border rounded-xl text-left flex items-center justify-between gap-3 transition-all focus:outline-none focus:ring-2 ${
          open
            ? 'bg-white border-[#2563EB] ring-2 ring-[#2563EB]/20'
            : 'border-slate-200 hover:border-slate-300'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-9 h-9 rounded-xl bg-[#101D2B] text-white flex items-center justify-center shrink-0">
            <Train className="w-4 h-4 text-emerald-400" />
          </span>
          {selectedTrain ? (
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-bold text-[#101D2B] truncate">
                  {selectedTrain.trainName}
                </span>
                <span className="font-mono text-[11px] font-semibold text-slate-600 bg-slate-200/70 px-1.5 py-0.5 rounded">
                  #{selectedTrain.trainNumber}
                </span>
                {selectedTrain.trainType && (
                  <span className="text-[11px] font-semibold text-[#059669] bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded-full">
                    {formatType(selectedTrain.trainType)}
                  </span>
                )}
              </div>
            </div>
          ) : (
            <span className="text-sm font-medium text-slate-500">
              {loading ? 'Loading trains...' : 'Select a train to review'}
            </span>
          )}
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
                placeholder="Search by train name, number, or type..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-[#101D2B] placeholder:text-slate-400 focus:outline-none focus:border-[#2563EB]"
              />
            </div>
          </div>

          <ul className="max-h-60 overflow-y-auto py-1" role="listbox">
            {filteredTrains.length === 0 ? (
              <li className="px-3 py-4 text-xs text-slate-500 text-center">
                No trains match "{query}"
              </li>
            ) : (
              filteredTrains.map((t) => {
                const isSelected = t._id === selectedTrainId;
                return (
                  <li key={t._id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelect(t._id);
                        setOpen(false);
                        setQuery('');
                      }}
                      className={`w-full px-3.5 py-2.5 text-left text-xs flex items-center justify-between gap-2 transition-colors ${
                        isSelected
                          ? 'bg-blue-50/80 text-[#2563EB] font-semibold'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Train className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate font-semibold text-[#101D2B]">{t.trainName}</span>
                        <span className="font-mono text-[11px] text-slate-500">#{t.trainNumber}</span>
                        {t.trainType && (
                          <span className="text-[10px] font-medium text-[#059669] bg-emerald-50 px-1.5 py-0.5 rounded">
                            {formatType(t.trainType)}
                          </span>
                        )}
                      </div>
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

export default TrainSearchSelect;

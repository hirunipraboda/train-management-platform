import React from 'react';

const JourneySkeletonCard = () => (
  <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm animate-pulse space-y-5">
    <div className="flex items-center justify-between border-b border-slate-100 pb-4">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-slate-200" />
        <div className="space-y-2">
          <div className="h-4 w-40 bg-slate-200 rounded" />
          <div className="h-3 w-24 bg-slate-100 rounded" />
        </div>
      </div>
      <div className="h-6 w-24 bg-slate-200 rounded-full" />
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center py-2">
      <div className="space-y-2">
        <div className="h-3 w-20 bg-slate-100 rounded" />
        <div className="h-7 w-24 bg-slate-200 rounded" />
        <div className="h-3 w-32 bg-slate-100 rounded" />
      </div>
      <div className="flex flex-col items-center space-y-2">
        <div className="h-6 w-28 bg-slate-100 rounded-full" />
        <div className="h-1 w-full bg-slate-200 rounded" />
        <div className="h-3 w-24 bg-slate-100 rounded" />
      </div>
      <div className="space-y-2 md:text-right">
        <div className="h-3 w-20 bg-slate-100 rounded md:ml-auto" />
        <div className="h-7 w-24 bg-slate-200 rounded md:ml-auto" />
        <div className="h-3 w-32 bg-slate-100 rounded md:ml-auto" />
      </div>
    </div>

    <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
      <div className="h-4 w-36 bg-slate-100 rounded" />
      <div className="flex gap-2">
        <div className="h-9 w-28 bg-slate-200 rounded-xl" />
        <div className="h-9 w-28 bg-slate-200 rounded-xl" />
      </div>
    </div>
  </div>
);

export default JourneySkeletonCard;

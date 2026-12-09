import React from 'react';
import { CheckCircle2, Clock, XCircle, AlertCircle } from 'lucide-react';

const BookingStatusBadge = ({ status, size = 'sm' }) => {
  const configs = {
    CONFIRMED: {
      label: 'Confirmed',
      bg: 'bg-emerald-50 text-[#059669] border-emerald-200',
      icon: CheckCircle2,
    },
    PENDING_PAYMENT: {
      label: 'Pending Payment',
      bg: 'bg-amber-50 text-amber-800 border-amber-200',
      icon: Clock,
    },
    CANCELLED: {
      label: 'Cancelled',
      bg: 'bg-red-50 text-red-700 border-red-200',
      icon: XCircle,
    },
    EXPIRED: {
      label: 'Expired',
      bg: 'bg-slate-100 text-slate-600 border-slate-200',
      icon: AlertCircle,
    },
  };

  const conf = configs[status] || configs.PENDING_PAYMENT;
  const Icon = conf.icon;
  const sizeClasses = size === 'lg' ? 'px-3 py-1 text-xs sm:text-sm' : 'px-2.5 py-0.5 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-bold rounded-full border whitespace-nowrap ${conf.bg} ${sizeClasses}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{conf.label}</span>
    </span>
  );
};

export default BookingStatusBadge;

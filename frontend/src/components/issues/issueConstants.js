import {
  Clock,
  Users,
  Sparkles,
  ShieldAlert,
  Wrench,
  UserRound,
  MoreHorizontal,
  SearchCheck,
  Loader2,
  CheckCircle2,
} from 'lucide-react';

export const ISSUE_CATEGORIES = [
  {
    id: 'TRAIN_DELAY',
    label: 'Train Delay',
    desc: 'Late departures, unscheduled stops, or arrival delays.',
    icon: Clock,
  },
  {
    id: 'OVERCROWDING',
    label: 'Overcrowding',
    desc: 'Excessive crowding in coaches or insufficient seating.',
    icon: Users,
  },
  {
    id: 'CLEANLINESS',
    label: 'Cleanliness',
    desc: 'Unclean carriages, restrooms, or station platforms.',
    icon: Sparkles,
  },
  {
    id: 'UNSAFE_CONDITION',
    label: 'Unsafe Condition',
    desc: 'Safety hazards, door faults, or track concerns.',
    icon: ShieldAlert,
  },
  {
    id: 'BROKEN_FACILITY',
    label: 'Broken Facility',
    desc: 'Faulty fans, lighting, seats, or station equipment.',
    icon: Wrench,
  },
  {
    id: 'STAFF_SERVICE',
    label: 'Staff Service',
    desc: 'Ticketing, conductor, or station staff assistance issues.',
    icon: UserRound,
  },
  {
    id: 'OTHER',
    label: 'Other',
    desc: 'Any other railway service issue or inquiry.',
    icon: MoreHorizontal,
  },
];

export const SEVERITY_OPTIONS = [
  {
    id: 'LOW',
    label: 'Low',
    desc: 'Minor inconvenience.',
    badgeClass: 'bg-emerald-50 text-[#059669] border-emerald-200',
    activeCardClass: 'border-[#059669] bg-emerald-50/60 ring-2 ring-[#059669]/20',
    dotClass: 'bg-[#059669]',
  },
  {
    id: 'MEDIUM',
    label: 'Medium',
    desc: 'Noticeable service disruption.',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    activeCardClass: 'border-amber-500 bg-amber-50/60 ring-2 ring-amber-500/20',
    dotClass: 'bg-amber-500',
  },
  {
    id: 'HIGH',
    label: 'High',
    desc: 'Serious issue requiring attention.',
    badgeClass: 'bg-red-50 text-red-700 border-red-200',
    activeCardClass: 'border-red-500 bg-red-50/60 ring-2 ring-red-500/20',
    dotClass: 'bg-red-500',
  },
];

export const STATUS_META = {
  UNDER_REVIEW: {
    label: 'Under Review',
    badgeClass: 'bg-blue-50 text-[#2563EB] border-blue-200',
    icon: SearchCheck,
  },
  IN_PROGRESS: {
    label: 'In Progress',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: Loader2,
  },
  RESOLVED: {
    label: 'Resolved',
    badgeClass: 'bg-emerald-50 text-[#059669] border-emerald-200',
    icon: CheckCircle2,
  },
};

export const getCategoryMeta = (issueType) =>
  ISSUE_CATEGORIES.find((c) => c.id === issueType) || ISSUE_CATEGORIES[ISSUE_CATEGORIES.length - 1];

export const getSeverityMeta = (severity) =>
  SEVERITY_OPTIONS.find((s) => s.id === severity) || SEVERITY_OPTIONS[1];

export const getStatusMeta = (status) =>
  STATUS_META[status] || STATUS_META.UNDER_REVIEW;

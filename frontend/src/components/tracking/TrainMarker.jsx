import React, { useMemo } from 'react';
import { Marker, Popup } from 'react-leaflet';
import L from 'leaflet';

const getMarkerVisuals = (locationType, freshness) => {
  if (freshness === 'STALE') {
    return {
      bg: '#64748B',
      border: '#475569',
      typeLabel: 'Stale Position',
      badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
    };
  }
  if (locationType === 'GPS') {
    return {
      bg: '#059669',
      border: '#047857',
      typeLabel: 'Verified GPS',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    };
  }
  if (locationType === 'STATION_REPORTED') {
    return {
      bg: '#2563EB',
      border: '#1D4ED8',
      typeLabel: 'Station-Reported',
      badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    };
  }
  return {
    bg: '#D97706',
    border: '#B45309',
    typeLabel: 'Estimated Position',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  };
};

const FRESHNESS_LABELS = {
  FRESH: 'Fresh',
  DELAYED_UPDATE: 'Delayed Update',
  STALE: 'Stale',
  UNAVAILABLE: 'Unavailable',
};

const createTrainIcon = (locationType, freshness, isSelected) => {
  const visuals = getMarkerVisuals(locationType, freshness);
  const size = isSelected ? 40 : 34;

  return L.divIcon({
    className: 'custom-train-marker',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2 - 4],
    html: `
      <div style="position:relative; width:${size}px; height:${size}px; display:flex; align-items:center; justify-content:center; cursor:pointer;">
        <div style="
          position:relative;
          width:${size - 4}px;
          height:${size - 4}px;
          background:${visuals.bg};
          border: 2.5px solid #ffffff;
          border-radius: 50%;
          box-shadow: 0 4px 10px rgba(0,0,0,0.3), 0 0 0 2px ${isSelected ? visuals.border : 'rgba(0,0,0,0.1)'};
          display:flex;
          align-items:center;
          justify-content:center;
        ">
          <svg style="width:${size * 0.5}px; height:${size * 0.5}px; fill:#ffffff;" viewBox="0 0 24 24">
            <path d="M12 2c-4 0-8 .5-8 4v9.5C4 17.43 5.57 19 7.5 19L6 20.5v.5h12v-.5L16.5 19c1.93 0 3.5-1.57 3.5-3.5V6c0-3.5-4-4-8-4zM7.5 17c-.83 0-1.5-.67-1.5-1.5S6.67 14 7.5 14s1.5.67 1.5 1.5S8.33 17 7.5 17zm9 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm1.5-6H6V6h12v5z"/>
          </svg>
        </div>
      </div>
    `,
  });
};

const TrainMarker = ({ train, isSelected, onSelect }) => {
  // Never invent a map position for UNKNOWN or missing coordinates
  if (!train || train.locationType === 'UNKNOWN') return null;
  const lat = train.latitude ?? train.currentLocation?.lat;
  const lng = train.longitude ?? train.currentLocation?.lng;
  if (lat == null || lng == null) return null;

  const position = [lat, lng];
  const visuals = getMarkerVisuals(train.locationType, train.freshness);
  const freshnessLabel = FRESHNESS_LABELS[train.freshness] || 'Unavailable';

  const icon = useMemo(
    () => createTrainIcon(train.locationType, train.freshness, isSelected),
    [train.locationType, train.freshness, isSelected]
  );

  return (
    <Marker
      position={position}
      icon={icon}
      eventHandlers={{
        click: () => onSelect && onSelect(train),
      }}
    >
      <Popup className="custom-popup" closeButton={true}>
        <div className="p-1 min-w-[230px] text-slate-800 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs font-bold text-slate-600">#{train.trainNumber}</span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${visuals.badgeClass}`}>
              {visuals.typeLabel}
            </span>
          </div>

          <div>
            <h4 className="font-bold text-sm text-slate-900 leading-tight">
              {train.trainName || `Train #${train.trainNumber}`}
            </h4>
            {train.routeName && <p className="text-xs text-slate-500">{train.routeName}</p>}
          </div>

          <div className="space-y-1 bg-slate-50 rounded-lg p-2 text-[11px] border border-slate-200/70">
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Status:</span>
              <strong className="text-slate-900">
                {train.operationalStatus || 'UNKNOWN'}
                {train.delayMinutes > 0 ? ` (+${train.delayMinutes}m)` : ''}
              </strong>
            </div>
            {train.currentStation && (
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Last Known Station:</span>
                <strong className="text-slate-900">{train.currentStation}</strong>
              </div>
            )}
            {train.nextStation && (
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Next Station:</span>
                <strong className="text-slate-900">{train.nextStation}</strong>
              </div>
            )}
            {train.locationType === 'GPS' && (
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">GPS Coordinates:</span>
                <span className="font-mono text-slate-800">
                  {lat.toFixed(4)}, {lng.toFixed(4)}
                </span>
              </div>
            )}
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Source:</span>
              <span className="text-slate-700 truncate max-w-[130px]">{train.locationSource || 'Unknown'}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Freshness:</span>
              <strong className="text-slate-900">{freshnessLabel}</strong>
            </div>
            {train.sourceTimestamp && (
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Updated:</span>
                <span className="text-slate-700">
                  {new Date(train.sourceTimestamp).toLocaleTimeString()}
                </span>
              </div>
            )}
          </div>
        </div>
      </Popup>
    </Marker>
  );
};

export default TrainMarker;

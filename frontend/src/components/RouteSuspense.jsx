import React from 'react';
import { AlertTriangle, RefreshCw, MapPin } from 'lucide-react';

export const PageLoader = ({ label = 'Loading TrainTrack...' }) => (
  <div
    role="status"
    aria-live="polite"
    className="min-h-[60vh] w-full flex flex-col items-center justify-center gap-3 px-4 py-16 bg-[#F5F7FA]"
  >
    <div className="w-9 h-9 rounded-full border-[3px] border-slate-200 border-t-[#059669] animate-spin" />
    <p className="text-xs font-semibold text-slate-500 tracking-wide">{label}</p>
  </div>
);

export const MapLoader = ({ height = '460px', dark = false }) => (
  <div
    role="status"
    aria-live="polite"
    style={{ height }}
    className={`w-full rounded-2xl border flex flex-col items-center justify-center gap-2.5 animate-pulse ${
      dark
        ? 'bg-[#102438] border-white/10 text-slate-300'
        : 'bg-slate-100 border-slate-200 text-slate-500'
    }`}
  >
    <MapPin className="w-6 h-6 text-[#059669]" />
    <span className="text-xs font-semibold">Loading Sri Lanka Railway Network Map...</span>
  </div>
);

export class RouteErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  handleReload = () => {
    this.setState({ hasError: false });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[60vh] w-full flex items-center justify-center px-4 py-16 bg-[#F5F7FA]">
          <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-6 text-center space-y-4">
            <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-bold text-[#101D2B]">Unable to load page</h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                A network interruption or updated application bundle prevented this view from loading.
              </p>
            </div>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reload Page</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export class MapErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  handleRetry = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      const { height = '460px', dark = false } = this.props;
      return (
        <div
          style={{ height }}
          className={`w-full rounded-2xl border flex flex-col items-center justify-center gap-3 px-6 text-center ${
            dark
              ? 'bg-[#102438] border-white/10 text-slate-200'
              : 'bg-white border-slate-200 text-slate-700'
          }`}
        >
          <AlertTriangle className="w-6 h-6 text-amber-500" />
          <div className="space-y-1 max-w-sm">
            <p className="text-sm font-bold">Railway map could not be loaded</p>
            <p className={`text-xs ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
              Please check your connection and try reloading the interactive map.
            </p>
          </div>
          <button
            type="button"
            onClick={this.handleRetry}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry Map</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

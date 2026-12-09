import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { bookingService } from '../services/bookingService';
import { paymentService } from '../services/paymentService';
import PaymentSummary from '../components/payment/PaymentSummary';
import PaymentForm from '../components/payment/PaymentForm';
import { ShieldCheck, ArrowLeft, Lock, AlertCircle, Info, ShieldAlert } from 'lucide-react';

const PaymentPage = () => {
  const { bookingId } = useParams();
  const navigate = useNavigate();

  const [booking, setBooking] = useState(null);
  const [paymentConfig, setPaymentConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [errorNotice, setErrorNotice] = useState('');

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setErrorNotice('');
      try {
        const [data, cfg] = await Promise.all([
          bookingService.getBooking(bookingId),
          paymentService.getPaymentConfig().catch(() => ({
            mode: 'production',
            demoEnabled: false,
            gatewayConfigured: false,
            notice: 'Unable to verify payment gateway status.',
          })),
        ]);

        setPaymentConfig(cfg);

        if (!data) {
          setErrorNotice('Booking not found.');
          return;
        }

        // If already paid, jump straight to success confirmation
        if (data.bookingStatus === 'CONFIRMED' && data.paymentStatus === 'PAID') {
          navigate(`/payment/success/${data._id}`, { replace: true });
          return;
        }

        setBooking(data);
      } catch (err) {
        console.error('Failed to load booking for payment', err);
        setErrorNotice(err.message || 'Could not load booking details.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [bookingId, navigate]);

  const handlePaymentSubmit = async ({ cardholderName, demoCardNumber }) => {
    setProcessing(true);
    setErrorNotice('');

    try {
      await paymentService.createPayment({
        bookingId: booking._id,
        cardholderName,
        demoCardNumber,
      });

      navigate(`/payment/success/${booking._id}`);
    } catch (err) {
      console.error('Payment failure encountered', err);
      if (err.status === 503 || err.status === 400) {
        setErrorNotice(err.message || 'Payment processing is currently unavailable.');
        return;
      }
      navigate(
        `/payment/failed/${booking._id}?reason=${encodeURIComponent(
          err.message || 'Transaction Declined'
        )}`
      );
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-4 border-[#0B1A2C] border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs font-semibold text-gray-500">Checking Payment Channel...</p>
        </div>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="max-w-xl mx-auto py-16 px-4 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-gray-900">Booking Not Found</h2>
        <p className="text-xs text-gray-500">
          {errorNotice || 'The requested booking could not be located in the database.'}
        </p>
        <Link
          to="/routes"
          className="inline-block bg-[#0B1A2C] text-white text-xs font-bold px-4 py-2 rounded-lg"
        >
          Return to Schedules
        </Link>
      </div>
    );
  }

  const isDemo = paymentConfig?.mode === 'demo' && paymentConfig?.demoEnabled;
  const isProductionUnavailable = !isDemo && !paymentConfig?.gatewayConfigured;

  return (
    <div className="bg-[#F8FAFC] py-8 min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <Link
            to={`/booking/${booking.schedule?._id || ''}`}
            className="hover:text-black flex items-center gap-1"
          >
            <ArrowLeft className="w-3 h-3" />
            <span>Back to Journey Selection</span>
          </Link>
          <span>/</span>
          <span className="font-bold text-gray-800">Payment</span>
        </div>

        {/* Mode Notice Banner */}
        {isDemo && (
          <div
            role="status"
            className="rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 flex items-start gap-3 text-amber-950 shadow-xs"
          >
            <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm">
              <p className="font-bold">
                Demo Payment – No Real Money Will Be Charged
              </p>
              <p className="text-amber-800 mt-0.5 text-xs">
                This is a simulated transaction for demonstration and academic evaluation. Do not enter real debit or credit card details. Tickets and transaction references issued in this mode are clearly labeled as simulated demonstration records.
              </p>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-[#0B1A2C] text-white flex items-center justify-center font-bold">
              <Lock className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-black text-gray-900">Payment Portal</h1>
                {isDemo ? (
                  <span className="text-xs bg-amber-50 text-amber-800 font-semibold px-2.5 py-0.5 rounded-full border border-amber-200">
                    Demo Payment Mode
                  </span>
                ) : (
                  <span className="text-xs bg-slate-100 text-slate-700 font-semibold px-2.5 py-0.5 rounded-full border border-slate-200">
                    Production Payment Mode
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Booking reference:{' '}
                <strong className="font-mono text-gray-800">{booking.bookingReference}</strong>
              </p>
            </div>
          </div>
        </div>

        {/* 2-Column Checkout Layout */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
          {/* Payment Area (Left 2 cols) */}
          <div className="md:col-span-2 space-y-4">
            {isProductionUnavailable ? (
              <div className="bg-white rounded-2xl border border-red-200 p-6 sm:p-8 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                  <span className="w-11 h-11 rounded-xl bg-red-50 text-red-600 border border-red-200 flex items-center justify-center shrink-0">
                    <ShieldAlert className="w-6 h-6" />
                  </span>
                  <div>
                    <h2 className="text-lg font-bold text-[#101D2B]">
                      Online Payment Gateway Unavailable
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                      {paymentConfig?.notice ||
                        'Online payment processing is currently unavailable in production mode because no verified payment gateway is configured. Simulated card payments are disabled.'}
                    </p>
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                  Your reservation (<strong className="font-mono">{booking.bookingReference}</strong>) remains in{' '}
                  <strong>PENDING_PAYMENT</strong> status until verified payment is completed.
                </div>
                <div className="flex flex-wrap gap-3 pt-1">
                  <Link
                    to="/my-bookings"
                    className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-[#101D2B] hover:bg-slate-800 text-white text-xs font-bold transition-colors"
                  >
                    View My Bookings
                  </Link>
                  <Link
                    to="/routes"
                    className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
                  >
                    Back to Routes
                  </Link>
                </div>
              </div>
            ) : (
              <PaymentForm
                totalAmount={booking.totalAmount}
                onSubmit={handlePaymentSubmit}
                loading={processing}
                error={errorNotice}
              />
            )}
          </div>

          {/* Booking Summary Sidebar (Right 1 col) */}
          <div className="space-y-4">
            <PaymentSummary booking={booking} />

            <div className="bg-white rounded-xl border border-gray-200 p-4 text-xs text-gray-500 space-y-2">
              <div className="flex items-center gap-1.5 font-bold text-gray-800">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>{isDemo ? 'Demonstration Mode Notice' : 'Verified Payment Security'}</span>
              </div>
              <p className="leading-relaxed text-[11px]">
                {isDemo
                  ? 'Simulated payments are used strictly for demonstration. No real money is transferred, and issued tickets are marked as demo records.'
                  : 'Production payments require server-side verification from a configured payment gateway before tickets are issued.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentPage;

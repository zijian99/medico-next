import { useState, type FormEvent } from 'react';
import { Link, Route, Routes, useNavigate } from 'react-router-dom';
import { CheckCircle2, CreditCard, QrCode } from 'lucide-react';

function PaymentMethodSelect() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Consultation Checkout</h1>
        <p className="mt-1 text-sm text-slate-600">
          Demo checkout flow (no real payment is processed). Total consultation fee: SGD 25.00.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          to="/payment/card"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-colors hover:border-teal-400"
        >
          <CreditCard className="h-8 w-8 text-teal-600" />
          <h2 className="mt-4 text-base font-semibold text-slate-900">
            Credit / Debit Card
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Simulated card payment confirmation.
          </p>
        </Link>

        <Link
          to="/payment/qr"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-colors hover:border-teal-400"
        >
          <QrCode className="h-8 w-8 text-teal-600" />
          <h2 className="mt-4 text-base font-semibold text-slate-900">
            PayNow / QR Code
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Simulated Singapore QR payment confirmation.
          </p>
        </Link>
      </div>
    </div>
  );
}

function CardDemoCheckout() {
  const navigate = useNavigate();
  const [cardholder, setCardholder] = useState('');
  const [last4, setLast4] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    navigate('/payment/complete');
  };

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <h1 className="text-xl font-bold text-slate-900">Demo Card Checkout</h1>
      <p className="mt-1 text-xs text-amber-700">
        Demo mode only — do not enter real payment card numbers.
      </p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label htmlFor="card-name" className="block text-sm font-medium text-slate-700">
            Cardholder Name
          </label>
          <input
            id="card-name"
            type="text"
            autoComplete="off"
            required
            value={cardholder}
            onChange={(e) => setCardholder(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="card-last4" className="block text-sm font-medium text-slate-700">
            Test Reference (4 digits)
          </label>
          <input
            id="card-last4"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            maxLength={4}
            required
            value={last4}
            onChange={(e) => setLast4(e.target.value.replace(/\D/g, ''))}
            placeholder="4242"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="w-full rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
        >
          Confirm Demo Payment (SGD 25.00)
        </button>
      </form>
    </div>
  );
}

function QrDemoCheckout() {
  const navigate = useNavigate();

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
      <h1 className="text-xl font-bold text-slate-900">PayNow QR (Demo)</h1>
      <p className="mt-1 text-sm text-slate-600">Total: SGD 25.00</p>
      <div className="mx-auto my-6 flex h-44 w-44 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-slate-400">
        <QrCode className="h-24 w-24" />
      </div>
      <button
        type="button"
        onClick={() => navigate('/payment/complete')}
        className="w-full rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
      >
        Mark Demo Payment Complete
      </button>
    </div>
  );
}

function PaymentComplete() {
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
      <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
      <h1 className="mt-4 text-xl font-bold text-slate-900">
        Thank you for using MediCo
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        Your consultation session has been completed.
      </p>
      <div className="mt-6 flex flex-col gap-2.5">
        <Link
          to="/dashboard"
          className="rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
        >
          Return to Dashboard
        </Link>
        <Link
          to="/find-gp"
          className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Find Nearby GP
        </Link>
      </div>
    </div>
  );
}

export function PaymentPage() {
  return (
    <Routes>
      <Route index element={<PaymentMethodSelect />} />
      <Route path="card" element={<CardDemoCheckout />} />
      <Route path="qr" element={<QrDemoCheckout />} />
      <Route path="complete" element={<PaymentComplete />} />
    </Routes>
  );
}

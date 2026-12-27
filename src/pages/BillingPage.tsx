import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Printer,
  QrCode,
  Truck,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { dataProvider } from '@/services/dataProvider';
import type { Consultation, FulfillmentMethod } from '@/types/models';

export function BillingPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();

  const [consultation, setConsultation] = useState<Consultation | null>(null);
  const [loading, setLoading] = useState(true);

  const [fulfillment, setFulfillment] = useState<FulfillmentMethod>('delivery');
  const [deliveryAddress, setDeliveryAddress] = useState(
    user?.postalCode ? `Singapore ${user.postalCode}` : ''
  );
  const [paymentMethod, setPaymentMethod] = useState<'paynow_demo' | 'card_demo'>('paynow_demo');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    dataProvider
      .getConsultation(id)
      .then((item) => {
        setConsultation(item);
        if (item && (!item.prescriptions || item.prescriptions.length === 0)) {
          setFulfillment('none');
        }
      })
      .catch((err) => console.error('Failed to load invoice:', err))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-teal-600" />
      </div>
    );
  }

  if (!consultation || !consultation.invoice) {
    return (
      <div className="card-surface mx-auto max-w-lg p-8 text-center text-sm text-slate-600">
        No invoice is attached to this consultation yet.
      </div>
    );
  }

  const invoice = consultation.invoice;
  const hasMeds = (consultation.prescriptions?.length ?? 0) > 0;
  const liveDeliveryFee =
    invoice.status === 'paid'
      ? invoice.deliveryFee
      : hasMeds && fulfillment === 'delivery'
        ? 8
        : 0;
  const liveTotal =
    invoice.status === 'paid'
      ? invoice.totalAmount
      : invoice.consultationFee + invoice.medicationFee + liveDeliveryFee;

  const handlePay = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (hasMeds && fulfillment === 'delivery' && !deliveryAddress.trim()) {
      toast('Please enter a Singapore delivery address.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const updated = await dataProvider.payInvoice(consultation.id, {
        fulfillmentMethod: hasMeds ? fulfillment : 'none',
        deliveryAddress: fulfillment === 'delivery' ? deliveryAddress : undefined,
        paymentMethod,
      });
      setConsultation(updated);
      toast('Demo payment confirmed! Itemized receipt generated.', 'success');
    } catch {
      toast('Payment could not be completed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="no-print flex items-center justify-between">
        <Link
          to="/records"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-teal-700"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Health Records</span>
        </Link>

        {invoice.status === 'paid' && (
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
          >
            <Printer className="h-4 w-4" />
            <span>Print Receipt</span>
          </button>
        )}
      </div>

      <article className="print-sheet card-surface p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-semibold ${
                invoice.status === 'paid'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {invoice.status === 'paid' ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  PAID OFFICIAL RECEIPT
                </>
              ) : (
                'PAYMENT DUE'
              )}
            </span>
            <h1 className="mt-2 text-2xl font-bold text-slate-900">
              Invoice {invoice.invoiceNumber}
            </h1>
            <p className="text-xs text-slate-500">
              Patient: {consultation.patientName} · Physician: {consultation.doctorName}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-500">Total Amount</p>
            <p className="text-2xl font-bold text-slate-900">SGD {liveTotal.toFixed(2)}</p>
          </div>
        </div>

        <div className="mt-5 space-y-2.5 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-600">
              Teleconsultation Fee ({consultation.doctorName})
            </span>
            <span className="font-semibold text-slate-900">
              SGD {invoice.consultationFee.toFixed(2)}
            </span>
          </div>

          {consultation.prescriptions?.map((rx) => (
            <div key={rx.id} className="flex justify-between">
              <span className="text-slate-600">
                Rx: {rx.name} ({rx.duration})
              </span>
              <span className="font-semibold text-slate-900">SGD {rx.price.toFixed(2)}</span>
            </div>
          ))}

          {hasMeds && (
            <div className="flex justify-between">
              <span className="text-slate-600">
                Medication Fulfillment (
                {(invoice.status === 'paid' ? invoice.fulfillmentMethod : fulfillment) === 'delivery'
                  ? 'Same-day Courier Delivery'
                  : 'Partner Clinic Self-Pickup'}
                )
              </span>
              <span className="font-semibold text-slate-900">
                SGD {liveDeliveryFee.toFixed(2)}
              </span>
            </div>
          )}

          <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-bold text-slate-900">
            <span>Total</span>
            <span>SGD {liveTotal.toFixed(2)}</span>
          </div>
        </div>

        {invoice.status === 'paid' ? (
          <div className="mt-6 rounded-xl bg-emerald-50/70 p-4 text-xs text-emerald-900">
            <p>
              <strong>Paid via:</strong>{' '}
              {invoice.paymentMethod === 'paynow_demo'
                ? 'PayNow QR (Demo Gateway)'
                : 'Credit/Debit Card (Demo Gateway)'}
            </p>
            {invoice.paidAt && (
              <p className="mt-1">
                <strong>Paid at:</strong> {new Date(invoice.paidAt).toLocaleString()}
              </p>
            )}
            {invoice.deliveryAddress && (
              <p className="mt-1">
                <strong>Delivery Address:</strong> {invoice.deliveryAddress}
              </p>
            )}
          </div>
        ) : (
          <form onSubmit={handlePay} className="no-print mt-6 space-y-5 border-t border-slate-200 pt-6">
            {hasMeds && (
              <div className="space-y-3">
                <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Truck className="h-4 w-4 text-teal-600" />
                  <span>Medication Fulfillment</span>
                </h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setFulfillment('delivery')}
                    className={`rounded-xl border p-3.5 text-left text-xs ${
                      fulfillment === 'delivery'
                        ? 'border-teal-600 bg-teal-50 text-teal-950'
                        : 'border-slate-200 text-slate-700'
                    }`}
                  >
                    <p className="font-bold">Same-Day Doorstep Delivery</p>
                    <p className="mt-1 text-slate-600">3–4 hours islandwide · +SGD 8.00</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFulfillment('clinic_pickup')}
                    className={`rounded-xl border p-3.5 text-left text-xs ${
                      fulfillment === 'clinic_pickup'
                        ? 'border-teal-600 bg-teal-50 text-teal-950'
                        : 'border-slate-200 text-slate-700'
                    }`}
                  >
                    <p className="font-bold">Partner Clinic Self-Pickup</p>
                    <p className="mt-1 text-slate-600">Collect at nearest partner clinic · Free</p>
                  </button>
                </div>

                {fulfillment === 'delivery' && (
                  <input
                    type="text"
                    required
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Block, Street, Unit Number, Singapore Postal Code"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
                  />
                )}
              </div>
            )}

            <div className="space-y-3">
              <h2 className="text-sm font-bold text-slate-900">
                Payment Method (Demo Gateway — No Real Charge)
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('paynow_demo')}
                  className={`flex items-center gap-3 rounded-xl border p-3.5 text-left text-xs font-semibold ${
                    paymentMethod === 'paynow_demo'
                      ? 'border-teal-600 bg-teal-50 text-teal-950'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  <QrCode className="h-5 w-5 text-teal-700" />
                  <span>PayNow QR (Demo)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('card_demo')}
                  className={`flex items-center gap-3 rounded-xl border p-3.5 text-left text-xs font-semibold ${
                    paymentMethod === 'card_demo'
                      ? 'border-teal-600 bg-teal-50 text-teal-950'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  <CreditCard className="h-5 w-5 text-teal-700" />
                  <span>Credit / Debit Card (Demo)</span>
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white shadow-xs hover:bg-teal-700 disabled:opacity-50"
            >
              {submitting
                ? 'Processing Demo Payment...'
                : `Confirm Demo Payment · SGD ${liveTotal.toFixed(2)}`}
            </button>
          </form>
        )}
      </article>
    </div>
  );
}

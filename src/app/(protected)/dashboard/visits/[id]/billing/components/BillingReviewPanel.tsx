'use client';

import {
  AlertTriangle,
  CheckCircle2,
  RotateCw,
  ShieldCheck,
} from 'lucide-react';

export interface BillingReviewFinding {
  id: string;
  code: string;
  severity: 'INFO' | 'REVIEW';
  title: string;
  description: string;
  chargeIds: string[];
  difference: number | null;
  currency: string | null;
}

export interface VisitBillingReview {
  generatedAt: string;
  reviewedChargeCount: number;
  unverifiedCatalogPriceCount: number;
  findings: BillingReviewFinding[];
}

function formatCurrency(amount: number, currency: string) {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export default function BillingReviewPanel({
  review,
  loading,
  error,
  onRefresh,
}: {
  review: VisitBillingReview | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
}) {
  return (
    <section
      aria-labelledby="billing-review-heading"
      className="mt-5 rounded-2xl border !border-slate-200 !bg-white p-4 sm:p-5"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl !bg-blue-50 !text-blue-700">
          <ShieldCheck size={18} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="billing-review-heading"
              className="text-sm font-bold !text-slate-900"
            >
              Billing review checks
            </h2>
            <span className="rounded-full !bg-slate-100 px-2 py-0.5 text-[10px] font-semibold !text-slate-600">
              Rule-based | advisory only
            </span>
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="ml-auto inline-flex min-h-8 items-center gap-1.5 rounded-lg border !border-slate-200 !bg-white px-2.5 text-[11px] font-semibold !text-slate-600 transition hover:!bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RotateCw size={13} className={loading ? 'animate-spin' : ''} />
              Run again
            </button>
          </div>
          <p className="mt-1 text-xs leading-relaxed !text-slate-500">
            Checks arithmetic, invoice line totals, repeated catalogue items,
            and recorded catalogue-price variances. It does not change billing
            records.
          </p>
        </div>
      </div>

      {loading && (
        <p className="mt-4 text-xs !text-slate-500" role="status">
          Running billing checks...
        </p>
      )}

      {!loading && error && (
        <div
          className="mt-4 flex items-start gap-2 rounded-xl border !border-red-200 !bg-red-50 px-3 py-2.5 text-xs !text-red-700"
          role="alert"
        >
          <AlertTriangle size={15} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!loading && !error && review && (
        <>
          {review.findings.length === 0 ? (
            <div className="mt-4 flex items-center gap-2 rounded-xl !bg-emerald-50 px-3 py-2.5 text-xs font-medium !text-emerald-800">
              <CheckCircle2 size={15} className="shrink-0" />
              No review findings from the available checks.
            </div>
          ) : (
            <ul className="mt-4 space-y-2">
              {review.findings.map((finding) => (
                <li
                  key={finding.id}
                  className="rounded-xl border !border-amber-200 !bg-amber-50/70 px-3 py-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold !text-amber-950">
                      {finding.title}
                    </p>
                    {finding.difference !== null && (
                      <span className="text-xs font-semibold !text-amber-900">
                        Variance:{' '}
                        {formatCurrency(
                          finding.difference,
                          finding.currency ?? 'NGN'
                        )}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed !text-amber-900">
                    {finding.description}
                  </p>
                  <p className="mt-1 text-[10px] font-medium !text-amber-700">
                    Review suggestion only | Finding {finding.code}
                  </p>
                </li>
              ))}
            </ul>
          )}

          {review.unverifiedCatalogPriceCount > 0 && (
            <p className="mt-3 flex items-start gap-2 rounded-xl !bg-slate-50 px-3 py-2.5 text-xs !text-slate-600">
              <AlertTriangle size={14} className="mt-0.5 shrink-0 !text-slate-500" />
              {review.unverifiedCatalogPriceCount} catalogue-linked charge
              {review.unverifiedCatalogPriceCount === 1 ? '' : 's'} lack a
              creation-time price snapshot. Historical prices are not compared
              with today&apos;s catalogue.
            </p>
          )}

          <p className="mt-3 text-[10px] !text-slate-400">
            Checked {review.reviewedChargeCount} active charge
            {review.reviewedChargeCount === 1 ? '' : 's'} at{' '}
            {new Date(review.generatedAt).toLocaleString()}
          </p>
        </>
      )}
    </section>
  );
}

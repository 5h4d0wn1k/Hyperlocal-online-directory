import React, { useEffect, useMemo, useState } from 'react';
import { Calculator, Calendar, X } from 'lucide-react';
import type { PropertyListing } from '../types/directory';
import { calculateHomeLoanEmi, parsePriceLabelToInr } from '../utils/marketplace';
import { formatInr } from '../utils/billing';

interface HomeLoanEmiModalProps {
  property: PropertyListing | null;
  onClose: () => void;
  onBookVisit?: (property: PropertyListing) => void;
}

export function HomeLoanEmiModal({
  property,
  onClose,
  onBookVisit,
}: HomeLoanEmiModalProps) {
  const initialPrice = property ? parsePriceLabelToInr(property.priceLabel) : 7500000;
  const [priceInr, setPriceInr] = useState(initialPrice);
  const [downPaymentPercent, setDownPaymentPercent] = useState(20);
  const [interestRate, setInterestRate] = useState(8.5);
  const [tenureYears, setTenureYears] = useState(20);

  useEffect(() => {
    if (property) {
      setPriceInr(Math.max(500000, Math.min(50000000, parsePriceLabelToInr(property.priceLabel))));
    }
  }, [property]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const emi = useMemo(
    () =>
      calculateHomeLoanEmi({
        propertyPriceInr: priceInr,
        downPaymentPercent,
        annualInterestRate: interestRate,
        tenureYears,
      }),
    [priceInr, downPaymentPercent, interestRate, tenureYears],
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="emi-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-xl shadow-xl overflow-hidden animate-scale-in">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 id="emi-modal-title" className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
              <Calculator className="w-5 h-5 text-blue-700 shrink-0" />
              Home Loan EMI Calculator
            </h2>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              {property
                ? `${property.title} · Listed at ${property.priceLabel}`
                : 'Estimate monthly installment, down payment, and total interest.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close EMI calculator"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Headline EMI Readout */}
          <div className="bg-slate-900 text-white rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs text-slate-300">Estimated Monthly EMI</p>
              <p
                data-testid="emi-monthly-value"
                className="font-display text-3xl font-bold tabular-nums mt-1"
              >
                {formatInr(emi.monthlyEmiInr)}
                <span className="text-sm font-normal text-slate-300"> / mo</span>
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4 text-xs border-t sm:border-t-0 sm:border-l border-slate-700 pt-3 sm:pt-0 sm:pl-5">
              <div>
                <p className="text-slate-400">Loan Amount</p>
                <p className="font-semibold tabular-nums mt-0.5">{formatInr(emi.loanAmountInr)}</p>
              </div>
              <div>
                <p className="text-slate-400">Down Payment</p>
                <p className="font-semibold tabular-nums mt-0.5">{formatInr(emi.downPaymentInr)}</p>
              </div>
            </div>
          </div>

          {/* Interactive Sliders */}
          <div className="space-y-4 text-xs">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="emi-price-slider" className="font-semibold text-slate-700">
                  Property Price
                </label>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatInr(priceInr)}
                </span>
              </div>
              <input
                id="emi-price-slider"
                type="range"
                min={500000}
                max={50000000}
                step={100000}
                value={priceInr}
                onChange={(e) => setPriceInr(Number(e.target.value))}
                className="w-full accent-blue-700 cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="emi-down-slider" className="font-semibold text-slate-700">
                    Down Payment
                  </label>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {downPaymentPercent}%
                  </span>
                </div>
                <input
                  id="emi-down-slider"
                  type="range"
                  min={10}
                  max={60}
                  step={5}
                  value={downPaymentPercent}
                  onChange={(e) => setDownPaymentPercent(Number(e.target.value))}
                  className="w-full accent-blue-700 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="emi-rate-slider" className="font-semibold text-slate-700">
                    Interest Rate
                  </label>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {interestRate.toFixed(1)}%
                  </span>
                </div>
                <input
                  id="emi-rate-slider"
                  type="range"
                  min={6.5}
                  max={14}
                  step={0.1}
                  value={interestRate}
                  onChange={(e) => setInterestRate(Number(e.target.value))}
                  className="w-full accent-blue-700 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="emi-tenure-slider" className="font-semibold text-slate-700">
                    Tenure
                  </label>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {tenureYears} yrs
                  </span>
                </div>
                <input
                  id="emi-tenure-slider"
                  type="range"
                  min={5}
                  max={30}
                  step={1}
                  value={tenureYears}
                  onChange={(e) => setTenureYears(Number(e.target.value))}
                  className="w-full accent-blue-700 cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Principal vs Interest Visual Breakdown */}
          <div className="space-y-2 pt-1 border-t border-slate-200">
            <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums">
              <span>
                Principal ({emi.principalSharePercent}%):{' '}
                <strong className="text-slate-900">{formatInr(emi.loanAmountInr)}</strong>
              </span>
              <span>
                Total Interest ({emi.interestSharePercent}%):{' '}
                <strong className="text-slate-900">{formatInr(emi.totalInterestInr)}</strong>
              </span>
            </div>
            <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden flex">
              <div
                className="bg-blue-700 h-full transition-all duration-200"
                style={{ width: `${emi.principalSharePercent}%` }}
              />
              <div
                className="bg-amber-500 h-full transition-all duration-200"
                style={{ width: `${emi.interestSharePercent}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500 tabular-nums">
              Total Payable over {tenureYears} years: <strong className="text-slate-800">{formatInr(emi.totalPayableInr)}</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Close
            </button>
            {property && onBookVisit && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onBookVisit(property);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
              >
                <Calendar className="w-3.5 h-3.5" />
                Schedule Site Visit
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

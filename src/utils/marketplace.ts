import type { InquiryThread, LeadStage } from '../types/directory';

export interface HomeLoanEmiInput {
  propertyPriceInr: number;
  downPaymentPercent: number;
  annualInterestRate: number;
  tenureYears: number;
}

export interface HomeLoanEmiResult {
  propertyPriceInr: number;
  downPaymentInr: number;
  loanAmountInr: number;
  monthlyEmiInr: number;
  totalInterestInr: number;
  totalPayableInr: number;
  principalSharePercent: number;
  interestSharePercent: number;
}

export function parsePriceLabelToInr(label: string): number {
  const clean = (label || '').trim().toLowerCase().replace(/,/g, '');
  const match = clean.match(/(\d+(?:\.\d+)?)/);
  if (!match) return 5000000;
  const num = Number(match[1]);
  if (!Number.isFinite(num) || num <= 0) return 5000000;
  if (clean.includes('cr') || clean.includes('crore')) {
    return Math.round(num * 10000000);
  }
  if (clean.includes('lakh') || clean.includes('lac') || /\d\s*l\b/.test(clean)) {
    return Math.round(num * 100000);
  }
  if (clean.includes('k')) {
    return Math.round(num * 1000);
  }
  return Math.round(num);
}

export function calculateHomeLoanEmi(input: HomeLoanEmiInput): HomeLoanEmiResult {
  const propertyPriceInr = Math.max(100000, Math.round(input.propertyPriceInr || 0));
  const downPaymentPercent = Math.max(0, Math.min(80, Number(input.downPaymentPercent) || 0));
  const annualInterestRate = Math.max(1, Math.min(24, Number(input.annualInterestRate) || 8.5));
  const tenureYears = Math.max(1, Math.min(35, Math.round(input.tenureYears || 20)));

  const downPaymentInr = Math.round((propertyPriceInr * downPaymentPercent) / 100);
  const loanAmountInr = Math.max(0, propertyPriceInr - downPaymentInr);
  const months = tenureYears * 12;
  const monthlyRate = annualInterestRate / 12 / 100;

  let monthlyEmiInr = 0;
  if (loanAmountInr > 0) {
    const factor = Math.pow(1 + monthlyRate, months);
    monthlyEmiInr = Math.round((loanAmountInr * monthlyRate * factor) / (factor - 1));
  }

  const totalPayableInr = monthlyEmiInr * months;
  const totalInterestInr = Math.max(0, totalPayableInr - loanAmountInr);
  const principalSharePercent =
    totalPayableInr > 0 ? Math.round((loanAmountInr / totalPayableInr) * 100) : 100;
  const interestSharePercent = 100 - principalSharePercent;

  return {
    propertyPriceInr,
    downPaymentInr,
    loanAmountInr,
    monthlyEmiInr,
    totalInterestInr,
    totalPayableInr,
    principalSharePercent,
    interestSharePercent,
  };
}

export interface PipelineMetrics {
  totalLeads: number;
  newCount: number;
  contactedCount: number;
  quotedCount: number;
  wonCount: number;
  lostCount: number;
  openPipelineValueInr: number;
  wonRevenueInr: number;
}

export const LEAD_STAGE_LABELS: Record<LeadStage, string> = {
  new: 'New Lead',
  contacted: 'Contacted',
  quoted: 'Quoted',
  won: 'Won Deal',
  lost: 'Lost',
};

export function inferLeadStage(thread: InquiryThread): LeadStage {
  if (thread.leadStage) return thread.leadStage;
  if (thread.status === 'resolved') return 'won';
  if (thread.status === 'replied') return 'contacted';
  return 'new';
}

export function computePipelineMetrics(threads: InquiryThread[]): PipelineMetrics {
  let newCount = 0;
  let contactedCount = 0;
  let quotedCount = 0;
  let wonCount = 0;
  let lostCount = 0;
  let openPipelineValueInr = 0;
  let wonRevenueInr = 0;

  for (const t of threads) {
    const stage = inferLeadStage(t);
    const val = Math.max(0, Math.round(t.dealValueInr || 0));
    if (stage === 'new') {
      newCount += 1;
      openPipelineValueInr += val;
    } else if (stage === 'contacted') {
      contactedCount += 1;
      openPipelineValueInr += val;
    } else if (stage === 'quoted') {
      quotedCount += 1;
      openPipelineValueInr += val;
    } else if (stage === 'won') {
      wonCount += 1;
      wonRevenueInr += val;
    } else if (stage === 'lost') {
      lostCount += 1;
    }
  }

  return {
    totalLeads: threads.length,
    newCount,
    contactedCount,
    quotedCount,
    wonCount,
    lostCount,
    openPipelineValueInr,
    wonRevenueInr,
  };
}

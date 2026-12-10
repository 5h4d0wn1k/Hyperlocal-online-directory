import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateHomeLoanEmi,
  computePipelineMetrics,
  parsePriceLabelToInr,
} from './marketplace';
import type { InquiryThread } from '../types/directory';

test('parsePriceLabelToInr handles Lakh, Crore, and plain INR labels accurately', () => {
  assert.equal(parsePriceLabelToInr('₹88 Lakh'), 8800000);
  assert.equal(parsePriceLabelToInr('₹1.45 Cr'), 14500000);
  assert.equal(parsePriceLabelToInr('₹25k/mo'), 25000);
  assert.equal(parsePriceLabelToInr('₹75,00,000'), 7500000);
});

test('calculateHomeLoanEmi computes standard Indian home loan monthly EMI and split', () => {
  const result = calculateHomeLoanEmi({
    propertyPriceInr: 10000000,
    downPaymentPercent: 20,
    annualInterestRate: 8.5,
    tenureYears: 20,
  });
  assert.equal(result.downPaymentInr, 2000000);
  assert.equal(result.loanAmountInr, 8000000);
  assert.ok(result.monthlyEmiInr >= 69000 && result.monthlyEmiInr <= 70000);
  assert.equal(result.principalSharePercent + result.interestSharePercent, 100);
  assert.ok(result.totalInterestInr > 0);
});

test('computePipelineMetrics aggregates open pipeline value and won deals cleanly', () => {
  const threads: InquiryThread[] = [
    {
      id: 't1',
      type: 'business_chat',
      targetId: 'b1',
      targetName: 'Solar Co',
      customerName: 'A',
      customerPhone: '9822000001',
      status: 'open',
      leadStage: 'quoted',
      dealValueInr: 120000,
      messages: [],
      updatedAt: '2026-12-09T00:00:00.000Z',
    },
    {
      id: 't2',
      type: 'property_visit',
      targetId: 'p1',
      targetName: 'Skyline Flat',
      customerName: 'B',
      customerPhone: '9822000002',
      status: 'resolved',
      leadStage: 'won',
      dealValueInr: 85000,
      messages: [],
      updatedAt: '2026-12-09T00:00:00.000Z',
    },
    {
      id: 't3',
      type: 'business_chat',
      targetId: 'b2',
      targetName: 'Clinic',
      customerName: 'C',
      customerPhone: '9822000003',
      status: 'open',
      leadStage: 'lost',
      dealValueInr: 50000,
      messages: [],
      updatedAt: '2026-12-09T00:00:00.000Z',
    },
  ];
  const metrics = computePipelineMetrics(threads);
  assert.equal(metrics.totalLeads, 3);
  assert.equal(metrics.quotedCount, 1);
  assert.equal(metrics.wonCount, 1);
  assert.equal(metrics.lostCount, 1);
  assert.equal(metrics.openPipelineValueInr, 120000);
  assert.equal(metrics.wonRevenueInr, 85000);
});

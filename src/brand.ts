// Branding and the fake banking content for each kind of demo organisation (../DESIGN.md sections 1 and 3).
// Everything here is fictional and stays in the app: only consent, preferences and rights requests go to Consenzy.
import type { ComponentProps } from 'react';
import type Ionicons from '@expo/vector-icons/Ionicons';

export type IconName = ComponentProps<typeof Ionicons>['name'];
export type ReType = 'Bank' | 'NBFC' | 'Insurer' | 'AMC' | 'Payments';

/** GET {sessionServerUrl}/organization. */
export interface OrgInfo {
  slug: string;
  name: string;
  re_type: ReType | null;
}

export const DEMO_ORG: OrgInfo = { slug: 'demo', name: 'Demo Bank', re_type: 'Bank' };

export interface BrandTheme {
  primary: string;
  primaryDark: string;
  tint: string;
  tagline: string;
}

export const THEMES: Record<ReType, BrandTheme> = {
  Bank: { primary: '#1D4ED8', primaryDark: '#1E3A8A', tint: '#EFF4FF', tagline: 'Banking that respects your data' },
  NBFC: { primary: '#0F766E', primaryDark: '#134E4A', tint: '#E8FAF6', tagline: 'Loans in minutes, on your terms' },
  Insurer: { primary: '#15803D', primaryDark: '#14532D', tint: '#ECFBF1', tagline: 'Cover for every stage of life' },
  AMC: { primary: '#6D28D9', primaryDark: '#4C1D95', tint: '#F4EFFF', tagline: 'Invest with clarity' },
  Payments: { primary: '#C2410C', primaryDark: '#7C2D12', tint: '#FFF3EC', tagline: 'Pay anyone, instantly' },
};

export const neutral = {
  background: '#F4F6F9',
  surface: '#FFFFFF',
  text: '#0F172A',
  secondary: '#5B6B80',
  hairline: '#E2E8F0',
  success: '#15803D',
  warningText: '#B45309',
  warningBg: '#FEF3C7',
  danger: '#DC2626',
  dangerBg: '#FEE2E2',
  successBg: '#DCFCE7',
};

export function reTypeOf(org: OrgInfo): ReType {
  return org.re_type && org.re_type in THEMES ? org.re_type : 'Bank';
}

/** "Demo Bank" → "DB", "OnFi Demo Life Insurance" → "DL". */
export function logoInitials(orgName: string): string {
  const words = orgName.replace(/^OnFi\s+/i, '').split(/\s+/).filter(Boolean);
  return words.slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || '?';
}

/** "Asha Verma (adult customer, English) · OnFi Demo Bank" → "Asha Verma"; "Kabir, 12 (minor…)" → "Kabir". */
export function displayName(label: string): string {
  return label.split(/[(,·]/)[0]!.trim() || label;
}

export function firstName(label: string): string {
  return displayName(label).split(/\s+/)[0] ?? label;
}

export function initialsOf(label: string): string {
  const words = displayName(label).split(/\s+/).filter(Boolean);
  return words.slice(0, 2).map((w) => w[0]!.toUpperCase()).join('');
}

export function greeting(now: Date = new Date()): string {
  const h = now.getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

/** Indian digit grouping: 124560.5 → "1,24,560.50". */
export function groupIndian(amount: number, decimals = 2): string {
  const [whole, frac] = Math.abs(amount).toFixed(decimals).split('.');
  const last3 = whole!.slice(-3);
  const rest = whole!.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return (rest ? `${rest},${last3}` : last3) + (frac ? `.${frac}` : '');
}

/** +₹85,000.00 / −₹486.00 (U+2212 minus). */
export function signedINR(amount: number): string {
  return `${amount < 0 ? '−' : '+'}₹${groupIndian(amount)}`;
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

export interface QuickAction {
  label: string;
  icon: IconName;
}
export interface Activity {
  title: string;
  when: string;
  /** Omitted for rows with no money movement. */
  amount?: number;
}
export interface Offer {
  title: string;
  text: string;
  icon: IconName;
}
export interface Content {
  hero: { label: string; amount: string; sub: (firstName: string) => string };
  actions: QuickAction[];
  activity: Activity[];
  offers: Offer[];
}

export const CONTENT: Record<ReType, Content> = {
  Bank: {
    hero: { label: 'Savings account ••4821', amount: '₹2,45,80,560.50', sub: () => 'Available balance' },
    actions: [
      { label: 'Send money', icon: 'paper-plane-outline' },
      { label: 'Pay bills', icon: 'receipt-outline' },
      { label: 'Cards', icon: 'card-outline' },
      { label: 'Statements', icon: 'document-text-outline' },
    ],
    activity: [
      { title: 'Salary credit', when: '25 Nov', amount: 1250000 },
      { title: 'Food order', when: 'Today', amount: -486 },
      { title: 'Electricity bill', when: '24 Nov', amount: -2140 },
      { title: 'UPI to Ravi', when: '23 Nov', amount: -1200 },
      { title: 'Interest credit', when: '21 Nov', amount: 162312.4 },
    ],
    offers: [
      { title: 'Pre-approved personal loan', text: 'Up to ₹50,00,000 at 10.5% p.a., money in your account in minutes', icon: 'cash-outline' },
      { title: 'Cashback credit card', text: '5% back on groceries and bills, no joining fee', icon: 'card-outline' },
      { title: 'Fixed deposit at 7.4%', text: '444-day deposit, start with ₹1,00,000', icon: 'trending-up-outline' },
    ],
  },
  NBFC: {
    hero: { label: 'Home loan ••7710', amount: '₹1,18,45,800.00', sub: () => 'Outstanding · next EMI ₹1,12,450 on 5 Dec' },
    actions: [
      { label: 'Pay EMI', icon: 'calendar-outline' },
      { label: 'Loan statement', icon: 'document-text-outline' },
      { label: 'Top-up loan', icon: 'add-circle-outline' },
      { label: 'Foreclose', icon: 'lock-open-outline' },
    ],
    activity: [
      { title: 'EMI paid', when: '5 Nov', amount: -112450 },
      { title: 'EMI paid', when: '5 Oct', amount: -112450 },
      { title: 'Part prepayment', when: '18 Sep', amount: -1000000 },
      { title: 'Loan disbursed', when: '2 Jul', amount: 15000000 },
      { title: 'Processing fee', when: '2 Jul', amount: -29500 },
    ],
    offers: [
      { title: 'Top-up loan', text: 'Up to ₹25,00,000 more on your current loan, same EMI date', icon: 'add-circle-outline' },
      { title: 'Gold loan at 0.9% a month', text: 'Cash against gold in 30 minutes at a branch near you', icon: 'diamond-outline' },
      { title: 'Business loan', text: 'Up to ₹2,00,00,000 for your business', icon: 'briefcase-outline' },
    ],
  },
  Insurer: {
    hero: { label: 'Term life cover', amount: '₹5,00,00,000', sub: () => 'Policy ••5521 · premium ₹62,400 due 12 Jan' },
    actions: [
      { label: 'Pay premium', icon: 'card-outline' },
      { label: 'File a claim', icon: 'document-attach-outline' },
      { label: 'Policy documents', icon: 'folder-open-outline' },
      { label: 'Add nominee', icon: 'person-add-outline' },
    ],
    activity: [
      { title: 'Premium paid', when: '12 Jan', amount: -62400 },
      { title: 'Claim settled', when: '3 Dec', amount: 18240 },
      { title: 'Health check-up booked', when: '28 Nov' },
      { title: 'Policy renewed', when: '12 Jan' },
      { title: 'Wellness reward', when: '20 Nov', amount: 500 },
    ],
    offers: [
      { title: 'Health top-up', text: '₹1 crore extra cover from ₹1,499 a month', icon: 'medkit-outline' },
      { title: 'Critical illness rider', text: 'Lump sum on diagnosis of 34 illnesses', icon: 'heart-outline' },
      { title: 'Wellness rewards', text: 'Walk 8,000 steps a day, save up to 10% on renewal', icon: 'walk-outline' },
    ],
  },
  AMC: {
    hero: { label: 'Portfolio value', amount: '₹3,48,25,310.75', sub: () => '+₹42,18,420.10 (13.8%) all time' },
    actions: [
      { label: 'Invest', icon: 'add-circle-outline' },
      { label: 'Start SIP', icon: 'repeat-outline' },
      { label: 'Redeem', icon: 'arrow-down-circle-outline' },
      { label: 'Statements', icon: 'document-text-outline' },
    ],
    activity: [
      { title: 'SIP · Flexi Cap Fund', when: '5 Nov', amount: -50000 },
      { title: 'Dividend · Balanced Advantage', when: '1 Nov', amount: 124000 },
      { title: 'Redemption · Liquid Fund', when: '20 Oct', amount: 1000000 },
      { title: 'SIP · Midcap Fund', when: '5 Oct', amount: -25000 },
      { title: 'Lump sum · Index Fund', when: '12 Sep', amount: -2500000 },
    ],
    offers: [
      { title: 'New fund offer: Midcap Opportunities', text: 'Open till 15 Dec, start with ₹500', icon: 'rocket-outline' },
      { title: 'Tax saver (ELSS)', text: 'Save up to ₹46,800 in tax under section 80C', icon: 'shield-outline' },
      { title: 'Step-up SIP', text: 'Raise your SIP 10% a year automatically', icon: 'trending-up-outline' },
    ],
  },
  Payments: {
    hero: { label: 'Linked bank balance', amount: '₹1,32,48,900.00', sub: (first) => `UPI ID: ${first.toLowerCase()}@onfipay` },
    actions: [
      { label: 'Scan & pay', icon: 'qr-code-outline' },
      { label: 'Pay contacts', icon: 'people-outline' },
      { label: 'Recharge', icon: 'phone-portrait-outline' },
      { label: 'Bills', icon: 'receipt-outline' },
    ],
    activity: [
      { title: 'Paid to Tea stall', when: 'Today', amount: -30 },
      { title: 'Received from Ravi', when: 'Today', amount: 500 },
      { title: 'Mobile recharge', when: '26 Nov', amount: -299 },
      { title: 'Cashback', when: '26 Nov', amount: 25 },
      { title: 'Electricity bill', when: '24 Nov', amount: -1840 },
    ],
    offers: [
      { title: '10% cashback on bills', text: 'Up to ₹100 on your next electricity or gas bill', icon: 'flash-outline' },
      { title: 'Refer and earn', text: '₹100 for you and a friend on their first payment', icon: 'gift-outline' },
      { title: 'Wallet top-up bonus', text: 'Add ₹2,000, get ₹50 back', icon: 'wallet-outline' },
    ],
  },
};

export const REQUEST_LABELS: Record<string, string> = {
  access: 'Copy of my data',
  correction: 'Correct my details',
  completion: 'Complete my details',
  updating: 'Update my details',
  erasure: 'Erase my data',
  grievance: 'Grievance',
  nomination: 'Nomination',
};

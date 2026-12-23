import type { LoanRecord, PlayerState, ShopItem } from './types';
import { getBuddyAffinityScore } from './systems';
import { grantStatus, removeStatus } from './statuses';

/**
 * UK U18 Academy Account Rules:
 * - High Street cards hard-decline below £0.
 * - Unavoidable fines/fees can dip into a -£25 emergency buffer.
 * - Crossing into negative territory below -£25 triggers Financial Distress.
 */
export const UK_U18_CARD_FLOOR = 0;
export const UK_U18_EMERGENCY_BUFFER = -25;
export const MAX_LENDER_LOAN = 100;
export const LENDER_MIN_INTEREST = 0.15;
export const LENDER_MAX_INTEREST = 0.25;
export const BUDDY_LOAN_MIN = 20;
export const BUDDY_LOAN_MAX = 80;
export const PAWN_RESALE_RATE = 0.55;

export function syncDebtTotal(player: PlayerState): number {
  const loanTotal = (player.loans ?? []).reduce((sum, l) => sum + Math.max(0, Math.round(l.balance)), 0);
  const overdraft = player.cash < 0 ? Math.abs(Math.round(player.cash)) : 0;
  return loanTotal + overdraft;
}

export function canAffordCardPurchase(
  player: PlayerState,
  price: number,
): { ok: boolean; reason?: string } {
  if (player.financialDistress) {
    return {
      ok: false,
      reason: 'Card frozen — Financial Distress active. Clear debt or pawn gear.',
    };
  }
  if (player.cash - price < UK_U18_CARD_FLOOR) {
    return {
      ok: false,
      reason: `Card declined (UK U18 £0 floor). Balance £${player.cash}, need £${price}.`,
    };
  }
  return { ok: true };
}

/**
 * Applies unavoidable fines, rent, or club fees.
 * Allows dipping down to the -£25 emergency buffer; crossing/breaching it triggers Financial Distress.
 */
export function applyMandatoryCharge(
  player: PlayerState,
  amount: number,
): { player: PlayerState; enteredDistress: boolean; capped: boolean; note: string } {
  const charge = Math.max(0, Math.round(amount));
  const rawNext = player.cash - charge;
  const nextCash = Math.max(UK_U18_EMERGENCY_BUFFER, rawNext);
  const capped = rawNext < UK_U18_EMERGENCY_BUFFER;

  let next: PlayerState = {
    ...player,
    cash: nextCash,
  };
  let enteredDistress = false;
  let note = '';

  if (rawNext <= UK_U18_EMERGENCY_BUFFER) {
    if (!player.financialDistress) {
      enteredDistress = true;
      next = grantStatus(next, 'financial_distress', 4);
      next = grantStatus(next, 'debt_stress', 3);
      next = {
        ...next,
        financialDistress: true,
        stats: {
          ...next.stats,
          morale: Math.max(1, next.stats.morale - 8),
        },
        approval: Math.max(0, next.approval - 5),
        gafferTrust: Math.max(0, (next.gafferTrust ?? next.approval) - 5),
      };
      note = 'FINANCIAL DISTRESS: U18 -£25 buffer hit. High Street locked, gaffer livid (-8 Morale, -5 Trust).';
    } else {
      note = 'Emergency buffer maxed (-£25). Debt collectors circling.';
    }
  } else if (nextCash < 0) {
    note = `Emergency buffer active (${nextCash < 0 ? `-£${Math.abs(nextCash)}` : `£${nextCash}`}).`;
  }

  next.debt = syncDebtTotal(next);
  return { player: next, enteredDistress, capped, note };
}

export function getBuddyLoanModifier(player: PlayerState): {
  trustBonus: number;
  composureBonus: number;
  totalMod: number;
  dc: number;
} {
  const trustScore = player.buddyTrust ?? getBuddyAffinityScore(player.buddy);
  const trustBonus = Math.floor((trustScore - 50) / 10);
  const composureBonus = Math.floor((player.stats.morale - 50) / 8);
  return {
    trustBonus,
    composureBonus,
    totalMod: trustBonus + composureBonus,
    dc: 12,
  };
}

/**
 * Borrow £20-£80 interest-free from your Buddy via a d20 roll (buddyTrust + Composure).
 */
export function requestBuddyLoan(
  player: PlayerState,
  amount: number,
  forcedRoll?: number,
  rng: () => number = Math.random,
  extraMod = 0,
): {
  player: PlayerState;
  ok: boolean;
  roll: number;
  total: number;
  dc: number;
  message: string;
} {
  const clampedAmt = Math.max(BUDDY_LOAN_MIN, Math.min(BUDDY_LOAN_MAX, Math.round(amount)));
  const activeBuddyLoan = (player.loans ?? []).some((l) => l.source === 'buddy' && l.balance > 0);
  if (activeBuddyLoan) {
    return {
      player,
      ok: false,
      roll: 0,
      total: 0,
      dc: 12,
      message: 'Already owe your teammate money. Pay them back first.',
    };
  }

  const mod = getBuddyLoanModifier(player);
  const roll = forcedRoll !== undefined ? forcedRoll : Math.floor(rng() * 20) + 1;
  const total = roll + mod.totalMod + extraMod;
  const ok = roll === 20 || (roll !== 1 && total >= mod.dc);

  if (ok) {
    const loan: LoanRecord = {
      id: `loan_buddy_${player.dayIndex}`,
      source: 'buddy',
      label: `${player.buddy?.name ?? 'Buddy'} Micro-Loan`,
      principal: clampedAmt,
      balance: clampedAmt,
      weeklyInterestPct: 0,
      dueDayIndex: player.dayIndex + 14,
      createdDayIndex: player.dayIndex,
    };
    const nextCash = player.cash + clampedAmt;
    let next: PlayerState = {
      ...player,
      cash: nextCash,
      loans: [...(player.loans ?? []), loan],
      financialDistress: nextCash >= 0 ? false : player.financialDistress,
    };
    if (nextCash >= 0) next = removeStatus(next, 'financial_distress');
    next.debt = syncDebtTotal(next);
    return {
      player: next,
      ok: true,
      roll,
      total,
      dc: mod.dc,
      message: `${player.buddy?.name ?? 'Buddy'} slid £${clampedAmt} across the table (0% interest, due in 14d).`,
    };
  }

  let next = grantStatus(player, 'tight_pockets', 2);
  next = {
    ...next,
    buddyTrust: Math.max(0, (next.buddyTrust ?? 55) - 5),
    stats: { ...next.stats, morale: Math.max(1, next.stats.morale - 2) },
  };
  next.debt = syncDebtTotal(next);
  return {
    player: next,
    ok: false,
    roll,
    total,
    dc: mod.dc,
    message: `Awkward silence at the table. Loan refused — Tight Pockets (-1 social rolls, -5 Buddy Trust).`,
  };
}

/**
 * Capped U18 Bank / Shady Lender advance: max £100 principal, 15%-25% compounding weekly interest.
 */
export function requestLenderAdvance(
  player: PlayerState,
  amount: number,
  interestPct = 0.2,
): { player: PlayerState; ok: boolean; message: string } {
  const existingPrincipal = (player.loans ?? [])
    .filter((l) => l.source === 'lender' && l.balance > 0)
    .reduce((sum, l) => sum + l.balance, 0);
  const clampedAmt = Math.max(20, Math.round(amount));
  if (existingPrincipal + clampedAmt > MAX_LENDER_LOAN) {
    return {
      player,
      ok: false,
      message: `U18 advance cap is £${MAX_LENDER_LOAN}. Available: £${Math.max(0, MAX_LENDER_LOAN - existingPrincipal)}.`,
    };
  }

  const rate = Math.max(LENDER_MIN_INTEREST, Math.min(LENDER_MAX_INTEREST, interestPct));
  const loan: LoanRecord = {
    id: `loan_lender_${player.dayIndex}_${Math.round(rate * 100)}`,
    source: 'lender',
    label: `U18 Cash Advance (${Math.round(rate * 100)}%/wk)`,
    principal: clampedAmt,
    balance: clampedAmt,
    weeklyInterestPct: rate,
    dueDayIndex: player.dayIndex + 21,
    createdDayIndex: player.dayIndex,
  };
  const nextCash = player.cash + clampedAmt;
  let next: PlayerState = {
    ...player,
    cash: nextCash,
    loans: [...(player.loans ?? []), loan],
    financialDistress: nextCash >= 0 ? false : player.financialDistress,
  };
  if (nextCash >= 0) next = removeStatus(next, 'financial_distress');
  next = grantStatus(next, 'debt_stress', 2);
  next.debt = syncDebtTotal(next);
  return {
    player: next,
    ok: true,
    message: `Advance cleared: +£${clampedAmt} (${Math.round(rate * 100)}% weekly compounding interest).`,
  };
}

export function repayLoan(
  player: PlayerState,
  loanId: string,
  paymentAmount?: number,
): { player: PlayerState; ok: boolean; message: string } {
  const idx = (player.loans ?? []).findIndex((l) => l.id === loanId);
  if (idx < 0) return { player, ok: false, message: 'Loan record not found.' };
  const loan = player.loans[idx];
  const pay = Math.min(loan.balance, Math.max(0, Math.round(paymentAmount ?? loan.balance)));
  if (pay <= 0) return { player, ok: false, message: 'Nothing to pay.' };
  if (player.cash < pay) {
    return { player, ok: false, message: `Insufficient cash (£${player.cash} available, need £${pay}).` };
  }

  const nextBalance = Math.max(0, loan.balance - pay);
  const nextLoans =
    nextBalance === 0
      ? player.loans.filter((l) => l.id !== loanId)
      : player.loans.map((l) => (l.id === loanId ? { ...l, balance: nextBalance } : l));

  let next: PlayerState = {
    ...player,
    cash: player.cash - pay,
    loans: nextLoans,
    buddyTrust:
      loan.source === 'buddy' && nextBalance === 0
        ? Math.min(100, (player.buddyTrust ?? 55) + 6)
        : player.buddyTrust,
  };

  if (nextLoans.length === 0) {
    next = removeStatus(next, 'debt_stress');
    if (next.cash >= 0) {
      next = removeStatus(next, 'financial_distress');
      next.financialDistress = false;
    }
  }
  next.debt = syncDebtTotal(next);
  return {
    player: next,
    ok: true,
    message:
      nextBalance === 0
        ? `Cleared ${loan.label} (-£${pay}).`
        : `Paid £${pay} toward ${loan.label} (£${nextBalance} remaining).`,
  };
}

/**
 * Weekly compounding interest tick & overdue enforcement.
 */
export function compoundWeeklyLoans(
  player: PlayerState,
  currentDayIndex: number,
): { player: PlayerState; interestCharged: number; finesAdded: number; notes: string[]; tabloidLeak: boolean } {
  let interestCharged = 0;
  let finesAdded = 0;
  let tabloidLeak = false;
  const notes: string[] = [];
  let next: PlayerState = { ...player };

  const updatedLoans = (player.loans ?? []).map((loan) => {
    const copy = { ...loan };
    if (copy.balance > 0 && copy.weeklyInterestPct > 0) {
      const interest = Math.max(1, Math.ceil(copy.balance * copy.weeklyInterestPct));
      copy.balance += interest;
      interestCharged += interest;
    }

    if (copy.balance > 0 && currentDayIndex > copy.dueDayIndex && !copy.defaulted) {
      copy.defaulted = true;
      if (copy.source === 'buddy') {
        next = grantStatus(next, 'locker_room_pariah', 3);
        next.buddyTrust = Math.max(0, (next.buddyTrust ?? 55) - 18);
        next.teamCohesion = Math.max(0, next.teamCohesion - 8);
        notes.push(`Missed payback on ${copy.label}. Locker-room bust-up (-18 Buddy Trust, Pariah).`);
      } else {
        next = grantStatus(next, 'debt_stress', 3);
        next = grantStatus(next, 'tabloid_heat', 3);
        finesAdded += 20;
        tabloidLeak = true;
        notes.push(`Overdue ${copy.label}! £20 late fee, Debt Stress & tabloid leak.`);
      }
    }
    return copy;
  });

  next.loans = updatedLoans;
  if (finesAdded > 0) {
    const charged = applyMandatoryCharge(next, finesAdded);
    next = charged.player;
    if (charged.note) notes.push(charged.note);
  }
  if (interestCharged > 0) {
    notes.push(`Weekly loan interest compounded: +£${interestCharged}.`);
  }
  next.debt = syncDebtTotal(next);
  return { player: next, interestCharged, finesAdded, notes, tabloidLeak };
}

export function getItemSellPrice(item: ShopItem): number {
  return item.sellPrice ?? Math.max(10, Math.round(item.price * PAWN_RESALE_RATE));
}

export function pawnOrSellGear(
  player: PlayerState,
  item: ShopItem,
): { player: PlayerState; ok: boolean; message: string } {
  if (!(player.inventory ?? []).includes(item.id)) {
    return { player, ok: false, message: 'You do not own this item.' };
  }
  const payout = getItemSellPrice(item);
  const nextCash = player.cash + payout;
  let next: PlayerState = {
    ...player,
    cash: nextCash,
    inventory: player.inventory.filter((id) => id !== item.id),
    equippedItemId: player.equippedItemId === item.id ? null : player.equippedItemId,
  };
  if (nextCash >= 0 && next.financialDistress) {
    next.financialDistress = false;
    next = removeStatus(next, 'financial_distress');
  }
  next.debt = syncDebtTotal(next);
  return {
    player: next,
    ok: true,
    message: `Pawned ${item.name} at High Street shop for £${payout}.`,
  };
}

import type { DerivedPaymentStatus, PaymentRecord, Subtask } from "@/types";

const ZERO = BigInt(0);
const HUNDRED = BigInt(100);
const TEN = BigInt(10);

/**
 * Converts a decimal string (e.g. "15000.50" or "100") to integer minor units (cents)
 * to avoid floating-point inaccuracies.
 */
export const toCents = (amountStr?: string | number | null): bigint => {
	if (amountStr === undefined || amountStr === null) return ZERO;
	const str =
		typeof amountStr === "number"
			? amountStr.toFixed(2)
			: String(amountStr).trim();
	if (!str) return ZERO;

	const parts = str.split(".");
	const whole = parts[0] || "0";
	let fraction = parts[1] || "";

	// Standardize fraction to 2 digits
	if (fraction.length === 0) fraction = "00";
	else if (fraction.length === 1) fraction = `${fraction}0`;
	else fraction = fraction.slice(0, 2);

	const isNegative = whole.startsWith("-");
	const cleanWhole = isNegative ? whole.slice(1) : whole;
	const cents = BigInt(cleanWhole) * HUNDRED + BigInt(fraction);

	return isNegative ? -cents : cents;
};

/**
 * Converts integer minor units back to a formatted 2-decimal string.
 */
export const fromCents = (cents: bigint): string => {
	const isNegative = cents < ZERO;
	const absCents = isNegative ? -cents : cents;
	const whole = absCents / HUNDRED;
	const remainder = absCents % HUNDRED;
	const fraction = remainder < TEN ? `0${remainder}` : remainder.toString();

	return `${isNegative ? "-" : ""}${whole}.${fraction}`;
};

/**
 * Calculates subtask completion progress percentage (0 - 100).
 */
export const calculateSubtaskProgress = (subtasks: Subtask[]): number => {
	if (!subtasks || subtasks.length === 0) return 0;
	const completed = subtasks.filter((s) => s.isCompleted).length;
	return Math.round((completed / subtasks.length) * 100);
};

/**
 * Calculates financial obligation status, total paid, outstanding balance, and overdue status.
 */
export const calculatePaymentSummary = (
	agreedAmountStr: string,
	records: PaymentRecord[],
	dueDateStr?: string | null,
): {
	totalPaid: string;
	outstandingBalance: string;
	status: DerivedPaymentStatus;
	isOverdue: boolean;
} => {
	const agreedCents = toCents(agreedAmountStr);

	// Sum only non-reversed payment records
	let paidCents = ZERO;
	for (const record of records) {
		if (!record.isReversed) {
			paidCents += toCents(record.amount);
		}
	}

	const balanceCents = agreedCents - paidCents;
	const outstandingCents = balanceCents > ZERO ? balanceCents : ZERO;

	let status: DerivedPaymentStatus = "unpaid";
	if (paidCents <= ZERO) {
		status = "unpaid";
	} else if (paidCents >= agreedCents) {
		status = "paid";
	} else {
		status = "partially_paid";
	}

	let isOverdue = false;
	if (dueDateStr && outstandingCents > ZERO) {
		const dueDate = new Date(dueDateStr);
		isOverdue = dueDate.getTime() < Date.now();
	}

	return {
		totalPaid: fromCents(paidCents),
		outstandingBalance: fromCents(outstandingCents),
		status,
		isOverdue,
	};
};

/**
 * Validates whether a payment can be accepted without exceeding the outstanding obligation.
 */
export const canAcceptPayment = (
	agreedAmountStr: string,
	existingRecords: PaymentRecord[],
	newPaymentAmountStr: string,
): { valid: boolean; error?: string; remainingAfter?: string } => {
	const agreedCents = toCents(agreedAmountStr);
	const newPaymentCents = toCents(newPaymentAmountStr);

	if (newPaymentCents <= ZERO) {
		return { valid: false, error: "Payment amount must be greater than zero." };
	}

	let paidCents = ZERO;
	for (const record of existingRecords) {
		if (!record.isReversed) {
			paidCents += toCents(record.amount);
		}
	}

	const outstandingCents = agreedCents - paidCents;

	if (newPaymentCents > outstandingCents) {
		return {
			valid: false,
			error: `Payment amount (${fromCents(newPaymentCents)}) exceeds outstanding balance (${fromCents(outstandingCents)}).`,
		};
	}

	const remaining = outstandingCents - newPaymentCents;
	return { valid: true, remainingAfter: fromCents(remaining) };
};

/**
 * Formats monetary amounts for display with currency symbol and thousands separator.
 */
export const formatCurrency = (
	amount: string | number,
	currency = "NPR",
): string => {
	const cents = toCents(amount);
	const decimal = fromCents(cents);
	const parts = decimal.split(".");
	const wholeWithCommas = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
	return `${currency} ${wholeWithCommas}.${parts[1]}`;
};

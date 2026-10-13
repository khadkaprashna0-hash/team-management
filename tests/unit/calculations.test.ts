import { describe, expect, it } from "vitest";
import {
	calculatePaymentSummary,
	calculateSubtaskProgress,
	canAcceptPayment,
	formatCurrency,
	fromCents,
	toCents,
} from "@/lib/calculations";
import type { PaymentRecord, Subtask } from "@/types";

describe("calculations library", () => {
	describe("toCents and fromCents", () => {
		it("accurately converts decimal strings to bigint cents", () => {
			expect(toCents("15000.00")).toBe(BigInt(1500000));
			expect(toCents("15000.5")).toBe(BigInt(1500050));
			expect(toCents("15000.59")).toBe(BigInt(1500059));
			expect(toCents("0")).toBe(BigInt(0));
			expect(toCents("0.05")).toBe(BigInt(5));
		});

		it("accurately converts bigint cents back to 2-decimal strings", () => {
			expect(fromCents(BigInt(1500000))).toBe("15000.00");
			expect(fromCents(BigInt(1500050))).toBe("15000.50");
			expect(fromCents(BigInt(5))).toBe("0.05");
			expect(fromCents(BigInt(0))).toBe("0.00");
		});
	});

	describe("calculateSubtaskProgress", () => {
		it("returns 0 for empty subtasks", () => {
			expect(calculateSubtaskProgress([])).toBe(0);
		});

		it("returns accurate completion percentage", () => {
			const subtasks: Subtask[] = [
				{
					id: "1",
					taskId: "t1",
					title: "Sub 1",
					isCompleted: true,
					sortOrder: 0,
					createdAt: "",
					updatedAt: "",
				},
				{
					id: "2",
					taskId: "t1",
					title: "Sub 2",
					isCompleted: false,
					sortOrder: 1,
					createdAt: "",
					updatedAt: "",
				},
				{
					id: "3",
					taskId: "t1",
					title: "Sub 3",
					isCompleted: true,
					sortOrder: 2,
					createdAt: "",
					updatedAt: "",
				},
			];
			// 2 / 3 = 66.66% -> 67%
			expect(calculateSubtaskProgress(subtasks)).toBe(67);
		});
	});

	describe("calculatePaymentSummary", () => {
		const baseRecord: PaymentRecord = {
			id: "r1",
			workspaceId: "w1",
			obligationId: "o1",
			amount: "5000.00",
			paymentDate: "2026-01-01T00:00:00Z",
			paymentMethod: "bank_transfer",
			isReversed: false,
			recordedBy: "u1",
			createdAt: "",
		};

		it("returns unpaid when no records exist", () => {
			const summary = calculatePaymentSummary("15000.00", []);
			expect(summary.totalPaid).toBe("0.00");
			expect(summary.outstandingBalance).toBe("15000.00");
			expect(summary.status).toBe("unpaid");
			expect(summary.isOverdue).toBe(false);
		});

		it("returns partially_paid for partial payments", () => {
			const summary = calculatePaymentSummary("15000.00", [baseRecord]);
			expect(summary.totalPaid).toBe("5000.00");
			expect(summary.outstandingBalance).toBe("10000.00");
			expect(summary.status).toBe("partially_paid");
		});

		it("ignores reversed payment records", () => {
			const reversedRecord: PaymentRecord = {
				...baseRecord,
				id: "r2",
				amount: "4000.00",
				isReversed: true,
				reversalReason: "Bank error",
			};
			const summary = calculatePaymentSummary("15000.00", [
				baseRecord,
				reversedRecord,
			]);
			expect(summary.totalPaid).toBe("5000.00");
			expect(summary.outstandingBalance).toBe("10000.00");
			expect(summary.status).toBe("partially_paid");
		});

		it("returns paid when full obligation is fulfilled", () => {
			const record2: PaymentRecord = {
				...baseRecord,
				id: "r2",
				amount: "10000.00",
			};
			const summary = calculatePaymentSummary("15000.00", [
				baseRecord,
				record2,
			]);
			expect(summary.totalPaid).toBe("15000.00");
			expect(summary.outstandingBalance).toBe("0.00");
			expect(summary.status).toBe("paid");
		});

		it("flags overdue correctly when due date is in the past and balance is outstanding", () => {
			const pastDate = new Date(Date.now() - 86400000).toISOString();
			const summary = calculatePaymentSummary("15000.00", [], pastDate);
			expect(summary.isOverdue).toBe(true);
		});
	});

	describe("canAcceptPayment", () => {
		const baseRecord: PaymentRecord = {
			id: "r1",
			workspaceId: "w1",
			obligationId: "o1",
			amount: "5000.00",
			paymentDate: "2026-01-01T00:00:00Z",
			paymentMethod: "bank_transfer",
			isReversed: false,
			recordedBy: "u1",
			createdAt: "",
		};

		it("rejects zero or negative payments", () => {
			expect(canAcceptPayment("10000.00", [], "0").valid).toBe(false);
			expect(canAcceptPayment("10000.00", [], "-50").valid).toBe(false);
		});

		it("rejects payments exceeding outstanding balance", () => {
			const result = canAcceptPayment("10000.00", [baseRecord], "6000.00");
			expect(result.valid).toBe(false);
			expect(result.error).toContain("exceeds outstanding balance");
		});

		it("accepts valid payments up to the exact outstanding balance", () => {
			const result = canAcceptPayment("10000.00", [baseRecord], "5000.00");
			expect(result.valid).toBe(true);
			expect(result.remainingAfter).toBe("0.00");
		});
	});

	describe("formatCurrency", () => {
		it("formats currency cleanly with thousands separators", () => {
			expect(formatCurrency("15000", "NPR")).toBe("NPR 15,000.00");
			expect(formatCurrency("1250000.75", "NPR")).toBe("NPR 1,250,000.75");
		});
	});
});

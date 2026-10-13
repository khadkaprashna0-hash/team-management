"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	AlertTriangle,
	CreditCard,
	History,
	Plus,
	RotateCcw,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { formatCurrency } from "@/lib/calculations";
import { useCurrentUser } from "@/lib/hooks/use-current-user";
import type {
	PaymentMethod,
	PaymentObligationWithSummary,
	Task,
} from "@/types";

export default function PaymentsPage() {
	const queryClient = useQueryClient();
	const { isMember } = useCurrentUser();

	// Modal states
	const [createDialogOpen, setCreateDialogOpen] = useState(false);
	const [recordPaymentDialogOpen, setRecordPaymentDialogOpen] = useState(false);
	const [reverseDialogOpen, setReverseDialogOpen] = useState(false);

	// Create Obligation form
	const [selectedTaskId, setSelectedTaskId] = useState("");
	const [payerName, setPayerName] = useState("");
	const [payeeName, setPayeeName] = useState("TeamFlow Agency");
	const [agreedAmount, setAgreedAmount] = useState("");
	const [dueDate, setDueDate] = useState("");
	const [notes, setNotes] = useState("");

	// Record Payment form
	const [activeObligation, setActiveObligation] =
		useState<PaymentObligationWithSummary | null>(null);
	const [recordAmount, setRecordAmount] = useState("");
	const [paymentMethod, setPaymentMethod] =
		useState<PaymentMethod>("bank_transfer");
	const [txnRef, setTxnRef] = useState("");
	const [paymentNotes, setPaymentNotes] = useState("");

	// Reversal form
	const [selectedRecordId, setSelectedRecordId] = useState("");
	const [reversalReason, setReversalReason] = useState("");

	// Filter state
	const [statusFilter, setStatusFilter] = useState("all");

	// Fetch obligations
	const {
		data: obligations,
		isLoading,
		error,
	} = useQuery<PaymentObligationWithSummary[]>({
		queryKey: ["payment-obligations"],
		queryFn: async () => {
			const res = await fetch("/api/payments/obligations");
			if (!res.ok) {
				const err = await res.json();
				throw new Error(err.error || "Failed to load payment ledger");
			}
			return res.json();
		},
	});

	// Fetch tasks for obligation selection
	const { data: tasks } = useQuery<Task[]>({
		queryKey: ["tasks"],
		queryFn: async () => {
			const res = await fetch("/api/tasks");
			if (!res.ok) throw new Error("Failed to load tasks");
			return res.json();
		},
	});

	// Create obligation mutation
	const createObligationMutation = useMutation({
		mutationFn: async (data: Record<string, unknown>) => {
			const res = await fetch("/api/payments/obligations", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(data),
			});
			if (!res.ok) {
				const err = await res.json();
				throw new Error(err.error || "Failed to create obligation");
			}
			return res.json();
		},
		onSuccess: () => {
			toast.success("Payment obligation created!");
			setCreateDialogOpen(false);
			setSelectedTaskId("");
			setPayerName("");
			setAgreedAmount("");
			setDueDate("");
			setNotes("");
			queryClient.invalidateQueries({ queryKey: ["payment-obligations"] });
			queryClient.invalidateQueries({ queryKey: ["dashboard-metrics"] });
		},
		onError: (err: Error) => {
			toast.error(err.message);
		},
	});

	// Record payment mutation
	const recordPaymentMutation = useMutation({
		mutationFn: async (data: Record<string, unknown>) => {
			const res = await fetch("/api/payments/records", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(data),
			});
			if (!res.ok) {
				const err = await res.json();
				throw new Error(err.error || "Failed to record payment");
			}
			return res.json();
		},
		onSuccess: () => {
			toast.success("Payment recorded in ledger!");
			setRecordPaymentDialogOpen(false);
			setRecordAmount("");
			setTxnRef("");
			setPaymentNotes("");
			queryClient.invalidateQueries({ queryKey: ["payment-obligations"] });
			queryClient.invalidateQueries({ queryKey: ["dashboard-metrics"] });
		},
		onError: (err: Error) => {
			toast.error(err.message);
		},
	});

	// Reverse payment mutation
	const reverseMutation = useMutation({
		mutationFn: async ({
			recordId,
			reason,
		}: {
			recordId: string;
			reason: string;
		}) => {
			const res = await fetch(`/api/payments/records/${recordId}/reverse`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ reason }),
			});
			if (!res.ok) {
				const err = await res.json();
				throw new Error(err.error || "Failed to reverse payment");
			}
			return res.json();
		},
		onSuccess: () => {
			toast.success("Payment record reversed with audit trail.");
			setReverseDialogOpen(false);
			setReversalReason("");
			queryClient.invalidateQueries({ queryKey: ["payment-obligations"] });
			queryClient.invalidateQueries({ queryKey: ["dashboard-metrics"] });
		},
		onError: (err: Error) => {
			toast.error(err.message);
		},
	});

	const handleCreateObligation = (e: React.FormEvent) => {
		e.preventDefault();
		if (!selectedTaskId || !payerName || !agreedAmount) {
			toast.error("Please fill in all required fields.");
			return;
		}

		createObligationMutation.mutate({
			taskId: selectedTaskId,
			payerName: payerName.trim(),
			payeeName: payeeName.trim(),
			agreedAmount: Number(agreedAmount).toFixed(2),
			dueDate: dueDate ? new Date(dueDate).toISOString() : null,
			notes: notes.trim() || null,
		});
	};

	const handleRecordPayment = (e: React.FormEvent) => {
		e.preventDefault();
		if (!activeObligation || !recordAmount) {
			toast.error("Please specify a valid payment amount.");
			return;
		}

		recordPaymentMutation.mutate({
			obligationId: activeObligation.id,
			amount: Number(recordAmount).toFixed(2),
			paymentDate: new Date().toISOString(),
			paymentMethod,
			transactionReference: txnRef.trim() || null,
			notes: paymentNotes.trim() || null,
		});
	};

	const handleReverse = (e: React.FormEvent) => {
		e.preventDefault();
		if (!selectedRecordId || !reversalReason.trim()) {
			toast.error("Please provide an audit reason for the reversal.");
			return;
		}

		reverseMutation.mutate({
			recordId: selectedRecordId,
			reason: reversalReason.trim(),
		});
	};

	// Totals calculations
	let totalAgreed = 0;
	let totalSettled = 0;
	let totalOutstanding = 0;
	let totalOverdue = 0;

	if (obligations) {
		for (const o of obligations) {
			totalAgreed += Number(o.agreedAmount);
			totalSettled += Number(o.totalPaid);
			totalOutstanding += Number(o.outstandingBalance);
			if (o.isOverdue) {
				totalOverdue += Number(o.outstandingBalance);
			}
		}
	}

	const filteredObligations =
		obligations?.filter((o) => {
			if (statusFilter === "all") return true;
			return o.status === statusFilter;
		}) || [];

	if (isMember || error) {
		return (
			<AppShell>
				<Card className="border-destructive/30 bg-destructive/5 p-12 text-center max-w-xl mx-auto my-12">
					<AlertTriangle className="mx-auto h-10 w-10 text-destructive" />
					<h3 className="mt-4 text-xl font-bold text-foreground">
						Access Restricted
					</h3>
					<p className="text-sm text-muted-foreground mt-2">
						Payment tracking, financial ledger records, and monetary reporting
						are strictly restricted to Workspace Administrators.
					</p>
					<Button asChild className="mt-6">
						<Link href="/dashboard">Return to Dashboard</Link>
					</Button>
				</Card>
			</AppShell>
		);
	}

	return (
		<AppShell>
			<div className="space-y-6">
				{/* Header */}
				<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
					<div>
						<h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
							Financial Obligation Ledger
						</h1>
						<p className="text-sm text-muted-foreground mt-1">
							Track task milestone commitments, partial payments, and audit
							reversals in NPR.
						</p>
					</div>

					{/* Create Obligation Button */}
					<Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
						<DialogTrigger asChild>
							<Button>
								<Plus className="mr-2 h-4 w-4" />
								New Payment Obligation
							</Button>
						</DialogTrigger>
						<DialogContent>
							<form onSubmit={handleCreateObligation}>
								<DialogHeader>
									<DialogTitle>Create Payment Obligation</DialogTitle>
									<DialogDescription>
										Bind an agreed financial commitment to a specific task.
									</DialogDescription>
								</DialogHeader>

								<div className="space-y-4 py-4">
									<div className="space-y-1.5">
										<label
											htmlFor="ob-task"
											className="text-xs font-semibold text-foreground"
										>
											Associated Task *
										</label>
										<Select
											value={selectedTaskId}
											onValueChange={setSelectedTaskId}
										>
											<SelectTrigger id="ob-task">
												<SelectValue placeholder="Select Task" />
											</SelectTrigger>
											<SelectContent>
												{tasks?.map((t) => (
													<SelectItem key={t.id} value={t.id}>
														TASK-{t.referenceNum}: {t.title}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
									</div>

									<div className="grid grid-cols-2 gap-3">
										<div className="space-y-1.5">
											<label
												htmlFor="ob-payer"
												className="text-xs font-semibold text-foreground"
											>
												Payer Name / Client *
											</label>
											<Input
												id="ob-payer"
												placeholder="e.g. Apex Corp"
												value={payerName}
												onChange={(e) => setPayerName(e.target.value)}
												required
											/>
										</div>

										<div className="space-y-1.5">
											<label
												htmlFor="ob-payee"
												className="text-xs font-semibold text-foreground"
											>
												Payee Name *
											</label>
											<Input
												id="ob-payee"
												placeholder="e.g. TeamFlow Agency"
												value={payeeName}
												onChange={(e) => setPayeeName(e.target.value)}
												required
											/>
										</div>
									</div>

									<div className="grid grid-cols-2 gap-3">
										<div className="space-y-1.5">
											<label
												htmlFor="ob-amount"
												className="text-xs font-semibold text-foreground"
											>
												Agreed Amount (NPR) *
											</label>
											<Input
												id="ob-amount"
												type="number"
												step="0.01"
												placeholder="15000.00"
												value={agreedAmount}
												onChange={(e) => setAgreedAmount(e.target.value)}
												required
											/>
										</div>

										<div className="space-y-1.5">
											<label
												htmlFor="ob-due"
												className="text-xs font-semibold text-foreground"
											>
												Payment Due Date
											</label>
											<Input
												id="ob-due"
												type="date"
												value={dueDate}
												onChange={(e) => setDueDate(e.target.value)}
											/>
										</div>
									</div>

									<div className="space-y-1.5">
										<label
											htmlFor="ob-notes"
											className="text-xs font-semibold text-foreground"
										>
											Notes / Payment Terms
										</label>
										<Textarea
											id="ob-notes"
											placeholder="e.g. Milestone 1 deposit (50%)"
											value={notes}
											onChange={(e) => setNotes(e.target.value)}
											rows={2}
										/>
									</div>
								</div>

								<DialogFooter>
									<Button
										type="button"
										variant="outline"
										onClick={() => setCreateDialogOpen(false)}
									>
										Cancel
									</Button>
									<Button
										type="submit"
										disabled={createObligationMutation.isPending}
									>
										{createObligationMutation.isPending
											? "Creating..."
											: "Create Obligation"}
									</Button>
								</DialogFooter>
							</form>
						</DialogContent>
					</Dialog>
				</div>

				{/* Summary Metrics */}
				<div className="grid grid-cols-2 md:grid-cols-4 gap-4">
					<Card>
						<CardHeader className="p-4 pb-2">
							<CardDescription className="text-xs">
								Total Agreed
							</CardDescription>
							<CardTitle className="text-xl font-bold">
								{formatCurrency(totalAgreed, "NPR")}
							</CardTitle>
						</CardHeader>
						<CardContent className="p-4 pt-0 text-[11px] text-muted-foreground">
							Total milestone volume
						</CardContent>
					</Card>

					<Card>
						<CardHeader className="p-4 pb-2">
							<CardDescription className="text-xs">
								Total Settled
							</CardDescription>
							<CardTitle className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
								{formatCurrency(totalSettled, "NPR")}
							</CardTitle>
						</CardHeader>
						<CardContent className="p-4 pt-0 text-[11px] text-muted-foreground">
							Verified receipts
						</CardContent>
					</Card>

					<Card>
						<CardHeader className="p-4 pb-2">
							<CardDescription className="text-xs">
								Outstanding Balance
							</CardDescription>
							<CardTitle className="text-xl font-bold text-sky-600 dark:text-sky-400">
								{formatCurrency(totalOutstanding, "NPR")}
							</CardTitle>
						</CardHeader>
						<CardContent className="p-4 pt-0 text-[11px] text-muted-foreground">
							Remaining commitment
						</CardContent>
					</Card>

					<Card>
						<CardHeader className="p-4 pb-2">
							<CardDescription className="text-xs">
								Overdue Balance
							</CardDescription>
							<CardTitle className="text-xl font-bold text-destructive">
								{formatCurrency(totalOverdue, "NPR")}
							</CardTitle>
						</CardHeader>
						<CardContent className="p-4 pt-0 text-[11px] text-destructive flex items-center gap-1">
							<AlertTriangle className="h-3 w-3" /> Past commitment date
						</CardContent>
					</Card>
				</div>

				{/* Filter bar */}
				<div className="flex items-center justify-between">
					<div className="flex items-center gap-2">
						<Select value={statusFilter} onValueChange={setStatusFilter}>
							<SelectTrigger className="w-[160px]">
								<SelectValue placeholder="Filter status" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="all">All Obligations</SelectItem>
								<SelectItem value="unpaid">Unpaid</SelectItem>
								<SelectItem value="partially_paid">Partially Paid</SelectItem>
								<SelectItem value="paid">Fully Paid</SelectItem>
							</SelectContent>
						</Select>
					</div>
				</div>

				{/* Obligations List */}
				{isLoading ? (
					<div className="space-y-4">
						<Skeleton className="h-40 w-full rounded-xl" />
						<Skeleton className="h-40 w-full rounded-xl" />
					</div>
				) : filteredObligations.length === 0 ? (
					<Card className="p-12 text-center">
						<CreditCard className="mx-auto h-8 w-8 text-muted-foreground" />
						<h3 className="mt-4 text-base font-semibold text-foreground">
							No obligations found
						</h3>
						<p className="mt-1 text-sm text-muted-foreground">
							Create a payment obligation linked to a task to begin tracking.
						</p>
					</Card>
				) : (
					<div className="space-y-4">
						{filteredObligations.map((ob) => (
							<Card key={ob.id} className="overflow-hidden">
								<CardHeader className="p-5 pb-3 bg-muted/20 border-b border-border/50">
									<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
										<div className="space-y-0.5">
											<div className="flex items-center gap-2">
												<Link
													href={`/tasks/${ob.taskId}`}
													className="text-base font-bold text-foreground hover:text-primary transition-colors"
												>
													{ob.taskTitle || "Task"}
												</Link>
												<Badge
													variant={
														ob.status === "paid"
															? "success"
															: ob.status === "partially_paid"
																? "info"
																: "secondary"
													}
													className="capitalize text-xs font-semibold"
												>
													{ob.status.replace("_", " ")}
												</Badge>
												{ob.isOverdue && (
													<Badge variant="destructive" className="text-xs">
														Overdue
													</Badge>
												)}
											</div>
											<p className="text-xs text-muted-foreground">
												Payer:{" "}
												<span className="font-semibold text-foreground">
													{ob.payerName}
												</span>{" "}
												→ Payee:{" "}
												<span className="font-semibold text-foreground">
													{ob.payeeName}
												</span>
											</p>
										</div>

										<div className="flex items-center gap-2">
											{ob.status !== "paid" && (
												<Button
													size="sm"
													onClick={() => {
														setActiveObligation(ob);
														setRecordPaymentDialogOpen(true);
													}}
												>
													<Plus className="mr-1 h-3.5 w-3.5" />
													Record Payment
												</Button>
											)}
										</div>
									</div>
								</CardHeader>

								<CardContent className="p-5 space-y-4">
									{/* Financial amounts summary */}
									<div className="grid grid-cols-3 gap-3 rounded-lg border border-border p-3 text-xs bg-background">
										<div>
											<span className="text-muted-foreground block text-[11px]">
												Agreed Total
											</span>
											<span className="text-sm font-bold text-foreground">
												{formatCurrency(ob.agreedAmount, ob.currency)}
											</span>
										</div>
										<div>
											<span className="text-muted-foreground block text-[11px]">
												Total Settled
											</span>
											<span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
												{formatCurrency(ob.totalPaid, ob.currency)}
											</span>
										</div>
										<div>
											<span className="text-muted-foreground block text-[11px]">
												Remaining Balance
											</span>
											<span className="text-sm font-bold text-sky-600 dark:text-sky-400">
												{formatCurrency(ob.outstandingBalance, ob.currency)}
											</span>
										</div>
									</div>

									{/* Recorded Receipts History */}
									<div className="space-y-2">
										<h4 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
											<History className="h-3.5 w-3.5 text-muted-foreground" />
											Payment Transactions ({ob.records.length})
										</h4>

										{ob.records.length === 0 ? (
											<p className="text-xs text-muted-foreground italic py-2">
												No payments recorded yet against this obligation.
											</p>
										) : (
											<div className="space-y-1.5">
												{ob.records.map((rec) => (
													<div
														key={rec.id}
														className={`flex flex-col sm:flex-row sm:items-center justify-between rounded-lg border border-border p-2.5 text-xs gap-2 ${
															rec.isReversed
																? "bg-destructive/5 line-through opacity-60"
																: "bg-muted/10"
														}`}
													>
														<div className="space-y-0.5">
															<div className="flex items-center gap-2">
																<span className="font-bold text-foreground">
																	{formatCurrency(rec.amount, ob.currency)}
																</span>
																<Badge
																	variant="outline"
																	className="capitalize text-[10px]"
																>
																	{rec.paymentMethod.replace("_", " ")}
																</Badge>
																{rec.transactionReference && (
																	<span className="font-mono text-[10px] text-muted-foreground">
																		Ref: {rec.transactionReference}
																	</span>
																)}
															</div>
															<p className="text-[11px] text-muted-foreground">
																Recorded on{" "}
																{new Date(rec.paymentDate).toLocaleDateString()}{" "}
																by {rec.recorder?.fullName || "Admin"}
																{rec.notes ? ` • "${rec.notes}"` : ""}
															</p>
															{rec.isReversed && (
																<p className="text-[11px] text-destructive font-semibold">
																	Reversed: "{rec.reversalReason}"
																</p>
															)}
														</div>

														{!rec.isReversed && (
															<Button
																variant="ghost"
																size="sm"
																className="h-7 text-[11px] text-muted-foreground hover:text-destructive self-end sm:self-center"
																onClick={() => {
																	setSelectedRecordId(rec.id);
																	setReverseDialogOpen(true);
																}}
															>
																<RotateCcw className="mr-1 h-3 w-3" />
																Reverse
															</Button>
														)}
													</div>
												))}
											</div>
										)}
									</div>
								</CardContent>
							</Card>
						))}
					</div>
				)}

				{/* Record Payment Dialog */}
				<Dialog
					open={recordPaymentDialogOpen}
					onOpenChange={setRecordPaymentDialogOpen}
				>
					<DialogContent>
						<form onSubmit={handleRecordPayment}>
							<DialogHeader>
								<DialogTitle>Record Payment Settlement</DialogTitle>
								<DialogDescription>
									Record an installment or final settlement against the
									obligation.
								</DialogDescription>
							</DialogHeader>

							{activeObligation && (
								<div className="space-y-4 py-4">
									<div className="rounded-lg border border-border bg-muted/40 p-3 text-xs space-y-1">
										<p className="font-semibold text-foreground">
											Task: {activeObligation.taskTitle}
										</p>
										<p className="text-muted-foreground">
											Remaining Balance:{" "}
											<span className="font-bold text-sky-600 dark:text-sky-400">
												{formatCurrency(
													activeObligation.outstandingBalance,
													activeObligation.currency,
												)}
											</span>
										</p>
									</div>

									<div className="space-y-1.5">
										<label
											htmlFor="rec-amount"
											className="text-xs font-semibold text-foreground"
										>
											Payment Amount (NPR) *
										</label>
										<Input
											id="rec-amount"
											type="number"
											step="0.01"
											placeholder={activeObligation.outstandingBalance}
											value={recordAmount}
											onChange={(e) => setRecordAmount(e.target.value)}
											max={activeObligation.outstandingBalance}
											required
										/>
									</div>

									<div className="grid grid-cols-2 gap-3">
										<div className="space-y-1.5">
											<label
												htmlFor="rec-method"
												className="text-xs font-semibold text-foreground"
											>
												Payment Method *
											</label>
											<Select
												value={paymentMethod}
												onValueChange={(val) =>
													setPaymentMethod(val as PaymentMethod)
												}
											>
												<SelectTrigger id="rec-method">
													<SelectValue placeholder="Method" />
												</SelectTrigger>
												<SelectContent>
													<SelectItem value="bank_transfer">
														Bank Transfer
													</SelectItem>
													<SelectItem value="digital_wallet">
														Digital Wallet
													</SelectItem>
													<SelectItem value="cash">Cash</SelectItem>
													<SelectItem value="other">Other</SelectItem>
												</SelectContent>
											</Select>
										</div>

										<div className="space-y-1.5">
											<label
												htmlFor="rec-ref"
												className="text-xs font-semibold text-foreground"
											>
												Transaction Reference
											</label>
											<Input
												id="rec-ref"
												placeholder="TXN-12345"
												value={txnRef}
												onChange={(e) => setTxnRef(e.target.value)}
											/>
										</div>
									</div>

									<div className="space-y-1.5">
										<label
											htmlFor="rec-notes"
											className="text-xs font-semibold text-foreground"
										>
											Notes
										</label>
										<Textarea
											id="rec-notes"
											placeholder="Optional notes or receipt tracking details..."
											value={paymentNotes}
											onChange={(e) => setPaymentNotes(e.target.value)}
											rows={2}
										/>
									</div>
								</div>
							)}

							<DialogFooter>
								<Button
									type="button"
									variant="outline"
									onClick={() => setRecordPaymentDialogOpen(false)}
								>
									Cancel
								</Button>
								<Button
									type="submit"
									disabled={recordPaymentMutation.isPending}
								>
									{recordPaymentMutation.isPending
										? "Recording..."
										: "Record Payment"}
								</Button>
							</DialogFooter>
						</form>
					</DialogContent>
				</Dialog>

				{/* Reversal Dialog */}
				<Dialog open={reverseDialogOpen} onOpenChange={setReverseDialogOpen}>
					<DialogContent>
						<form onSubmit={handleReverse}>
							<DialogHeader>
								<DialogTitle>Reverse Payment Record</DialogTitle>
								<DialogDescription>
									Correcting an erroneous entry preserves the historical record
									while reversing the balance.
								</DialogDescription>
							</DialogHeader>

							<div className="space-y-4 py-4">
								<div className="space-y-1.5">
									<label
										htmlFor="rev-reason"
										className="text-xs font-semibold text-foreground"
									>
										Audit Reversal Reason *
									</label>
									<Textarea
										id="rev-reason"
										placeholder="State why this payment is being voided or reversed..."
										value={reversalReason}
										onChange={(e) => setReversalReason(e.target.value)}
										required
										rows={3}
									/>
								</div>
							</div>

							<DialogFooter>
								<Button
									type="button"
									variant="outline"
									onClick={() => setReverseDialogOpen(false)}
								>
									Cancel
								</Button>
								<Button
									type="submit"
									variant="destructive"
									disabled={reverseMutation.isPending}
								>
									{reverseMutation.isPending
										? "Reversing..."
										: "Confirm Reversal"}
								</Button>
							</DialogFooter>
						</form>
					</DialogContent>
				</Dialog>
			</div>
		</AppShell>
	);
}

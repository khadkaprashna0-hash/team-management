"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	AlertTriangle,
	CheckCircle2,
	ChevronRight,
	ContactRound,
	Download,
	Edit3,
	Plus,
	Trash2,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import { formatCurrency } from "@/lib/calculations";
import { useCurrentUser } from "@/lib/hooks/use-current-user";
import type {
	Client,
	PaymentMethod,
	PaymentObligationWithSummary,
	Task,
} from "@/types";

export default function PaymentsPage() {
	const queryClient = useQueryClient();
	const { isMember } = useCurrentUser();

	// Modal states
	const [createDialogOpen, setCreateDialogOpen] = useState(false);
	const [editDialogOpen, setEditDialogOpen] = useState(false);
	const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
	const [recordPaymentDialogOpen, setRecordPaymentDialogOpen] = useState(false);
	const [reverseDialogOpen, setReverseDialogOpen] = useState(false);

	// Create Obligation form
	const [selectedTaskId, setSelectedTaskId] = useState("");
	const [selectedClientId, setSelectedClientId] = useState("");
	const [payerName, setPayerName] = useState("");
	const [payeeName, setPayeeName] = useState("TeamFlow Studio");
	const [agreedAmount, setAgreedAmount] = useState("");
	const [dueDate, setDueDate] = useState("");
	const [notes, setNotes] = useState("");

	// Edit Obligation form
	const [editingObligation, setEditingObligation] =
		useState<PaymentObligationWithSummary | null>(null);
	const [editPayerName, setEditPayerName] = useState("");
	const [editPayeeName, setEditPayeeName] = useState("");
	const [editAgreedAmount, setEditAgreedAmount] = useState("");
	const [editDueDate, setEditDueDate] = useState("");
	const [editNotes, setEditNotes] = useState("");

	// Delete Obligation state
	const [deletingObligation, setDeletingObligation] =
		useState<PaymentObligationWithSummary | null>(null);

	// Record Payment form
	const [activeObligation, setActiveObligation] =
		useState<PaymentObligationWithSummary | null>(null);
	const [recordAmount, setRecordAmount] = useState("");
	const [paymentDate, setPaymentDate] = useState("");

	useEffect(() => {
		setPaymentDate(new Date().toISOString().split("T")[0]);
	}, []);
	const [paymentMethod, setPaymentMethod] =
		useState<PaymentMethod>("bank_transfer");
	const [txnRef, setTxnRef] = useState("");
	const [paymentNotes, setPaymentNotes] = useState("");

	// Reversal form
	const [selectedRecordId, setSelectedRecordId] = useState("");
	const [reversalReason, setReversalReason] = useState("");

	// Filter & Search state
	const [statusFilter, setStatusFilter] = useState("all");
	const [searchQuery, setSearchQuery] = useState("");
	const [selectedLedgerClient, setSelectedLedgerClient] =
		useState<Client | null>(null);
	const [clientAgreedDrafts, setClientAgreedDrafts] = useState<
		Record<string, string>
	>({});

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

	// Fetch clients for quick payer auto-fill
	const { data: clients } = useQuery<Client[]>({
		queryKey: ["clients"],
		queryFn: async () => {
			const res = await fetch("/api/clients");
			if (!res.ok) throw new Error("Failed to load clients");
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
			setSelectedClientId("");
			setPayerName("");
			setAgreedAmount("");
			setDueDate("");
			setNotes("");
			queryClient.invalidateQueries({ queryKey: ["payment-obligations"] });
			queryClient.invalidateQueries({ queryKey: ["dashboard-metrics"] });
			queryClient.invalidateQueries({ queryKey: ["activities"] });
		},
		onError: (err: Error) => {
			toast.error(err.message);
		},
	});

	// Update obligation mutation
	const updateObligationMutation = useMutation({
		mutationFn: async ({
			id,
			data,
		}: {
			id: string;
			data: Record<string, unknown>;
		}) => {
			const res = await fetch(`/api/payments/obligations/${id}`, {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(data),
			});
			if (!res.ok) {
				const err = await res.json();
				throw new Error(err.error || "Failed to update obligation");
			}
			return res.json();
		},
		onSuccess: () => {
			toast.success("Payment obligation updated!");
			setEditDialogOpen(false);
			setEditingObligation(null);
			queryClient.invalidateQueries({ queryKey: ["payment-obligations"] });
			queryClient.invalidateQueries({ queryKey: ["dashboard-metrics"] });
		},
		onError: (err: Error) => {
			toast.error(err.message);
		},
	});

	// Delete obligation mutation
	const deleteObligationMutation = useMutation({
		mutationFn: async (id: string) => {
			const res = await fetch(`/api/payments/obligations/${id}`, {
				method: "DELETE",
			});
			if (!res.ok) {
				const err = await res.json();
				throw new Error(err.error || "Failed to delete obligation");
			}
			return res.json();
		},
		onSuccess: () => {
			toast.success("Payment obligation deleted.");
			setDeleteDialogOpen(false);
			setDeletingObligation(null);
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
			setPaymentDate(new Date().toISOString().split("T")[0]);
			setTxnRef("");
			setPaymentNotes("");
			queryClient.invalidateQueries({ queryKey: ["payment-obligations"] });
			queryClient.invalidateQueries({ queryKey: ["dashboard-metrics"] });
			queryClient.invalidateQueries({ queryKey: ["activities"] });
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
			queryClient.invalidateQueries({ queryKey: ["activities"] });
		},
		onError: (err: Error) => {
			toast.error(err.message);
		},
	});

	const handleClientSelect = (clientId: string) => {
		setSelectedClientId(clientId);
		const found = clients?.find((c) => c.id === clientId);
		setPayerName(found ? found.name : "");
	};

	const openEditModal = (ob: PaymentObligationWithSummary) => {
		setEditingObligation(ob);
		setEditPayerName(ob.payerName);
		setEditPayeeName(ob.payeeName);
		setEditAgreedAmount(ob.agreedAmount);
		setEditDueDate(ob.dueDate ? ob.dueDate.split("T")[0] : "");
		setEditNotes(ob.notes || "");
		setEditDialogOpen(true);
	};

	const handleCreateObligation = (e: React.FormEvent) => {
		e.preventDefault();
		if (!selectedClientId || !payerName || !agreedAmount) {
			toast.error("Please select a registered client and enter agreed amount.");
			return;
		}
		if (Number(agreedAmount) <= 0) {
			toast.error("Agreed amount must be greater than zero.");
			return;
		}

		createObligationMutation.mutate({
			taskId: selectedTaskId || null,
			clientId: selectedClientId,
			payerName: payerName.trim(),
			payeeName: payeeName.trim(),
			agreedAmount: Number(agreedAmount).toFixed(2),
			dueDate: dueDate ? new Date(dueDate).toISOString() : null,
			notes: notes.trim() || null,
		});
	};

	const handleSetClientAgreed = (client: Client) => {
		const raw = clientAgreedDrafts[client.id];
		const amount = Number(raw);
		if (!raw || Number.isNaN(amount) || amount <= 0) {
			toast.error("Please enter a valid agreed amount greater than 0.");
			return;
		}

		createObligationMutation.mutate(
			{
				taskId: null,
				clientId: client.id,
				payerName: client.name,
				payeeName: "TeamFlow Studio",
				agreedAmount: amount.toFixed(2),
				notes: `Client retainer for ${client.name}`,
			},
			{
				onSuccess: () => {
					setClientAgreedDrafts((prev) => {
						const next = { ...prev };
						delete next[client.id];
						return next;
					});
				},
			},
		);
	};

	const handleQuickPayForClient = async (
		client: Client,
		primaryOb: PaymentObligationWithSummary | null,
		mode: "half" | "full",
	) => {
		if (primaryOb) {
			handleQuickPay(primaryOb, mode);
			return;
		}

		const raw = clientAgreedDrafts[client.id];
		const agreedAmountNum = Number(raw);
		if (!raw || Number.isNaN(agreedAmountNum) || agreedAmountNum <= 0) {
			toast.error("Please enter a Total Agreed amount first.");
			return;
		}

		try {
			const createdOb = await createObligationMutation.mutateAsync({
				taskId: null,
				clientId: client.id,
				payerName: client.name,
				payeeName: "TeamFlow Studio",
				agreedAmount: agreedAmountNum.toFixed(2),
				notes: `Client retainer for ${client.name}`,
			});

			const payAmount =
				mode === "half" ? agreedAmountNum / 2 : agreedAmountNum;

			await recordPaymentMutation.mutateAsync({
				obligationId: createdOb.id,
				amount: payAmount.toFixed(2),
				paymentDate: new Date().toISOString(),
				paymentMethod: "bank_transfer",
				notes:
					mode === "half"
						? "Half payment (50%)"
						: "Full payment settlement",
			});

			setClientAgreedDrafts((prev) => {
				const next = { ...prev };
				delete next[client.id];
				return next;
			});
		} catch {
			// Errors are handled by the mutation onError toasts
		}
	};

	const handleQuickPay = (
		ob: PaymentObligationWithSummary,
		mode: "half" | "full",
	) => {
		const remaining = Number(ob.outstandingBalance);
		const agreed = Number(ob.agreedAmount);
		if (remaining <= 0) {
			toast.info("This client is already fully paid.");
			return;
		}

		const amountToPay =
			mode === "half" ? Math.min(remaining, agreed / 2) : remaining;

		recordPaymentMutation.mutate({
			obligationId: ob.id,
			amount: amountToPay.toFixed(2),
			paymentDate: new Date().toISOString(),
			paymentMethod: "bank_transfer",
			notes:
				mode === "half"
					? "Half payment (50%)"
					: "Full payment settlement",
		});
	};

	const handleUpdateObligation = (e: React.FormEvent) => {
		e.preventDefault();
		if (!editingObligation) return;
		if (!editPayerName.trim() || !editPayeeName.trim() || !editAgreedAmount) {
			toast.error("Please fill in all required fields.");
			return;
		}
		if (Number(editAgreedAmount) <= 0) {
			toast.error("Agreed amount must be greater than zero.");
			return;
		}

		updateObligationMutation.mutate({
			id: editingObligation.id,
			data: {
				payerName: editPayerName.trim(),
				payeeName: editPayeeName.trim(),
				agreedAmount: Number(editAgreedAmount).toFixed(2),
				dueDate: editDueDate ? new Date(editDueDate).toISOString() : null,
				notes: editNotes.trim() || null,
			},
		});
	};

	const handleRecordPayment = (e: React.FormEvent) => {
		e.preventDefault();
		if (!activeObligation || !recordAmount || Number(recordAmount) <= 0) {
			toast.error("Please specify a valid payment amount.");
			return;
		}

		recordPaymentMutation.mutate({
			obligationId: activeObligation.id,
			amount: Number(recordAmount).toFixed(2),
			paymentDate: paymentDate
				? new Date(paymentDate).toISOString()
				: new Date().toISOString(),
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

	const handleExportCsv = () => {
		if (!filteredObligations.length) {
			toast.error("No obligations to export.");
			return;
		}

		const headers = [
			"Task",
			"Payer / Client",
			"Payee",
			"Agreed Amount",
			"Total Settled",
			"Remaining Balance",
			"Status",
			"Overdue",
			"Due Date",
		];

		const rows = filteredObligations.map((ob) => [
			`"${(ob.taskTitle || "Task").replace(/"/g, '""')}"`,
			`"${ob.payerName.replace(/"/g, '""')}"`,
			`"${ob.payeeName.replace(/"/g, '""')}"`,
			ob.agreedAmount,
			ob.totalPaid,
			ob.outstandingBalance,
			ob.status,
			ob.isOverdue ? "Yes" : "No",
			ob.dueDate ? new Date(ob.dueDate).toLocaleDateString() : "",
		]);

		const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
		const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = url;
		a.download = `payment-ledger-${new Date().toISOString().split("T")[0]}.csv`;
		a.click();
		URL.revokeObjectURL(url);
		toast.success("Payment ledger exported to CSV!");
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
			if (statusFilter === "overdue") {
				if (!o.isOverdue) return false;
			} else if (statusFilter !== "all" && o.status !== statusFilter) {
				return false;
			}

			const q = searchQuery.toLowerCase().trim();
			if (!q) return true;
			const hasMatchingRef = o.records.some(
				(r) =>
					r.transactionReference &&
					r.transactionReference.toLowerCase().includes(q),
			);
			return (
				o.payerName.toLowerCase().includes(q) ||
				o.payeeName.toLowerCase().includes(q) ||
				(o.taskTitle && o.taskTitle.toLowerCase().includes(q)) ||
				(o.notes && o.notes.toLowerCase().includes(q)) ||
				hasMatchingRef
			);
		}) || [];

	// Combine registered clients + any custom/unregistered payers from obligations
	const ledgerClients: Client[] = (() => {
		const registered = clients || [];
		const extraPayers = new Map<string, Client>();
		for (const ob of obligations || []) {
			const matchesRegistered = registered.some(
				(c) =>
					ob.clientId === c.id ||
					ob.payerName.toLowerCase().trim() === c.name.toLowerCase().trim(),
			);
			if (!matchesRegistered) {
				const key = ob.payerName.toLowerCase().trim();
				if (!extraPayers.has(key)) {
					extraPayers.set(key, {
						id: `custom-${key}`,
						workspaceId: ob.workspaceId,
						name: ob.payerName,
						contactNumber: "Custom Payer",
						panNumber: "—",
						password: "",
						createdBy: ob.createdBy,
						createdAt: ob.createdAt,
						updatedAt: ob.updatedAt,
					});
				}
			}
		}
		return [...registered, ...extraPayers.values()];
	})();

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
							Track client & task milestone commitments, partial payments, and
							audit reversals in NPR.
						</p>
					</div>

					<div className="flex items-center gap-2">
						<Button
							variant="outline"
							size="sm"
							onClick={handleExportCsv}
							disabled={!filteredObligations.length}
						>
							<Download className="mr-1.5 h-4 w-4" />
							Export CSV
						</Button>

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
											Bind an agreed financial commitment to a specific task and
											client.
										</DialogDescription>
									</DialogHeader>

									<div className="space-y-4 py-4">
										<div className="space-y-1.5">
											<label
												htmlFor="ob-task"
												className="text-xs font-semibold text-foreground"
											>
												Associated Task (Optional)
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

										<div className="space-y-1.5">
											<label
												htmlFor="ob-client"
												className="text-xs font-semibold text-foreground"
											>
												Select Registered Client *
											</label>
											<Select
												value={selectedClientId}
												onValueChange={handleClientSelect}
											>
												<SelectTrigger id="ob-client">
													<SelectValue placeholder="Choose a registered client" />
												</SelectTrigger>
												<SelectContent>
													{clients?.map((c) => (
														<SelectItem key={c.id} value={c.id}>
															{c.name} (PAN: {c.panNumber})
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
													placeholder="Select a client above"
													value={payerName}
													readOnly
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
													placeholder="e.g. TeamFlow Studio"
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
													min="0.01"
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

				{/* All Clients Payment Tracker (One Row Per Client) */}
				<Card>
					<CardHeader className="p-5 pb-3 border-b border-border/50">
						<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
							<div>
								<CardTitle className="text-base font-semibold flex items-center gap-2">
									<ContactRound className="h-4 w-4 text-primary" />
									Client Payment Ledger ({ledgerClients.length})
								</CardTitle>
								<CardDescription className="text-xs">
									Set total agreed amounts and record Half Paid (50%) or Full
									Paid (100%) settlements per client.
								</CardDescription>
							</div>
							<Button asChild variant="outline" size="sm" className="text-xs">
								<Link href="/clients">Manage Clients</Link>
							</Button>
						</div>
					</CardHeader>
					<CardContent className="p-0">
						{ledgerClients.length === 0 ? (
							<div className="p-8 text-center text-xs text-muted-foreground">
								No clients found. Add clients in{" "}
								<Link
									href="/clients"
									className="text-primary font-medium hover:underline"
								>
									Client Details
								</Link>{" "}
								to manage their payments here.
							</div>
						) : (
							<div className="overflow-x-auto">
								<table className="w-full text-left border-collapse">
									<thead>
										<tr className="border-b border-border bg-muted/30 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
											<th className="py-3 px-4">Client</th>
											<th className="py-3 px-4">Total Agreed</th>
											<th className="py-3 px-4">Paid</th>
											<th className="py-3 px-4">Remaining</th>
											<th className="py-3 px-4 text-center">Received %</th>
											<th className="py-3 px-4 text-center">Half Paid</th>
											<th className="py-3 px-4 text-center">Full Paid</th>
											<th className="py-3 px-4 text-right">Status</th>
										</tr>
									</thead>
									<tbody className="divide-y divide-border text-xs">
										{ledgerClients.map((client) => {
											const clientObligations =
												obligations?.filter(
													(ob) =>
														ob.clientId === client.id ||
														ob.payerName.toLowerCase() ===
															client.name.toLowerCase(),
												) || [];
											const primaryOb = clientObligations[0] || null;
											const agreed = clientObligations.reduce(
												(sum, o) => sum + Number(o.agreedAmount),
												0,
											);
											const settled = clientObligations.reduce(
												(sum, o) => sum + Number(o.totalPaid),
												0,
											);
											const remaining = clientObligations.reduce(
												(sum, o) => sum + Number(o.outstandingBalance),
												0,
											);
											const paidPercent =
												agreed > 0
													? Math.min(
															100,
															Math.round((settled / agreed) * 1000) / 10,
														)
													: 0;

											const statusLabel = !primaryOb
												? "Not Set"
												: remaining <= 0
													? "Full Paid"
													: paidPercent === 50
														? "Half Paid"
														: settled > 0
															? `${paidPercent}% Paid`
															: "Unpaid";

											const statusVariant = !primaryOb
												? "outline"
												: remaining <= 0
													? "success"
													: settled > 0
														? "info"
														: "secondary";

											const isBusy =
												createObligationMutation.isPending ||
												recordPaymentMutation.isPending;

											return (
												<tr
													key={client.id}
													className="hover:bg-muted/10 transition-colors"
												>
													{/* Client Name (Clickable to view task-wise breakdown) */}
													<td className="py-3.5 px-4">
														<button
															type="button"
															onClick={() => setSelectedLedgerClient(client)}
															className="text-left group cursor-pointer"
														>
															<div className="flex items-center gap-1 font-semibold text-primary group-hover:underline transition-colors">
																<span>{client.name}</span>
																<ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
															</div>
															<div className="text-[11px] text-muted-foreground">
																PAN: {client.panNumber} • {client.contactNumber}
															</div>
														</button>
													</td>

													{/* Total Agreed */}
													<td className="py-3.5 px-4">
														{!primaryOb ? (
															<div className="flex items-center gap-1.5">
																<Input
																	type="number"
																	step="0.01"
																	min="1"
																	placeholder="Amount (NPR)"
																	value={clientAgreedDrafts[client.id] || ""}
																	onChange={(e) =>
																		setClientAgreedDrafts((prev) => ({
																			...prev,
																			[client.id]: e.target.value,
																		}))
																	}
																	className="h-8 w-32 text-xs"
																/>
																<Button
																	size="sm"
																	variant="outline"
																	className="h-8 px-2.5 text-xs"
																	onClick={() => handleSetClientAgreed(client)}
																	disabled={isBusy}
																>
																	Set
																</Button>
															</div>
														) : (
															<div className="flex items-center gap-1.5">
																<span className="font-bold text-foreground">
																	{formatCurrency(agreed, primaryOb.currency)}
																</span>
																<button
																	type="button"
																	onClick={() => openEditModal(primaryOb)}
																	className="text-muted-foreground hover:text-primary cursor-pointer"
																	title="Edit Total Agreed"
																>
																	<Edit3 className="h-3.5 w-3.5" />
																</button>
															</div>
														)}
													</td>

													{/* Paid */}
													<td className="py-3.5 px-4">
														<div className="flex items-center gap-2">
															<span className="font-semibold text-emerald-600 dark:text-emerald-400">
																{primaryOb
																	? formatCurrency(settled, primaryOb.currency)
																	: "NPR 0.00"}
															</span>
															{primaryOb && remaining > 0 && (
																<Button
																	size="sm"
																	variant="outline"
																	className="h-6 px-2 text-[11px] border-emerald-500/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10"
																	onClick={() => {
																		setActiveObligation(primaryOb);
																		setRecordAmount("");
																		setPaymentDate(
																			new Date().toISOString().split("T")[0],
																		);
																		setRecordPaymentDialogOpen(true);
																	}}
																	title="Add paid amount"
																>
																	<Plus className="mr-0.5 h-3 w-3" />
																	Add
																</Button>
															)}
														</div>
													</td>

													{/* Remaining */}
													<td className="py-3.5 px-4 font-semibold text-sky-600 dark:text-sky-400">
														{primaryOb
															? formatCurrency(remaining, primaryOb.currency)
															: "NPR 0.00"}
													</td>

													{/* Received % */}
													<td className="py-3.5 px-4 text-center">
														<div className="inline-flex flex-col items-center gap-1 min-w-[68px]">
															<span
																className={`font-semibold text-xs ${
																	paidPercent >= 100
																		? "text-emerald-600 dark:text-emerald-400"
																		: paidPercent > 0
																			? "text-sky-600 dark:text-sky-400"
																			: "text-muted-foreground"
																}`}
															>
																{primaryOb ? `${paidPercent}%` : "0%"}
															</span>
															<div className="h-1.5 w-16 rounded-full bg-muted overflow-hidden">
																<div
																	className={`h-full rounded-full transition-all ${
																		paidPercent >= 100
																			? "bg-emerald-500"
																			: "bg-sky-500"
																	}`}
																	style={{ width: `${paidPercent}%` }}
																/>
															</div>
														</div>
													</td>

													{/* Half Paid */}
													<td className="py-3.5 px-4 text-center">
														<Button
															size="sm"
															variant="outline"
															className="h-8 text-xs border-sky-500/30 text-sky-700 dark:text-sky-400 hover:bg-sky-500/10"
															disabled={
																isBusy || (!!primaryOb && remaining <= 0)
															}
															onClick={() =>
																handleQuickPayForClient(
																	client,
																	primaryOb,
																	"half",
																)
															}
														>
															Half Paid (50%)
														</Button>
													</td>

													{/* Full Paid */}
													<td className="py-3.5 px-4 text-center">
														<Button
															size="sm"
															className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
															disabled={
																isBusy || (!!primaryOb && remaining <= 0)
															}
															onClick={() =>
																handleQuickPayForClient(
																	client,
																	primaryOb,
																	"full",
																)
															}
														>
															<CheckCircle2 className="mr-1 h-3.5 w-3.5" />
															Full Paid (100%)
														</Button>
													</td>

													{/* Status */}
													<td className="py-3.5 px-4 text-right">
														<Badge
															variant={statusVariant}
															className="text-[11px] px-2 py-0.5"
														>
															{statusLabel}
														</Badge>
													</td>
												</tr>
											);
										})}
									</tbody>
								</table>
							</div>
						)}
					</CardContent>
				</Card>

				{/* Client Task & Payment Breakdown Modal */}
				<Dialog
					open={selectedLedgerClient !== null}
					onOpenChange={(open) => {
						if (!open) setSelectedLedgerClient(null);
					}}
				>
					<DialogContent className="max-w-3xl">
						<DialogHeader>
							<DialogTitle className="flex items-center gap-2">
								<ContactRound className="h-5 w-5 text-primary" />
								{selectedLedgerClient?.name} — Tasks & Payment Breakdown
							</DialogTitle>
							<DialogDescription>
								All tasks, total agreed amounts, amounts paid, and remaining
								balances for {selectedLedgerClient?.name}.
							</DialogDescription>
						</DialogHeader>

						{selectedLedgerClient &&
							(() => {
								const clientObs =
									obligations?.filter(
										(ob) =>
											ob.clientId === selectedLedgerClient.id ||
											ob.payerName.toLowerCase() ===
												selectedLedgerClient.name.toLowerCase(),
									) || [];
								const linkedTaskIds = new Set(
									clientObs.map((ob) => ob.taskId).filter(Boolean),
								);
								const unbilledClientTasks =
									tasks?.filter(
										(t) =>
											t.clientName &&
											t.clientName.toLowerCase().trim() ===
												selectedLedgerClient.name.toLowerCase().trim() &&
											!linkedTaskIds.has(t.id),
									) || [];

								const sumAgreed = clientObs.reduce(
									(s, o) => s + Number(o.agreedAmount),
									0,
								);
								const sumPaid = clientObs.reduce(
									(s, o) => s + Number(o.totalPaid),
									0,
								);
								const sumRemaining = clientObs.reduce(
									(s, o) => s + Number(o.outstandingBalance),
									0,
								);

								return (
									<div className="max-h-[60vh] overflow-y-auto py-2">
										{clientObs.length === 0 &&
										unbilledClientTasks.length === 0 ? (
											<div className="py-8 text-center text-sm text-muted-foreground">
												No tasks or payment obligations recorded for this
												client yet.
											</div>
										) : (
											<div className="rounded-lg border border-border overflow-hidden">
												<table className="w-full text-left border-collapse text-xs">
													<thead>
														<tr className="border-b border-border bg-muted/40 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
															<th className="py-2.5 px-4">Task</th>
															<th className="py-2.5 px-4 text-right">
																Total Amount
															</th>
															<th className="py-2.5 px-4 text-right">
																Remaining
															</th>
															<th className="py-2.5 px-4 text-right">Paid</th>
															<th className="py-2.5 px-4 text-right">
																Actions
															</th>
														</tr>
													</thead>
													<tbody className="divide-y divide-border">
														{clientObs.map((ob) => (
															<tr key={ob.id} className="hover:bg-muted/10">
																<td className="py-3 px-4 font-semibold text-foreground">
																	{ob.taskId ? (
																		<Link
																			href={`/tasks/${ob.taskId}`}
																			className="hover:text-primary hover:underline"
																		>
																			{ob.taskTitle || "Task"}
																		</Link>
																	) : (
																		<span>
																			{ob.taskTitle || "Client Retainer"}
																		</span>
																	)}
																</td>
																<td className="py-3 px-4 text-right font-semibold text-foreground">
																	{formatCurrency(ob.agreedAmount, ob.currency)}
																</td>
																<td className="py-3 px-4 text-right font-semibold text-sky-600 dark:text-sky-400">
																	{formatCurrency(
																		ob.outstandingBalance,
																		ob.currency,
																	)}
																</td>
																<td className="py-3 px-4 text-right font-semibold text-emerald-600 dark:text-emerald-400">
																	{formatCurrency(ob.totalPaid, ob.currency)}
																</td>
																<td className="py-3 px-4 text-right">
																	<div className="inline-flex items-center gap-1">
																		{Number(ob.outstandingBalance) > 0 && (
																			<Button
																				size="sm"
																				variant="outline"
																				className="h-7 px-2 text-[11px]"
																				onClick={() => {
																					setActiveObligation(ob);
																					setRecordAmount("");
																					setPaymentDate(
																						new Date()
																							.toISOString()
																							.split("T")[0],
																					);
																					setRecordPaymentDialogOpen(true);
																				}}
																			>
																				+ Pay
																			</Button>
																		)}
																		<Button
																			variant="ghost"
																			size="icon"
																			className="h-7 w-7 text-muted-foreground hover:text-foreground"
																			onClick={() => openEditModal(ob)}
																			title="Edit"
																		>
																			<Edit3 className="h-3.5 w-3.5" />
																		</Button>
																		<Button
																			variant="ghost"
																			size="icon"
																			className="h-7 w-7 text-muted-foreground hover:text-destructive"
																			onClick={() => {
																				setDeletingObligation(ob);
																				setDeleteDialogOpen(true);
																			}}
																			title="Delete"
																		>
																			<Trash2 className="h-3.5 w-3.5" />
																		</Button>
																	</div>
																</td>
															</tr>
														))}
														{unbilledClientTasks.map((t) => (
															<tr key={t.id} className="hover:bg-muted/10">
																<td className="py-3 px-4 font-semibold text-foreground">
																	<Link
																		href={`/tasks/${t.id}`}
																		className="hover:text-primary hover:underline"
																	>
																		TASK-{t.referenceNum}: {t.title}
																	</Link>
																</td>
																<td className="py-3 px-4 text-right text-muted-foreground">
																	NPR 0.00
																</td>
																<td className="py-3 px-4 text-right text-muted-foreground">
																	NPR 0.00
																</td>
																<td className="py-3 px-4 text-right text-muted-foreground">
																	NPR 0.00
																</td>
																<td className="py-3 px-4 text-right">
																	<Button
																		size="sm"
																		variant="outline"
																		className="h-7 px-2 text-[11px]"
																		onClick={() => {
																			setSelectedTaskId(t.id);
																			setSelectedClientId(
																				selectedLedgerClient.id,
																			);
																			setPayerName(selectedLedgerClient.name);
																			setCreateDialogOpen(true);
																		}}
																	>
																		+ Set Amount
																	</Button>
																</td>
															</tr>
														))}
													</tbody>
													<tfoot>
														<tr className="border-t border-border bg-muted/30 font-bold">
															<td className="py-2.5 px-4 text-foreground">
																Total
															</td>
															<td className="py-2.5 px-4 text-right text-foreground">
																{formatCurrency(sumAgreed, "NPR")}
															</td>
															<td className="py-2.5 px-4 text-right text-sky-600 dark:text-sky-400">
																{formatCurrency(sumRemaining, "NPR")}
															</td>
															<td className="py-2.5 px-4 text-right text-emerald-600 dark:text-emerald-400">
																{formatCurrency(sumPaid, "NPR")}
															</td>
															<td />
														</tr>
													</tfoot>
												</table>
											</div>
										)}
									</div>
								);
							})()}

						<DialogFooter>
							<Button
								type="button"
								variant="outline"
								onClick={() => setSelectedLedgerClient(null)}
							>
								Close
							</Button>
						</DialogFooter>
					</DialogContent>
				</Dialog>

				{/* Edit Obligation Dialog */}
				<Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
					<DialogContent>
						<form onSubmit={handleUpdateObligation}>
							<DialogHeader>
								<DialogTitle>Edit Payment Obligation</DialogTitle>
								<DialogDescription>
									Update payer, payee, agreed amount, due date, or terms.
								</DialogDescription>
							</DialogHeader>

							<div className="space-y-4 py-4">
								<div className="grid grid-cols-2 gap-3">
									<div className="space-y-1.5">
										<label
											htmlFor="edit-ob-payer"
											className="text-xs font-semibold text-foreground"
										>
											Payer Name / Client *
										</label>
										<Input
											id="edit-ob-payer"
											value={editPayerName}
											onChange={(e) => setEditPayerName(e.target.value)}
											required
										/>
									</div>

									<div className="space-y-1.5">
										<label
											htmlFor="edit-ob-payee"
											className="text-xs font-semibold text-foreground"
										>
											Payee Name *
										</label>
										<Input
											id="edit-ob-payee"
											value={editPayeeName}
											onChange={(e) => setEditPayeeName(e.target.value)}
											required
										/>
									</div>
								</div>

								<div className="grid grid-cols-2 gap-3">
									<div className="space-y-1.5">
										<label
											htmlFor="edit-ob-amount"
											className="text-xs font-semibold text-foreground"
										>
											Agreed Amount (NPR) *
										</label>
										<Input
											id="edit-ob-amount"
											type="number"
											step="0.01"
											min="0.01"
											value={editAgreedAmount}
											onChange={(e) => setEditAgreedAmount(e.target.value)}
											required
										/>
									</div>

									<div className="space-y-1.5">
										<label
											htmlFor="edit-ob-due"
											className="text-xs font-semibold text-foreground"
										>
											Payment Due Date
										</label>
										<Input
											id="edit-ob-due"
											type="date"
											value={editDueDate}
											onChange={(e) => setEditDueDate(e.target.value)}
										/>
									</div>
								</div>

								<div className="space-y-1.5">
									<label
										htmlFor="edit-ob-notes"
										className="text-xs font-semibold text-foreground"
									>
										Notes / Payment Terms
									</label>
									<Textarea
										id="edit-ob-notes"
										value={editNotes}
										onChange={(e) => setEditNotes(e.target.value)}
										rows={2}
									/>
								</div>
							</div>

							<DialogFooter>
								<Button
									type="button"
									variant="outline"
									onClick={() => setEditDialogOpen(false)}
								>
									Cancel
								</Button>
								<Button
									type="submit"
									disabled={updateObligationMutation.isPending}
								>
									{updateObligationMutation.isPending
										? "Saving..."
										: "Save Changes"}
								</Button>
							</DialogFooter>
						</form>
					</DialogContent>
				</Dialog>

				{/* Delete Obligation Confirmation Dialog */}
				<Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
					<DialogContent className="max-w-md">
						<DialogHeader>
							<DialogTitle className="text-destructive flex items-center gap-2">
								<Trash2 className="h-5 w-5" />
								Delete Payment Obligation
							</DialogTitle>
							<DialogDescription>
								Are you sure you want to delete the payment obligation for{" "}
								<strong>{deletingObligation?.payerName}</strong> (
								{deletingObligation
									? formatCurrency(
											deletingObligation.agreedAmount,
											deletingObligation.currency,
										)
									: ""}
								)? All associated payment transaction records will also be
								removed.
							</DialogDescription>
						</DialogHeader>

						<DialogFooter>
							<Button
								type="button"
								variant="outline"
								onClick={() => setDeleteDialogOpen(false)}
							>
								Cancel
							</Button>
							<Button
								variant="destructive"
								onClick={() =>
									deletingObligation &&
									deleteObligationMutation.mutate(deletingObligation.id)
								}
								disabled={deleteObligationMutation.isPending}
							>
								{deleteObligationMutation.isPending
									? "Deleting..."
									: "Yes, Delete"}
							</Button>
						</DialogFooter>
					</DialogContent>
				</Dialog>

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

									<div className="grid grid-cols-2 gap-3">
										<div className="space-y-1.5">
											<div className="flex items-center justify-between">
												<label
													htmlFor="rec-amount"
													className="text-xs font-semibold text-foreground"
												>
													Payment Amount (NPR) *
												</label>
												<button
													type="button"
													onClick={() =>
														setRecordAmount(activeObligation.outstandingBalance)
													}
													className="text-[11px] text-primary hover:underline font-medium cursor-pointer"
												>
													Fill Full
												</button>
											</div>
											<Input
												id="rec-amount"
												type="number"
												step="0.01"
												min="0.01"
												placeholder={activeObligation.outstandingBalance}
												value={recordAmount}
												onChange={(e) => setRecordAmount(e.target.value)}
												max={activeObligation.outstandingBalance}
												required
											/>
										</div>

										<div className="space-y-1.5">
											<label
												htmlFor="rec-date"
												className="text-xs font-semibold text-foreground"
											>
												Payment Date *
											</label>
											<Input
												id="rec-date"
												type="date"
												value={paymentDate}
												onChange={(e) => setPaymentDate(e.target.value)}
												required
											/>
										</div>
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

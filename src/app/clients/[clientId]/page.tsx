"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	Activity,
	ArrowLeft,
	Building2,
	Check,
	CheckSquare,
	Clock,
	ContactRound,
	Copy,
	CreditCard,
	Edit3,
	Eye,
	EyeOff,
	KeyRound,
	Mail,
	MapPin,
	Phone,
	Plus,
	RefreshCw,
	ShieldCheck,
	Trash2,
	User,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
	Client,
	PaymentMethod,
	PaymentObligationWithSummary,
	Task,
	TaskActivity,
} from "@/types";

function ClientDetailContent() {
	const params = useParams<{ clientId: string }>();
	const clientId = params.clientId;
	const router = useRouter();
	const queryClient = useQueryClient();
	const { isAdmin } = useCurrentUser();

	const [showPassword, setShowPassword] = useState(false);
	const [copiedField, setCopiedField] = useState<string | null>(null);

	// Edit & Delete dialog state
	const [editDialogOpen, setEditDialogOpen] = useState(false);
	const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
	const [editName, setEditName] = useState("");
	const [editContactNumber, setEditContactNumber] = useState("");
	const [editPanNumber, setEditPanNumber] = useState("");
	const [editPassword, setEditPassword] = useState("");
	const [editEmail, setEditEmail] = useState("");
	const [editAddress, setEditAddress] = useState("");
	const [editNotes, setEditNotes] = useState("");
	const [showEditPassword, setShowEditPassword] = useState(false);

	// Fill received amount state
	const [fillAgreedInput, setFillAgreedInput] = useState("");
	const [fillReceivedInput, setFillReceivedInput] = useState("");
	const [fillPaymentMethod, setFillPaymentMethod] =
		useState<PaymentMethod>("bank_transfer");
	const [isRecordingPayment, setIsRecordingPayment] = useState(false);

	// Fetch single client
	const {
		data: client,
		isLoading,
		error,
	} = useQuery<Client>({
		queryKey: ["client", clientId],
		queryFn: async () => {
			const res = await fetch(`/api/clients/${clientId}`);
			if (!res.ok) throw new Error("Client not found");
			return res.json();
		},
		enabled: !!clientId,
	});

	// Fetch linked activities
	const { data: activities } = useQuery<TaskActivity[]>({
		queryKey: ["activities", "client", clientId],
		queryFn: async () => {
			const res = await fetch(`/api/activities?clientId=${clientId}`);
			if (!res.ok) throw new Error("Failed to load client activities");
			return res.json();
		},
		enabled: !!clientId,
	});

	// Fetch tasks to show tasks linked to this client
	const { data: tasks } = useQuery<Task[]>({
		queryKey: ["tasks"],
		queryFn: async () => {
			const res = await fetch("/api/tasks");
			if (!res.ok) throw new Error("Failed to load tasks");
			return res.json();
		},
	});

	// Fetch payment obligations (admin only)
	const { data: obligations } = useQuery<PaymentObligationWithSummary[]>({
		queryKey: ["payment-obligations"],
		queryFn: async () => {
			const res = await fetch("/api/payments/obligations");
			if (!res.ok) throw new Error("Failed to load obligations");
			return res.json();
		},
		enabled: isAdmin,
	});

	const generateRandomPassword = () => {
		const chars =
			"ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*";
		let generated = "";
		for (let i = 0; i < 12; i++) {
			generated += chars.charAt(Math.floor(Math.random() * chars.length));
		}
		return generated;
	};

	const copyToClipboard = async (text: string, label: string, key: string) => {
		try {
			await navigator.clipboard.writeText(text);
			setCopiedField(key);
			toast.success(`${label} copied to clipboard!`);
			setTimeout(() => {
				setCopiedField((curr) => (curr === key ? null : curr));
			}, 2000);
		} catch {
			toast.error("Failed to copy to clipboard");
		}
	};

	const updateMutation = useMutation({
		mutationFn: async (data: Record<string, unknown>) => {
			const res = await fetch(`/api/clients/${clientId}`, {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(data),
			});
			if (!res.ok) {
				const err = await res.json();
				throw new Error(err.error || "Failed to update client details");
			}
			return res.json();
		},
		onSuccess: () => {
			toast.success("Client details updated successfully!");
			setEditDialogOpen(false);
			queryClient.invalidateQueries({ queryKey: ["client", clientId] });
			queryClient.invalidateQueries({ queryKey: ["clients"] });
		},
		onError: (err: Error) => {
			toast.error(err.message);
		},
	});

	const deleteMutation = useMutation({
		mutationFn: async () => {
			const res = await fetch(`/api/clients/${clientId}`, {
				method: "DELETE",
			});
			if (!res.ok) {
				const err = await res.json();
				throw new Error(err.error || "Failed to delete client");
			}
			return res.json();
		},
		onSuccess: () => {
			toast.success("Client deleted successfully.");
			queryClient.invalidateQueries({ queryKey: ["clients"] });
			router.push("/clients");
		},
		onError: (err: Error) => {
			toast.error(err.message);
		},
	});

	const openEditModal = () => {
		if (!client) return;
		setEditName(client.name);
		setEditContactNumber(client.contactNumber);
		setEditPanNumber(client.panNumber);
		setEditPassword(client.password);
		setEditEmail(client.email || "");
		setEditAddress(client.address || "");
		setEditNotes(client.notes || "");
		setShowEditPassword(false);
		setEditDialogOpen(true);
	};

	const handleUpdate = (e: React.FormEvent) => {
		e.preventDefault();
		if (
			!editName.trim() ||
			!editContactNumber.trim() ||
			!editPanNumber.trim() ||
			!editPassword.trim()
		) {
			toast.error("Please fill in all required fields.");
			return;
		}
		updateMutation.mutate({
			name: editName.trim(),
			contactNumber: editContactNumber.trim(),
			panNumber: editPanNumber.trim(),
			password: editPassword.trim(),
			email: editEmail.trim() || null,
			address: editAddress.trim() || null,
			notes: editNotes.trim() || null,
		});
	};

	if (isLoading) {
		return (
			<AppShell>
				<div className="space-y-6">
					<Skeleton className="h-8 w-40" />
					<Skeleton className="h-48 w-full rounded-xl" />
					<Skeleton className="h-48 w-full rounded-xl" />
				</div>
			</AppShell>
		);
	}

	if (error || !client) {
		return (
			<AppShell>
				<Card className="p-12 text-center max-w-lg mx-auto my-12">
					<ContactRound className="mx-auto h-10 w-10 text-muted-foreground" />
					<h2 className="mt-4 text-lg font-bold text-foreground">
						Client Not Found
					</h2>
					<p className="text-sm text-muted-foreground mt-1">
						The requested client record does not exist or was removed.
					</p>
					<Button asChild className="mt-6">
						<Link href="/clients">
							<ArrowLeft className="mr-2 h-4 w-4" />
							Back to Clients
						</Link>
					</Button>
				</Card>
			</AppShell>
		);
	}

	const initials = client.name
		.split(" ")
		.map((w) => w[0])
		.filter(Boolean)
		.slice(0, 2)
		.join("")
		.toUpperCase();

	const clientObligations =
		obligations?.filter(
			(ob) =>
				ob.clientId === client.id ||
				ob.payerName.toLowerCase() === client.name.toLowerCase(),
		) || [];
	const totalAgreed = clientObligations.reduce(
		(s, o) => s + Number(o.agreedAmount),
		0,
	);
	const totalPaid = clientObligations.reduce(
		(s, o) => s + Number(o.totalPaid),
		0,
	);
	const totalRemaining = clientObligations.reduce(
		(s, o) => s + Number(o.outstandingBalance),
		0,
	);
	const primaryObligation = clientObligations[0] || null;

	const handleRecordReceivedAmount = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!client) return;

		const receivedNum = Number(fillReceivedInput);
		if (!fillReceivedInput || Number.isNaN(receivedNum) || receivedNum <= 0) {
			toast.error("Please enter a valid received amount greater than 0.");
			return;
		}

		setIsRecordingPayment(true);
		try {
			let targetObligationId = primaryObligation?.id;

			if (!targetObligationId) {
				const agreedNum = Number(fillAgreedInput || fillReceivedInput);
				if (Number.isNaN(agreedNum) || agreedNum < receivedNum) {
					toast.error(
						"Total agreed amount cannot be less than the received amount.",
					);
					setIsRecordingPayment(false);
					return;
				}

				const obRes = await fetch("/api/payments/obligations", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						taskId: null,
						clientId: client.id,
						payerName: client.name,
						payeeName: "TeamFlow Studio",
						agreedAmount: agreedNum.toFixed(2),
						notes: `Client retainer for ${client.name}`,
					}),
				});
				if (!obRes.ok) {
					const err = await obRes.json();
					throw new Error(err.error || "Failed to create obligation");
				}
				const createdOb = await obRes.json();
				targetObligationId = createdOb.id;
			}

			const payRes = await fetch("/api/payments/records", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					obligationId: targetObligationId,
					amount: receivedNum.toFixed(2),
					paymentDate: new Date().toISOString(),
					paymentMethod: fillPaymentMethod,
					notes: "Recorded from Client Details",
				}),
			});
			if (!payRes.ok) {
				const err = await payRes.json();
				throw new Error(err.error || "Failed to record received amount");
			}

			toast.success("Received amount recorded!");
			setFillReceivedInput("");
			setFillAgreedInput("");
			queryClient.invalidateQueries({ queryKey: ["payment-obligations"] });
			queryClient.invalidateQueries({ queryKey: ["dashboard-metrics"] });
		} catch (err) {
			toast.error(
				err instanceof Error ? err.message : "Failed to record amount",
			);
		} finally {
			setIsRecordingPayment(false);
		}
	};
	const clientTasks =
		tasks?.filter(
			(t) =>
				t.clientName &&
				t.clientName.toLowerCase().trim() === client.name.toLowerCase().trim(),
		) || [];

	return (
		<AppShell>
			<div className="space-y-6 max-w-4xl">
				{/* Back Link */}
				<div className="flex items-center justify-between gap-4">
					<Button asChild variant="ghost" size="sm" className="-ml-2 text-xs">
						<Link href="/clients">
							<ArrowLeft className="mr-1.5 h-4 w-4" />
							Back to All Clients
						</Link>
					</Button>

					{isAdmin && (
						<div className="flex items-center gap-2">
							<Button variant="outline" size="sm" onClick={openEditModal}>
								<Edit3 className="mr-1.5 h-3.5 w-3.5" />
								Edit Client
							</Button>
							<Button
								variant="outline"
								size="sm"
								className="text-destructive hover:bg-destructive/10 border-destructive/30"
								onClick={() => setDeleteDialogOpen(true)}
							>
								<Trash2 className="mr-1.5 h-3.5 w-3.5" />
								Delete
							</Button>
						</div>
					)}
				</div>

				{/* Header Card */}
				<Card>
					<CardHeader className="p-6">
						<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
							<div className="flex items-center gap-4">
								<Avatar className="h-14 w-14 rounded-xl">
									<AvatarFallback className="rounded-xl bg-primary/10 text-primary font-bold text-lg">
										{initials || "CL"}
									</AvatarFallback>
								</Avatar>
								<div>
									<CardTitle className="text-2xl font-bold text-foreground">
										{client.name}
									</CardTitle>
									<div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-muted-foreground">
										{isAdmin && (
											<Badge variant="secondary" className="font-mono text-xs">
												PAN: {client.panNumber}
											</Badge>
										)}
										<span className="flex items-center gap-1">
											<User className="h-3.5 w-3.5" />
											Added by {client.creator?.fullName || "Admin"}
										</span>
										<span>•</span>
										<span>
											{new Date(client.createdAt).toLocaleDateString()}
										</span>
									</div>
								</div>
							</div>

							{isAdmin && (
								<Button asChild variant="outline" size="sm">
									<Link href={`/activities?clientId=${client.id}`}>
										<Activity className="mr-1.5 h-4 w-4 text-primary" />
										Activities ({activities?.length || 0})
									</Link>
								</Button>
							)}
						</div>
					</CardHeader>
				</Card>

				{/* Core Details Grid */}
				<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
					{/* Contact Number */}
					<Card>
						<CardHeader className="p-4 pb-2">
							<CardDescription className="text-xs flex items-center gap-1.5">
								<Phone className="h-3.5 w-3.5 text-sky-600" />
								Contact Number
							</CardDescription>
						</CardHeader>
						<CardContent className="p-4 pt-0 flex items-center justify-between">
							<span className="text-base font-semibold text-foreground">
								{client.contactNumber}
							</span>
							<div className="flex items-center gap-1.5">
								<Button
									asChild
									variant="outline"
									size="sm"
									className="h-7 text-xs"
								>
									<a href={`tel:${client.contactNumber}`}>Call</a>
								</Button>
								<Button
									variant="ghost"
									size="icon"
									className="h-7 w-7"
									onClick={() =>
										copyToClipboard(
											client.contactNumber,
											"Contact Number",
											"phone",
										)
									}
									title="Copy phone"
								>
									{copiedField === "phone" ? (
										<Check className="h-3.5 w-3.5 text-emerald-600" />
									) : (
										<Copy className="h-3.5 w-3.5" />
									)}
								</Button>
							</div>
						</CardContent>
					</Card>

					{/* PAN Number (Admin Only) */}
					{isAdmin && (
						<Card>
							<CardHeader className="p-4 pb-2">
								<CardDescription className="text-xs flex items-center gap-1.5">
									<ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
									PAN Number
								</CardDescription>
							</CardHeader>
							<CardContent className="p-4 pt-0 flex items-center justify-between">
								<span className="text-base font-mono font-semibold text-foreground">
									{client.panNumber}
								</span>
								<Button
									variant="ghost"
									size="icon"
									className="h-7 w-7"
									onClick={() =>
										copyToClipboard(client.panNumber, "PAN Number", "pan")
									}
									title="Copy PAN"
								>
									{copiedField === "pan" ? (
										<Check className="h-3.5 w-3.5 text-emerald-600" />
									) : (
										<Copy className="h-3.5 w-3.5" />
									)}
								</Button>
							</CardContent>
						</Card>
					)}

					{/* Password / Credentials (Admin Only) */}
					{isAdmin && (
						<Card className="md:col-span-2">
							<CardHeader className="p-4 pb-2">
								<div className="flex items-center justify-between">
									<CardDescription className="text-xs flex items-center gap-1.5">
										<KeyRound className="h-3.5 w-3.5 text-violet-600" />
										Password / Portal Credentials
									</CardDescription>
									<div className="flex items-center gap-1">
										<Button
											variant="ghost"
											size="sm"
											className="h-7 px-2 text-xs"
											onClick={() => setShowPassword((prev) => !prev)}
										>
											{showPassword ? (
												<>
													<EyeOff className="mr-1 h-3.5 w-3.5" />
													Hide
												</>
											) : (
												<>
													<Eye className="mr-1 h-3.5 w-3.5" />
													Show
												</>
											)}
										</Button>
										<Button
											variant="ghost"
											size="sm"
											className="h-7 px-2 text-xs"
											onClick={() =>
												copyToClipboard(client.password, "Password", "pwd")
											}
										>
											{copiedField === "pwd" ? (
												<>
													<Check className="mr-1 h-3.5 w-3.5 text-emerald-600" />
													Copied
												</>
											) : (
												<>
													<Copy className="mr-1 h-3.5 w-3.5" />
													Copy
												</>
											)}
										</Button>
									</div>
								</div>
							</CardHeader>
							<CardContent className="p-4 pt-0">
								<div className="font-mono text-sm px-3 py-2 rounded-lg bg-muted/40 border border-border select-all">
									{showPassword ? client.password : "••••••••••••"}
								</div>
							</CardContent>
						</Card>
					)}

					{/* Email (Admin Only) */}
					{isAdmin && (
						<Card>
							<CardHeader className="p-4 pb-2">
								<CardDescription className="text-xs flex items-center gap-1.5">
									<Mail className="h-3.5 w-3.5 text-muted-foreground" />
									Email Address
								</CardDescription>
							</CardHeader>
							<CardContent className="p-4 pt-0 text-sm font-medium text-foreground">
								{client.email ? (
									<a
										href={`mailto:${client.email}`}
										className="text-primary hover:underline"
									>
										{client.email}
									</a>
								) : (
									<span className="text-muted-foreground text-xs italic">
										Not provided
									</span>
								)}
							</CardContent>
						</Card>
					)}

					{/* Address */}
					<Card>
						<CardHeader className="p-4 pb-2">
							<CardDescription className="text-xs flex items-center gap-1.5">
								<MapPin className="h-3.5 w-3.5 text-muted-foreground" />
								Address
							</CardDescription>
						</CardHeader>
						<CardContent className="p-4 pt-0 text-sm font-medium text-foreground">
							{client.address || (
								<span className="text-muted-foreground text-xs italic">
									Not provided
								</span>
							)}
						</CardContent>
					</Card>
				</div>

				{/* Notes (Admin Only) */}
				{isAdmin && client.notes && (
					<Card>
						<CardHeader className="p-4 pb-2">
							<CardTitle className="text-sm font-semibold">
								Notes & Remarks
							</CardTitle>
						</CardHeader>
						<CardContent className="p-4 pt-0 text-sm text-muted-foreground">
							{client.notes}
						</CardContent>
					</Card>
				)}

				{/* Payment Summary (Admin Only) */}
				{isAdmin && (
					<Card>
						<CardHeader className="p-5 pb-3 flex flex-row items-center justify-between">
							<div>
								<CardTitle className="text-base font-semibold flex items-center gap-2">
									<CreditCard className="h-4 w-4 text-primary" />
									Payment Summary
								</CardTitle>
								<CardDescription className="text-xs">
									Agreed, received, and remaining balance for {client.name}.
								</CardDescription>
							</div>
							<Button asChild variant="outline" size="sm" className="text-xs">
								<Link href="/payments">Manage Payments</Link>
							</Button>
						</CardHeader>
						<CardContent className="p-5 pt-0 space-y-4">
							<div className="grid grid-cols-3 gap-3 rounded-lg border border-border p-3.5 text-xs bg-muted/10">
								<div>
									<span className="text-muted-foreground block text-[11px]">
										Total Amount
									</span>
									<span className="text-base font-bold text-foreground">
										{formatCurrency(totalAgreed, "NPR")}
									</span>
								</div>
								<div>
									<span className="text-muted-foreground block text-[11px]">
										Received Amount
									</span>
									<span className="text-base font-bold text-emerald-600 dark:text-emerald-400">
										{formatCurrency(totalPaid, "NPR")}
									</span>
								</div>
								<div>
									<span className="text-muted-foreground block text-[11px]">
										Remaining Amount
									</span>
									<span className="text-base font-bold text-sky-600 dark:text-sky-400">
										{formatCurrency(totalRemaining, "NPR")}
									</span>
								</div>
							</div>

							{/* Fill Amount Received Form */}
							{(!primaryObligation || totalRemaining > 0) && (
								<form
									onSubmit={handleRecordReceivedAmount}
									className="rounded-lg border border-border/80 bg-muted/20 p-3.5 space-y-3"
								>
									<div className="flex items-center justify-between">
										<p className="text-xs font-semibold text-foreground">
											Fill Amount Received
										</p>
										{primaryObligation && totalRemaining > 0 && (
											<button
												type="button"
												onClick={() =>
													setFillReceivedInput(totalRemaining.toFixed(2))
												}
												className="text-[11px] text-primary hover:underline font-medium cursor-pointer"
											>
												Fill Remaining ({formatCurrency(totalRemaining, "NPR")})
											</button>
										)}
									</div>

									<div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
										{!primaryObligation && (
											<Input
												type="number"
												step="0.01"
												min="0.01"
												placeholder="Total Agreed (NPR)"
												value={fillAgreedInput}
												onChange={(e) => setFillAgreedInput(e.target.value)}
												className="h-8 text-xs bg-background"
											/>
										)}

										<Input
											type="number"
											step="0.01"
											min="0.01"
											max={
												primaryObligation
													? totalRemaining.toFixed(2)
													: undefined
											}
											placeholder="Amount Received (NPR) *"
											value={fillReceivedInput}
											onChange={(e) => setFillReceivedInput(e.target.value)}
											className="h-8 text-xs bg-background"
											required
										/>

										<Select
											value={fillPaymentMethod}
											onValueChange={(val) =>
												setFillPaymentMethod(val as PaymentMethod)
											}
										>
											<SelectTrigger className="h-8 text-xs bg-background">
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

										<Button
											type="submit"
											size="sm"
											className="h-8 text-xs"
											disabled={isRecordingPayment}
										>
											<Plus className="mr-1 h-3.5 w-3.5" />
											{isRecordingPayment ? "Saving..." : "Record Received"}
										</Button>
									</div>
								</form>
							)}
						</CardContent>
					</Card>
				)}

				{/* Client Tasks */}
				<Card>
					<CardHeader className="p-5 pb-3 flex flex-row items-center justify-between">
						<div>
							<CardTitle className="text-base font-semibold flex items-center gap-2">
								<CheckSquare className="h-4 w-4 text-primary" />
								Client Tasks ({clientTasks.length})
							</CardTitle>
							<CardDescription className="text-xs">
								Tasks assigned or created for {client.name}.
							</CardDescription>
						</div>
						<Button asChild variant="outline" size="sm" className="text-xs">
							<Link href="/tasks">Manage Tasks</Link>
						</Button>
					</CardHeader>
					<CardContent className="p-5 pt-0">
						{clientTasks.length === 0 ? (
							<p className="text-xs text-muted-foreground italic py-3">
								No tasks linked to this client yet.
							</p>
						) : (
							<div className="divide-y divide-border rounded-lg border border-border">
								{clientTasks.map((t) => (
									<div
										key={t.id}
										className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs hover:bg-muted/10 transition-colors"
									>
										<div className="space-y-1">
											<div className="flex items-center gap-2">
												<Badge
													variant="outline"
													className="font-mono text-[10px] uppercase"
												>
													TASK-{t.referenceNum}
												</Badge>
												<Link
													href={`/tasks/${t.id}`}
													className="font-semibold text-sm text-foreground hover:text-primary transition-colors"
												>
													{t.title}
												</Link>
											</div>
											<div className="flex items-center gap-2 text-[11px] text-muted-foreground">
												<span>
													Assignee: {t.assignee?.fullName || "Unassigned"}
												</span>
												{t.dueDate && (
													<>
														<span>•</span>
														<span className="flex items-center gap-1">
															<Clock className="h-3 w-3" />
															Due {new Date(t.dueDate).toLocaleDateString()}
														</span>
													</>
												)}
											</div>
										</div>

										<div className="flex items-center gap-2 self-end sm:self-center">
											<Badge
												variant={
													t.status === "done"
														? "success"
														: t.status === "in_progress"
															? "info"
															: "secondary"
												}
												className="capitalize text-[11px]"
											>
												{t.status.replace("_", " ")}
											</Badge>
										</div>
									</div>
								))}
							</div>
						)}
					</CardContent>
				</Card>

				{/* Edit Client Dialog */}
				<Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
					<DialogContent className="max-w-lg">
						<form onSubmit={handleUpdate}>
							<DialogHeader>
								<DialogTitle className="flex items-center gap-2">
									<Building2 className="h-5 w-5 text-primary" />
									Edit Client Details
								</DialogTitle>
								<DialogDescription>
									Update information and credentials for {client.name}.
								</DialogDescription>
							</DialogHeader>

							<div className="space-y-4 py-4 max-h-[70vh] overflow-y-auto px-1">
								<div className="space-y-1.5">
									<label
										htmlFor="edit-name"
										className="text-xs font-semibold text-foreground"
									>
										Client Name / Company Name *
									</label>
									<Input
										id="edit-name"
										value={editName}
										onChange={(e) => setEditName(e.target.value)}
										required
									/>
								</div>

								<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
									<div className="space-y-1.5">
										<label
											htmlFor="edit-contact"
											className="text-xs font-semibold text-foreground"
										>
											Contact Number *
										</label>
										<Input
											id="edit-contact"
											value={editContactNumber}
											onChange={(e) => setEditContactNumber(e.target.value)}
											required
										/>
									</div>

									<div className="space-y-1.5">
										<label
											htmlFor="edit-pan"
											className="text-xs font-semibold text-foreground"
										>
											PAN Number *
										</label>
										<Input
											id="edit-pan"
											value={editPanNumber}
											onChange={(e) => setEditPanNumber(e.target.value)}
											required
										/>
									</div>
								</div>

								<div className="space-y-1.5">
									<div className="flex items-center justify-between">
										<label
											htmlFor="edit-password"
											className="text-xs font-semibold text-foreground"
										>
											Password *
										</label>
										<Button
											type="button"
											variant="ghost"
											size="sm"
											className="h-6 px-2 text-[11px] text-primary"
											onClick={() => setEditPassword(generateRandomPassword())}
										>
											<RefreshCw className="mr-1 h-3 w-3" />
											Generate
										</Button>
									</div>
									<div className="relative">
										<Input
											id="edit-password"
											type={showEditPassword ? "text" : "password"}
											value={editPassword}
											onChange={(e) => setEditPassword(e.target.value)}
											className="pr-10"
											required
										/>
										<Button
											type="button"
											variant="ghost"
											size="sm"
											className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 p-0"
											onClick={() => setShowEditPassword((prev) => !prev)}
										>
											{showEditPassword ? (
												<EyeOff className="h-4 w-4" />
											) : (
												<Eye className="h-4 w-4" />
											)}
										</Button>
									</div>
								</div>

								<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
									<div className="space-y-1.5">
										<label
											htmlFor="edit-email"
											className="text-xs font-semibold text-foreground"
										>
											Email (Optional)
										</label>
										<Input
											id="edit-email"
											type="email"
											value={editEmail}
											onChange={(e) => setEditEmail(e.target.value)}
										/>
									</div>

									<div className="space-y-1.5">
										<label
											htmlFor="edit-address"
											className="text-xs font-semibold text-foreground"
										>
											Address (Optional)
										</label>
										<Input
											id="edit-address"
											value={editAddress}
											onChange={(e) => setEditAddress(e.target.value)}
										/>
									</div>
								</div>

								<div className="space-y-1.5">
									<label
										htmlFor="edit-notes"
										className="text-xs font-semibold text-foreground"
									>
										Notes & Remarks (Optional)
									</label>
									<Textarea
										id="edit-notes"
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
								<Button type="submit" disabled={updateMutation.isPending}>
									{updateMutation.isPending ? "Updating..." : "Save Changes"}
								</Button>
							</DialogFooter>
						</form>
					</DialogContent>
				</Dialog>

				{/* Delete Confirmation Dialog */}
				<Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
					<DialogContent className="max-w-md">
						<DialogHeader>
							<DialogTitle className="text-destructive flex items-center gap-2">
								<Trash2 className="h-5 w-5" />
								Delete Client Details
							</DialogTitle>
							<DialogDescription>
								Are you sure you want to permanently delete{" "}
								<strong>{client.name}</strong>? This action cannot be undone.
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
								onClick={() => deleteMutation.mutate()}
								disabled={deleteMutation.isPending}
							>
								{deleteMutation.isPending
									? "Deleting..."
									: "Yes, Delete Client"}
							</Button>
						</DialogFooter>
					</DialogContent>
				</Dialog>
			</div>
		</AppShell>
	);
}

export default function ClientDetailPage() {
	return (
		<Suspense
			fallback={
				<AppShell>
					<div className="space-y-4">
						<Skeleton className="h-10 w-48" />
						<Skeleton className="h-40 w-full rounded-xl" />
						<Skeleton className="h-64 w-full rounded-xl" />
					</div>
				</AppShell>
			}
		>
			<ClientDetailContent />
		</Suspense>
	);
}

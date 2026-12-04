"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	Activity,
	Building2,
	Check,
	ChevronRight,
	ContactRound,
	Copy,
	Download,
	Edit3,
	Eye,
	EyeOff,
	KeyRound,
	Mail,
	MapPin,
	Phone,
	Plus,
	RefreshCw,
	Search,
	ShieldCheck,
	Trash2,
	Upload,
	User,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import {
	buildClientsCsv,
	type ParsedClientCsvRow,
	parseClientsCsv,
} from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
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
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useCurrentUser } from "@/lib/hooks/use-current-user";
import type { Client } from "@/types";

export default function ClientsPage() {
	const queryClient = useQueryClient();
	const { isAdmin } = useCurrentUser();

	// Search & Dialog states
	const [searchQuery, setSearchQuery] = useState("");
	const [createDialogOpen, setCreateDialogOpen] = useState(false);
	const [editDialogOpen, setEditDialogOpen] = useState(false);
	const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

	// Visibility maps for passwords (by client id)
	const [visiblePasswords, setVisiblePasswords] = useState<
		Record<string, boolean>
	>({});
	const [copiedField, setCopiedField] = useState<string | null>(null);

	// Create Form states
	const [name, setName] = useState("");
	const [contactNumber, setContactNumber] = useState("");
	const [panNumber, setPanNumber] = useState("");
	const [password, setPassword] = useState("");
	const [email, setEmail] = useState("");
	const [address, setAddress] = useState("");
	const [notes, setNotes] = useState("");
	const [showCreatePassword, setShowCreatePassword] = useState(false);

	// Import CSV states
	const [importDialogOpen, setImportDialogOpen] = useState(false);
	const [importFileName, setImportFileName] = useState("");
	const [importRows, setImportRows] = useState<ParsedClientCsvRow[]>([]);
	const [importParseErrors, setImportParseErrors] = useState<string[]>([]);
	const [importDefaultPassword, setImportDefaultPassword] = useState("");

	// Edit Form states
	const [selectedClient, setSelectedClient] = useState<Client | null>(null);
	const [editName, setEditName] = useState("");
	const [editContactNumber, setEditContactNumber] = useState("");
	const [editPanNumber, setEditPanNumber] = useState("");
	const [editPassword, setEditPassword] = useState("");
	const [editEmail, setEditEmail] = useState("");
	const [editAddress, setEditAddress] = useState("");
	const [editNotes, setEditNotes] = useState("");
	const [showEditPassword, setShowEditPassword] = useState(false);

	// Fetch clients
	const { data: clients, isLoading } = useQuery<Client[]>({
		queryKey: ["clients"],
		queryFn: async () => {
			const res = await fetch("/api/clients");
			if (!res.ok) throw new Error("Failed to load client details");
			return res.json();
		},
	});

	// Helper to generate a random strong password
	const generateRandomPassword = () => {
		const chars =
			"ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*";
		let generated = "";
		for (let i = 0; i < 12; i++) {
			generated += chars.charAt(Math.floor(Math.random() * chars.length));
		}
		return generated;
	};

	// Copy to clipboard helper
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

	// Toggle password visibility for a specific client card
	const togglePasswordVisibility = (id: string) => {
		setVisiblePasswords((prev) => ({
			...prev,
			[id]: !prev[id],
		}));
	};

	// Create Mutation
	const createMutation = useMutation({
		mutationFn: async (data: Record<string, unknown>) => {
			const res = await fetch("/api/clients", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(data),
			});
			if (!res.ok) {
				const err = await res.json();
				throw new Error(err.error || "Failed to add client details");
			}
			return res.json();
		},
		onSuccess: () => {
			toast.success("Client details added successfully!");
			setCreateDialogOpen(false);
			resetCreateForm();
			queryClient.invalidateQueries({ queryKey: ["clients"] });
		},
		onError: (err: Error) => {
			toast.error(err.message);
		},
	});

	// Update Mutation
	const updateMutation = useMutation({
		mutationFn: async ({
			id,
			data,
		}: {
			id: string;
			data: Record<string, unknown>;
		}) => {
			const res = await fetch(`/api/clients/${id}`, {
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
			setSelectedClient(null);
			queryClient.invalidateQueries({ queryKey: ["clients"] });
		},
		onError: (err: Error) => {
			toast.error(err.message);
		},
	});

	// Delete Mutation
	const deleteMutation = useMutation({
		mutationFn: async (id: string) => {
			const res = await fetch(`/api/clients/${id}`, {
				method: "DELETE",
			});
			if (!res.ok) {
				const err = await res.json();
				throw new Error(err.error || "Failed to delete client");
			}
			return res.json();
		},
		onSuccess: () => {
			toast.success("Client details removed successfully!");
			setDeleteDialogOpen(false);
			setSelectedClient(null);
			queryClient.invalidateQueries({ queryKey: ["clients"] });
		},
		onError: (err: Error) => {
			toast.error(err.message);
		},
	});

	const resetCreateForm = () => {
		setName("");
		setContactNumber("");
		setPanNumber("");
		setPassword("");
		setEmail("");
		setAddress("");
		setNotes("");
		setShowCreatePassword(false);
	};

	const openEditModal = (client: Client) => {
		setSelectedClient(client);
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

	const openDeleteModal = (client: Client) => {
		setSelectedClient(client);
		setDeleteDialogOpen(true);
	};

	const handleCreate = (e: React.FormEvent) => {
		e.preventDefault();
		if (
			!name.trim() ||
			!contactNumber.trim() ||
			!panNumber.trim() ||
			!password.trim()
		) {
			toast.error("Please fill in all required fields.");
			return;
		}

		createMutation.mutate({
			name: name.trim(),
			contactNumber: contactNumber.trim(),
			panNumber: panNumber.trim(),
			password: password.trim(),
			email: email.trim() || null,
			address: address.trim() || null,
			notes: notes.trim() || null,
		});
	};

	const handleUpdate = (e: React.FormEvent) => {
		e.preventDefault();
		if (!selectedClient) return;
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
			id: selectedClient.id,
			data: {
				name: editName.trim(),
				contactNumber: editContactNumber.trim(),
				panNumber: editPanNumber.trim(),
				password: editPassword.trim(),
				email: editEmail.trim() || null,
				address: editAddress.trim() || null,
				notes: editNotes.trim() || null,
			},
		});
	};

	const handleDelete = () => {
		if (!selectedClient) return;
		deleteMutation.mutate(selectedClient.id);
	};

	// Filter clients by search query
	const filteredClients =
		clients?.filter((c) => {
			const query = searchQuery.toLowerCase().trim();
			if (!query) return true;
			return (
				c.name.toLowerCase().includes(query) ||
				c.panNumber.toLowerCase().includes(query) ||
				c.contactNumber.toLowerCase().includes(query) ||
				(c.email && c.email.toLowerCase().includes(query)) ||
				(c.address && c.address.toLowerCase().includes(query))
			);
		}) || [];

	const handleExportCsv = () => {
		if (!filteredClients || filteredClients.length === 0) {
			toast.error("No client details to export.");
			return;
		}
		const csv = buildClientsCsv(filteredClients);
		const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = url;
		a.download = `client-details-${new Date().toISOString().split("T")[0]}.csv`;
		a.click();
		URL.revokeObjectURL(url);
		toast.success("Client details exported for Excel!");
	};

	const importMutation = useMutation({
		mutationFn: async (rows: ParsedClientCsvRow[]) => {
			const payload = rows.map((row) => ({
				...row,
				password:
					row.password ||
					importDefaultPassword.trim() ||
					generateRandomPassword(),
			}));
			const res = await fetch("/api/clients", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ clients: payload }),
			});
			if (!res.ok) {
				const err = await res.json();
				throw new Error(err.error || "Failed to import CSV clients");
			}
			return res.json() as Promise<{
				createdCount: number;
				errors: string[];
			}>;
		},
		onSuccess: (data) => {
			if (data.createdCount > 0) {
				toast.success(
					`Imported ${data.createdCount} client${data.createdCount === 1 ? "" : "s"} from CSV.`,
				);
			}
			if (data.errors?.length) {
				toast.error(
					`${data.errors.length} row(s) skipped: ${data.errors[0]}`,
				);
			}
			queryClient.invalidateQueries({ queryKey: ["clients"] });
			queryClient.invalidateQueries({ queryKey: ["activities"] });
			setImportDialogOpen(false);
			setImportFileName("");
			setImportRows([]);
			setImportParseErrors([]);
			setImportDefaultPassword("");
		},
		onError: (err: Error) => {
			toast.error(err.message);
		},
	});

	const handleCsvFileChange = async (
		e: React.ChangeEvent<HTMLInputElement>,
	) => {
		const file = e.target.files?.[0];
		if (!file) return;
		setImportFileName(file.name);
		const text = await file.text();
		const { rows, errors } = parseClientsCsv(text);
		setImportRows(rows);
		setImportParseErrors(errors);
	};

	const handleImportSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		if (importRows.length === 0) {
			toast.error("Please select a valid CSV file with at least one row.");
			return;
		}
		importMutation.mutate(importRows);
	};

	return (
		<AppShell>
			<div className="space-y-6">
				{/* Header Section */}
				<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
					<div>
						<h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
							<ContactRound className="h-7 w-7 text-primary" />
							Client Details
						</h1>
						<p className="text-sm text-muted-foreground mt-1">
							Manage client contact information, PAN registrations, and account
							credentials securely.
						</p>
					</div>

					{/* Action Buttons */}
					<div className="flex flex-wrap items-center gap-2">
						<Button
							variant="outline"
							onClick={handleExportCsv}
							disabled={filteredClients.length === 0}
							className="shadow-xs"
						>
							<Download className="mr-2 h-4 w-4" />
							Export Excel
						</Button>

						{isAdmin && (
							<Dialog
								open={importDialogOpen}
								onOpenChange={(open) => {
									setImportDialogOpen(open);
									if (!open) {
										setImportFileName("");
										setImportRows([]);
										setImportParseErrors([]);
										setImportDefaultPassword("");
									}
								}}
							>
								<DialogTrigger asChild>
									<Button variant="outline" className="shadow-xs">
										<Upload className="mr-2 h-4 w-4" />
										Import CSV
									</Button>
								</DialogTrigger>
								<DialogContent className="max-w-lg">
									<form onSubmit={handleImportSubmit}>
										<DialogHeader>
											<DialogTitle className="flex items-center gap-2">
												<Upload className="h-5 w-5 text-primary" />
												Import Clients from CSV
											</DialogTitle>
											<DialogDescription>
												Upload a CSV file with columns:{" "}
												<span className="font-medium text-foreground">
													Name, PAN Number, Contact Number
												</span>{" "}
												(and optional Email, Address, Notes, Password).
											</DialogDescription>
										</DialogHeader>

										<div className="space-y-4 py-4">
											<div className="space-y-1.5">
												<label
													htmlFor="csv-file-input"
													className="text-xs font-semibold text-foreground"
												>
													CSV File *
												</label>
												<Input
													id="csv-file-input"
													type="file"
													accept=".csv,text/csv"
													onChange={handleCsvFileChange}
													className="cursor-pointer"
												/>
												{importFileName && (
													<p className="text-xs text-muted-foreground">
														Selected: <span className="font-medium">{importFileName}</span>
													</p>
												)}
											</div>

											<div className="space-y-1.5">
												<label
													htmlFor="csv-default-password"
													className="text-xs font-semibold text-foreground"
												>
													Default Password (Optional)
												</label>
												<Input
													id="csv-default-password"
													type="text"
													placeholder="Leave blank to auto-generate per client"
													value={importDefaultPassword}
													onChange={(e) =>
														setImportDefaultPassword(e.target.value)
													}
												/>
											</div>

											{importRows.length > 0 && (
												<div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-xs text-emerald-700 dark:text-emerald-400">
													Ready to import{" "}
													<span className="font-semibold">
														{importRows.length}
													</span>{" "}
													client{importRows.length === 1 ? "" : "s"}.
												</div>
											)}

											{importParseErrors.length > 0 && (
												<div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive space-y-1 max-h-28 overflow-y-auto">
													{importParseErrors.map((err) => (
														<p key={err}>{err}</p>
													))}
												</div>
											)}
										</div>

										<DialogFooter>
											<Button
												type="button"
												variant="outline"
												onClick={() => setImportDialogOpen(false)}
											>
												Cancel
											</Button>
											<Button
												type="submit"
												disabled={
													importMutation.isPending || importRows.length === 0
												}
											>
												{importMutation.isPending
													? "Importing..."
													: `Import ${importRows.length || ""} Client${importRows.length === 1 ? "" : "s"}`}
											</Button>
										</DialogFooter>
									</form>
								</DialogContent>
							</Dialog>
						)}

						{isAdmin && (
							<Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
								<DialogTrigger asChild>
									<Button className="shadow-xs">
										<Plus className="mr-2 h-4 w-4" />
										Add Client Details
									</Button>
								</DialogTrigger>
							<DialogContent className="max-w-lg">
								<form onSubmit={handleCreate}>
									<DialogHeader>
										<DialogTitle className="flex items-center gap-2">
											<Building2 className="h-5 w-5 text-primary" />
											New Client Details
										</DialogTitle>
										<DialogDescription>
											Add a client with name, contact number, PAN number, and
											password.
										</DialogDescription>
									</DialogHeader>

									<div className="space-y-4 py-4 max-h-[70vh] overflow-y-auto px-1">
										{/* Name */}
										<div className="space-y-1.5">
											<label
												htmlFor="c-name"
												className="text-xs font-semibold text-foreground flex items-center gap-1"
											>
												<Building2 className="h-3.5 w-3.5 text-muted-foreground" />
												Client Name / Company Name *
											</label>
											<Input
												id="c-name"
												placeholder="e.g. Himalayan Tech Innovations Pvt. Ltd."
												value={name}
												onChange={(e) => setName(e.target.value)}
												required
											/>
										</div>

										{/* Contact Number & PAN Number Grid */}
										<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
											<div className="space-y-1.5">
												<label
													htmlFor="c-contact"
													className="text-xs font-semibold text-foreground flex items-center gap-1"
												>
													<Phone className="h-3.5 w-3.5 text-muted-foreground" />
													Contact Number *
												</label>
												<Input
													id="c-contact"
													placeholder="e.g. +977-9801234567"
													value={contactNumber}
													onChange={(e) => setContactNumber(e.target.value)}
													required
												/>
											</div>

											<div className="space-y-1.5">
												<label
													htmlFor="c-pan"
													className="text-xs font-semibold text-foreground flex items-center gap-1"
												>
													<ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" />
													PAN Number *
												</label>
												<Input
													id="c-pan"
													placeholder="e.g. 601928374"
													value={panNumber}
													onChange={(e) => setPanNumber(e.target.value)}
													required
												/>
											</div>
										</div>

										{/* Password */}
										<div className="space-y-1.5">
											<div className="flex items-center justify-between">
												<label
													htmlFor="c-password"
													className="text-xs font-semibold text-foreground flex items-center gap-1"
												>
													<KeyRound className="h-3.5 w-3.5 text-muted-foreground" />
													Password *
												</label>
												<Button
													type="button"
													variant="ghost"
													size="sm"
													className="h-6 px-2 text-[11px] text-primary hover:text-primary/80"
													onClick={() => setPassword(generateRandomPassword())}
												>
													<RefreshCw className="mr-1 h-3 w-3" />
													Generate
												</Button>
											</div>
											<div className="relative">
												<Input
													id="c-password"
													type={showCreatePassword ? "text" : "password"}
													placeholder="Enter or generate client password"
													value={password}
													onChange={(e) => setPassword(e.target.value)}
													className="pr-10"
													required
												/>
												<Button
													type="button"
													variant="ghost"
													size="sm"
													className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
													onClick={() => setShowCreatePassword((prev) => !prev)}
													title={
														showCreatePassword
															? "Hide password"
															: "Show password"
													}
												>
													{showCreatePassword ? (
														<EyeOff className="h-4 w-4" />
													) : (
														<Eye className="h-4 w-4" />
													)}
												</Button>
											</div>
										</div>

										{/* Optional Email & Address */}
										<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
											<div className="space-y-1.5">
												<label
													htmlFor="c-email"
													className="text-xs font-semibold text-foreground flex items-center gap-1"
												>
													<Mail className="h-3.5 w-3.5 text-muted-foreground" />
													Email (Optional)
												</label>
												<Input
													id="c-email"
													type="email"
													placeholder="client@example.com"
													value={email}
													onChange={(e) => setEmail(e.target.value)}
												/>
											</div>

											<div className="space-y-1.5">
												<label
													htmlFor="c-address"
													className="text-xs font-semibold text-foreground flex items-center gap-1"
												>
													<MapPin className="h-3.5 w-3.5 text-muted-foreground" />
													Address (Optional)
												</label>
												<Input
													id="c-address"
													placeholder="e.g. Kathmandu, Nepal"
													value={address}
													onChange={(e) => setAddress(e.target.value)}
												/>
											</div>
										</div>

										{/* Notes */}
										<div className="space-y-1.5">
											<label
												htmlFor="c-notes"
												className="text-xs font-semibold text-foreground"
											>
												Notes & Remarks (Optional)
											</label>
											<Textarea
												id="c-notes"
												placeholder="Account terms, primary point of contact, or special instructions..."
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
										<Button type="submit" disabled={createMutation.isPending}>
											{createMutation.isPending
												? "Adding..."
												: "Save Client Details"}
										</Button>
									</DialogFooter>
								</form>
							</DialogContent>
						</Dialog>
						)}
					</div>
				</div>

				{/* Quick Metric Cards */}
				<div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
					<Card>
						<CardHeader className="p-4 pb-2">
							<CardDescription className="text-xs">
								Total Clients
							</CardDescription>
							<CardTitle className="text-2xl font-bold flex items-center justify-between">
								<span>{clients?.length || 0}</span>
								<Building2 className="h-5 w-5 text-muted-foreground/60" />
							</CardTitle>
						</CardHeader>
						<CardContent className="p-4 pt-0 text-[11px] text-muted-foreground">
							Active client profiles
						</CardContent>
					</Card>

					<Card>
						<CardHeader className="p-4 pb-2">
							<CardDescription className="text-xs">
								PAN Registered
							</CardDescription>
							<CardTitle className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 flex items-center justify-between">
								<span>{clients?.filter((c) => !!c.panNumber).length || 0}</span>
								<ShieldCheck className="h-5 w-5 text-emerald-600/60 dark:text-emerald-400/60" />
							</CardTitle>
						</CardHeader>
						<CardContent className="p-4 pt-0 text-[11px] text-muted-foreground">
							Verified tax identifiers
						</CardContent>
					</Card>

					<Card>
						<CardHeader className="p-4 pb-2">
							<CardDescription className="text-xs">
								Contact Numbers
							</CardDescription>
							<CardTitle className="text-2xl font-bold text-sky-600 dark:text-sky-400 flex items-center justify-between">
								<span>
									{clients?.filter((c) => !!c.contactNumber).length || 0}
								</span>
								<Phone className="h-5 w-5 text-sky-600/60 dark:text-sky-400/60" />
							</CardTitle>
						</CardHeader>
						<CardContent className="p-4 pt-0 text-[11px] text-muted-foreground">
							Direct phone contacts
						</CardContent>
					</Card>

					<Card>
						<CardHeader className="p-4 pb-2">
							<CardDescription className="text-xs">
								Protected Passwords
							</CardDescription>
							<CardTitle className="text-2xl font-bold text-violet-600 dark:text-violet-400 flex items-center justify-between">
								<span>{clients?.filter((c) => !!c.password).length || 0}</span>
								<KeyRound className="h-5 w-5 text-violet-600/60 dark:text-violet-400/60" />
							</CardTitle>
						</CardHeader>
						<CardContent className="p-4 pt-0 text-[11px] text-muted-foreground">
							Client portal credentials
						</CardContent>
					</Card>
				</div>

				{/* Search & Filter Bar */}
				<div className="flex flex-col sm:flex-row items-center justify-between gap-3">
					<div className="relative w-full sm:w-80">
						<Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
						<Input
							placeholder="Search by client name, PAN, phone..."
							value={searchQuery}
							onChange={(e) => setSearchQuery(e.target.value)}
							className="pl-9 h-9 text-xs"
						/>
					</div>

					<div className="flex items-center gap-2 self-end sm:self-auto text-xs text-muted-foreground">
						<span>
							Showing <strong>{filteredClients.length}</strong> of{" "}
							{clients?.length || 0} clients
						</span>
					</div>
				</div>

				{/* Client Numbered List */}
				{isLoading ? (
					<Card className="p-4 space-y-3">
						<Skeleton className="h-12 w-full" />
						<Skeleton className="h-12 w-full" />
						<Skeleton className="h-12 w-full" />
					</Card>
				) : filteredClients.length === 0 ? (
					<Card className="p-12 text-center">
						<ContactRound className="mx-auto h-10 w-10 text-muted-foreground/60" />
						<h3 className="mt-4 text-base font-semibold text-foreground">
							{searchQuery ? "No matching clients found" : "No clients added yet"}
						</h3>
						<p className="mt-1 text-sm text-muted-foreground max-w-sm mx-auto">
							{searchQuery
								? "Try adjusting your search query to find client details."
								: "Add your first client to record contact numbers, PAN numbers, and access passwords."}
						</p>
						{!searchQuery && isAdmin && (
							<Button
								onClick={() => setCreateDialogOpen(true)}
								className="mt-5"
								size="sm"
							>
								<Plus className="mr-1.5 h-4 w-4" />
								Add First Client
							</Button>
						)}
					</Card>
				) : (
					<Card className="overflow-hidden">
						<div className="divide-y divide-border">
							{filteredClients.map((client, index) => (
								<div
									key={client.id}
									className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5 hover:bg-muted/30 transition-colors"
								>
									<Link
										href={`/clients/${client.id}`}
										className="flex items-center gap-3.5 min-w-0 flex-1 group"
									>
										<span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
											{index + 1}
										</span>
										<span className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors truncate">
											{client.name}
										</span>
									</Link>

									<div className="flex items-center gap-1 shrink-0">
										{isAdmin && (
											<>
												<Button
													variant="ghost"
													size="icon"
													className="h-8 w-8 text-muted-foreground hover:text-foreground"
													onClick={() => openEditModal(client)}
													title="Edit Client"
												>
													<Edit3 className="h-3.5 w-3.5" />
												</Button>
												<Button
													variant="ghost"
													size="icon"
													className="h-8 w-8 text-muted-foreground hover:text-destructive"
													onClick={() => openDeleteModal(client)}
													title="Delete Client"
												>
													<Trash2 className="h-3.5 w-3.5" />
												</Button>
											</>
										)}
										<Button
											asChild
											variant="ghost"
											size="icon"
											className="h-8 w-8 text-muted-foreground hover:text-primary"
											title="View Full Details"
										>
											<Link href={`/clients/${client.id}`}>
												<ChevronRight className="h-4 w-4" />
											</Link>
										</Button>
									</div>
								</div>
							))}
						</div>
					</Card>
				)}

				{/* Edit Client Dialog */}
				<Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
					<DialogContent className="max-w-lg">
						<form onSubmit={handleUpdate}>
							<DialogHeader>
								<DialogTitle className="flex items-center gap-2">
									<Edit3 className="h-5 w-5 text-primary" />
									Edit Client Details
								</DialogTitle>
								<DialogDescription>
									Update information and credentials for {selectedClient?.name}.
								</DialogDescription>
							</DialogHeader>

							<div className="space-y-4 py-4 max-h-[70vh] overflow-y-auto px-1">
								{/* Name */}
								<div className="space-y-1.5">
									<label
										htmlFor="edit-name"
										className="text-xs font-semibold text-foreground flex items-center gap-1"
									>
										<Building2 className="h-3.5 w-3.5 text-muted-foreground" />
										Client Name / Company Name *
									</label>
									<Input
										id="edit-name"
										value={editName}
										onChange={(e) => setEditName(e.target.value)}
										required
									/>
								</div>

								{/* Contact & PAN */}
								<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
									<div className="space-y-1.5">
										<label
											htmlFor="edit-contact"
											className="text-xs font-semibold text-foreground flex items-center gap-1"
										>
											<Phone className="h-3.5 w-3.5 text-muted-foreground" />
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
											className="text-xs font-semibold text-foreground flex items-center gap-1"
										>
											<ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" />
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

								{/* Password */}
								<div className="space-y-1.5">
									<div className="flex items-center justify-between">
										<label
											htmlFor="edit-password"
											className="text-xs font-semibold text-foreground flex items-center gap-1"
										>
											<KeyRound className="h-3.5 w-3.5 text-muted-foreground" />
											Password *
										</label>
										<Button
											type="button"
											variant="ghost"
											size="sm"
											className="h-6 px-2 text-[11px] text-primary hover:text-primary/80"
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
											className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
											onClick={() => setShowEditPassword((prev) => !prev)}
											title={
												showEditPassword ? "Hide password" : "Show password"
											}
										>
											{showEditPassword ? (
												<EyeOff className="h-4 w-4" />
											) : (
												<Eye className="h-4 w-4" />
											)}
										</Button>
									</div>
								</div>

								{/* Optional Email & Address */}
								<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
									<div className="space-y-1.5">
										<label
											htmlFor="edit-email"
											className="text-xs font-semibold text-foreground flex items-center gap-1"
										>
											<Mail className="h-3.5 w-3.5 text-muted-foreground" />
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
											className="text-xs font-semibold text-foreground flex items-center gap-1"
										>
											<MapPin className="h-3.5 w-3.5 text-muted-foreground" />
											Address (Optional)
										</label>
										<Input
											id="edit-address"
											value={editAddress}
											onChange={(e) => setEditAddress(e.target.value)}
										/>
									</div>
								</div>

								{/* Notes */}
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
								<strong>{selectedClient?.name}</strong>? This action cannot be
								undone.
							</DialogDescription>
						</DialogHeader>

						<div className="py-2 text-xs text-muted-foreground">
							<p>
								All recorded contact numbers, PAN numbers, and stored credentials
								for this client will be permanently purged.
							</p>
						</div>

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
								onClick={handleDelete}
								disabled={deleteMutation.isPending}
							>
								{deleteMutation.isPending ? "Deleting..." : "Yes, Delete Client"}
							</Button>
						</DialogFooter>
					</DialogContent>
				</Dialog>
			</div>
		</AppShell>
	);
}


"use client";

import {
	Activity,
	ArrowLeftRight,
	CheckSquare,
	ContactRound,
	CreditCard,
	FolderKanban,
	LayoutDashboard,
	Settings,
	User,
	Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { useCurrentUser } from "@/lib/hooks/use-current-user";
import { cn } from "@/lib/utils";

interface SidebarProps {
	className?: string;
	pendingTransfersCount?: number;
	unreadNotificationsCount?: number;
	onClose?: () => void;
}

export const Sidebar = ({
	className,
	pendingTransfersCount = 0,
	unreadNotificationsCount = 0,
	onClose,
}: SidebarProps) => {
	const pathname = usePathname();
	const { role, isMember, isAdmin, workspace } = useCurrentUser();
	const appName = workspace?.appName || "TeamFlow";
	const workspaceName = workspace?.name || "TeamFlow Studio";
	const logoUrl = workspace?.logoUrl || null;

	const adminNavigation = [
		{ name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
		{
			name: "Tasks",
			href: "/tasks",
			icon: CheckSquare,
			badge: pendingTransfersCount > 0 ? pendingTransfersCount : null,
		},
		{ name: "Kanban Board", href: "/tasks/board", icon: FolderKanban },
		{ name: "Client Details", href: "/clients", icon: ContactRound },
		{ name: "Payments", href: "/payments", icon: CreditCard },
		{ name: "Team Members", href: "/members", icon: Users },
		{ name: "Activities", href: "/activities", icon: Activity },
		{ name: "Settings", href: "/settings", icon: Settings },
	];

	const memberNavigation = [
		{ name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
		{
			name: "My Tasks",
			href: "/tasks",
			icon: CheckSquare,
			badge: pendingTransfersCount > 0 ? pendingTransfersCount : null,
		},
		{ name: "Client Details", href: "/clients", icon: ContactRound },
		{ name: "Activities", href: "/activities", icon: Activity },
		{ name: "My Account", href: "/settings/account", icon: User },
	];

	const navigation = isMember ? memberNavigation : adminNavigation;

	return (
		<aside
			className={cn(
				"flex h-full w-64 flex-col border-r border-border bg-card/60 backdrop-blur-md",
				className,
			)}
		>
			{/* Brand Header */}
			<div className="flex h-16 items-center gap-3 border-b border-border px-6">
				<div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm font-bold text-lg overflow-hidden shrink-0">
					{logoUrl ? (
						<img
							src={logoUrl}
							alt={appName}
							className="h-full w-full object-cover"
						/>
					) : (
						appName.slice(0, 2).toUpperCase()
					)}
				</div>
				<div className="min-w-0">
					<h2 className="text-base font-semibold tracking-tight text-foreground truncate">
						{appName}
					</h2>
					<p className="text-xs text-muted-foreground">
						{isAdmin ? "Workspace Admin" : "Team Member"}
					</p>
				</div>
			</div>

			{/* Nav Links */}
			<nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
				{navigation.map((item) => {
					const isActive =
						pathname === item.href ||
						(item.href !== "/dashboard" &&
							item.href !== "/tasks" &&
							pathname.startsWith(item.href)) ||
						(item.href === "/tasks" && pathname === "/tasks");

					return (
						<Link
							key={item.name}
							href={item.href}
							onClick={onClose}
							className={cn(
								"group flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
								isActive
									? "bg-primary text-primary-foreground shadow-xs font-semibold"
									: "text-muted-foreground hover:bg-accent hover:text-foreground",
							)}
						>
							<div className="flex items-center gap-3">
								<item.icon
									className={cn(
										"h-4 w-4 shrink-0 transition-transform group-hover:scale-105",
										isActive
											? "text-primary-foreground"
											: "text-muted-foreground group-hover:text-foreground",
									)}
								/>
								<span>{item.name}</span>
							</div>

							{item.badge ? (
								<Badge
									variant={isActive ? "secondary" : "default"}
									className="ml-auto px-1.5 py-0 text-[10px] h-5"
								>
									{item.badge}
								</Badge>
							) : null}
						</Link>
					);
				})}
			</nav>

			{/* Workspace footer pill */}
			<div className="border-t border-border p-4 space-y-2">
				<div className="rounded-lg border border-border bg-background/50 p-3">
					<div className="flex items-center justify-between">
						<div>
							<p className="text-xs font-semibold text-foreground">
								{workspaceName}
							</p>
							<p className="text-[11px] text-muted-foreground capitalize">
								Role: {role}
							</p>
						</div>
						<Badge
							variant={isAdmin ? "default" : "secondary"}
							className="text-[10px] capitalize"
						>
							{role}
						</Badge>
					</div>
				</div>

				{isMember && (
					<button
						type="button"
						onClick={async () => {
							await fetch("/api/auth/switch", {
								method: "POST",
								headers: { "Content-Type": "application/json" },
								body: JSON.stringify({ userId: "usr-admin" }),
							});
							window.location.reload();
						}}
						className="w-full flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground transition-colors cursor-pointer border border-border/50"
					>
						<ArrowLeftRight className="h-3.5 w-3.5 text-primary" />
						<span>Switch to Admin</span>
					</button>
				)}
			</div>
		</aside>
	);
};

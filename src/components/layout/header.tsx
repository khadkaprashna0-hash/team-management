"use client";

import {
	ArrowLeftRight,
	Bell,
	Check,
	CheckSquare,
	ChevronDown,
	Laptop,
	LogOut,
	Menu,
	Moon,
	Sun,
	User,
} from "lucide-react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { useState } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { useCurrentUser } from "@/lib/hooks/use-current-user";

interface HeaderProps {
	onMenuToggle?: () => void;
	user?: {
		name: string;
		email: string;
		role: string;
	};
}

export const Header = ({ onMenuToggle, user: propUser }: HeaderProps) => {
	const { setTheme, theme } = useTheme();
	const [unreadCount] = useState(0);
	const { user: sessionUser, workspace, isAdmin, isMember } = useCurrentUser();

	const activeUser = {
		name: sessionUser?.fullName || (isMember ? "Member" : "Admin"),
		email:
			sessionUser?.email ||
			(isMember ? "member@teamflow.io" : "master@taxcare.com.np"),
		role: isAdmin ? "Workspace Admin" : "Team Member",
		id: sessionUser?.id || (isMember ? "usr-member" : "usr-admin"),
	};

	const user = propUser || activeUser;

	return (
		<header className="sticky top-0 z-40 flex h-16 w-full items-center justify-between border-b border-border bg-background/80 px-4 sm:px-6 backdrop-blur-md">
			{/* Left: Mobile hamburger & breadcrumbs */}
			<div className="flex items-center gap-3">
				<Button
					variant="ghost"
					size="icon"
					className="md:hidden"
					onClick={onMenuToggle}
					aria-label="Toggle Navigation"
				>
					<Menu className="h-5 w-5" />
				</Button>

				<div className="hidden sm:flex items-center gap-2 text-sm text-muted-foreground">
					<span className="font-medium text-foreground">Workspace</span>
					<span>/</span>
					<span className="text-foreground font-semibold">
						{workspace?.name || "TeamFlow Studio"}
					</span>
				</div>
			</div>

			{/* Right: Actions */}
			<div className="flex items-center gap-2 sm:gap-3">
				{/* Notifications Dropdown */}
				<DropdownMenu>
					<DropdownMenuTrigger asChild>
						<Button
							variant="ghost"
							size="icon"
							className="relative cursor-pointer"
							aria-label="Notifications"
						>
							<Bell className="h-5 w-5" />
							{unreadCount > 0 ? (
								<span className="absolute top-2 right-2 flex h-2 w-2 rounded-full bg-primary ring-2 ring-background" />
							) : null}
						</Button>
					</DropdownMenuTrigger>
					<DropdownMenuContent align="end" className="w-80 p-2">
						<div className="flex items-center justify-between px-2 py-1.5">
							<span className="font-semibold text-sm">Notifications</span>
							<Badge variant="secondary" className="text-xs">
								{unreadCount} new
							</Badge>
						</div>
						<DropdownMenuSeparator />
						<div className="space-y-1 py-1">
							<Link
								href="/tasks/transfers"
								className="block rounded-lg p-2.5 hover:bg-accent transition-colors"
							>
								<div className="flex items-start gap-2.5">
									<div className="rounded-full bg-primary/10 p-1.5 text-primary">
										<CheckSquare className="h-4 w-4" />
									</div>
									<div className="flex-1 space-y-0.5">
										<p className="text-xs font-medium text-foreground">
											Task Handover Request
										</p>
										<p className="text-[11px] text-muted-foreground line-clamp-2">
											Elena Rostova requested to transfer "Design Responsive
											Product Grid" to David Kim.
										</p>
										<p className="text-[10px] text-muted-foreground/80">
											10m ago
										</p>
									</div>
								</div>
							</Link>
						</div>
						<DropdownMenuSeparator />
						<DropdownMenuItem asChild className="justify-center text-xs">
							<Link href="/notifications">View all notifications</Link>
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>

				{/* Theme Toggle */}
				<DropdownMenu>
					<DropdownMenuTrigger asChild>
						<Button
							variant="ghost"
							size="icon"
							aria-label="Toggle theme"
							className="cursor-pointer"
						>
							<Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
							<Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
						</Button>
					</DropdownMenuTrigger>
					<DropdownMenuContent align="end">
						<DropdownMenuItem onClick={() => setTheme("light")}>
							<Sun className="mr-2 h-4 w-4" />
							<span>Light</span>
							{theme === "light" && <Check className="ml-auto h-4 w-4" />}
						</DropdownMenuItem>
						<DropdownMenuItem onClick={() => setTheme("dark")}>
							<Moon className="mr-2 h-4 w-4" />
							<span>Dark</span>
							{theme === "dark" && <Check className="ml-auto h-4 w-4" />}
						</DropdownMenuItem>
						<DropdownMenuItem onClick={() => setTheme("system")}>
							<Laptop className="mr-2 h-4 w-4" />
							<span>System</span>
							{theme === "system" && <Check className="ml-auto h-4 w-4" />}
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>

				{/* User Profile Dropdown */}
				<DropdownMenu>
					<DropdownMenuTrigger asChild>
						<Button
							variant="ghost"
							className="flex items-center gap-2 pl-2 pr-1 sm:pr-2.5 h-10 rounded-full sm:rounded-lg"
						>
							<Avatar className="h-7 w-7">
								<AvatarFallback className="bg-primary/10 text-primary font-semibold text-xs">
									{user.name
										.split(" ")
										.map((n) => n[0])
										.join("")}
								</AvatarFallback>
							</Avatar>
							<div className="hidden sm:flex flex-col text-left">
								<span className="text-xs font-semibold leading-tight text-foreground">
									{user.name}
								</span>
								<span className="text-[10px] text-muted-foreground">
									{user.role}
								</span>
							</div>
							<ChevronDown className="hidden sm:inline h-3.5 w-3.5 text-muted-foreground opacity-60" />
						</Button>
					</DropdownMenuTrigger>
					<DropdownMenuContent align="end" className="w-56">
						<DropdownMenuLabel>
							<div className="flex flex-col space-y-1">
								<p className="text-sm font-semibold">{user.name}</p>
								<p className="text-xs text-muted-foreground truncate">
									{user.email}
								</p>
							</div>
						</DropdownMenuLabel>
						<DropdownMenuSeparator />
						<DropdownMenuItem asChild>
							<Link href="/settings/account">
								<User className="mr-2 h-4 w-4" />
								Account Profile
							</Link>
						</DropdownMenuItem>
						{isAdmin && (
							<DropdownMenuItem asChild>
								<Link href="/settings/workspace">
									<CheckSquare className="mr-2 h-4 w-4" />
									Workspace Settings
								</Link>
							</DropdownMenuItem>
						)}
						{isMember && (
							<>
								<DropdownMenuSeparator />
								<DropdownMenuLabel className="text-[11px] font-normal text-muted-foreground uppercase tracking-wider">
									Switch Persona
								</DropdownMenuLabel>
								<DropdownMenuItem
									onClick={async () => {
										await fetch("/api/auth/switch", {
											method: "POST",
											headers: { "Content-Type": "application/json" },
											body: JSON.stringify({ userId: "usr-admin" }),
										});
										window.location.reload();
									}}
									className="cursor-pointer"
								>
									<ArrowLeftRight className="mr-2 h-4 w-4 text-primary" />
									<span>Switch to Admin</span>
								</DropdownMenuItem>
							</>
						)}
						<DropdownMenuSeparator />
						<DropdownMenuItem
							onClick={async () => {
								await fetch("/api/auth/presence", {
									method: "POST",
									headers: { "Content-Type": "application/json" },
									body: JSON.stringify({ action: "logout" }),
								}).catch(() => {});
								window.location.href = "/login";
							}}
							className="text-destructive focus:text-destructive cursor-pointer"
						>
							<LogOut className="mr-2 h-4 w-4" />
							Log out
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
			</div>
		</header>
	);
};

"use client";

import { Suspense, useEffect, useState } from "react";
import { Header } from "@/components/layout/header";
import { Sidebar } from "@/components/layout/sidebar";

interface AppShellProps {
	children: React.ReactNode;
}

export const AppShell = ({ children }: AppShellProps) => {
	const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

	useEffect(() => {
		const ping = () => {
			fetch("/api/auth/presence", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ action: "heartbeat" }),
			}).catch(() => {});
		};
		const interval = setInterval(ping, 30_000);
		return () => clearInterval(interval);
	}, []);

	return (
		<div className="flex min-h-screen bg-background">
			{/* Desktop Sidebar */}
			<div className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 z-30">
				<Suspense
					fallback={
						<div className="h-full w-64 border-r border-border bg-card/60" />
					}
				>
					<Sidebar />
				</Suspense>
			</div>

			{/* Mobile Sidebar Overlay */}
			{mobileSidebarOpen && (
				<div className="fixed inset-0 z-50 flex md:hidden">
					<button
						type="button"
						aria-label="Close navigation overlay"
						className="fixed inset-0 bg-black/50 backdrop-blur-xs cursor-default"
						onClick={() => setMobileSidebarOpen(false)}
					/>
					<div className="relative z-50 flex w-64 max-w-xs flex-1 flex-col h-full bg-card shadow-xl">
						<Suspense
							fallback={
								<div className="h-full w-64 border-r border-border bg-card/60" />
							}
						>
							<Sidebar onClose={() => setMobileSidebarOpen(false)} />
						</Suspense>
					</div>
				</div>
			)}

			{/* Main Layout Area */}
			<div className="flex flex-1 flex-col md:pl-64">
				<Header onMenuToggle={() => setMobileSidebarOpen(true)} />
				<main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
					{children}
				</main>
			</div>
		</div>
	);
};

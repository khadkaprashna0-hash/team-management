"use client";

import { ArrowLeft, Mail } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function ForgotPasswordPage() {
	const [email, setEmail] = useState("");
	const [submitted, setSubmitted] = useState(false);

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		if (!email) {
			toast.error("Please enter your email.");
			return;
		}
		setSubmitted(true);
		toast.success("Password reset instructions sent to your email.");
	};

	return (
		<div className="flex min-h-screen items-center justify-center bg-muted/30 px-4 py-12">
			<div className="w-full max-w-md space-y-6">
				<Card className="border-border shadow-lg">
					<CardHeader>
						<CardTitle>Reset Password</CardTitle>
						<CardDescription>
							{submitted
								? "Check your inbox for a recovery link."
								: "Enter your registered email address to receive reset instructions."}
						</CardDescription>
					</CardHeader>
					{submitted ? (
						<CardFooter>
							<Button asChild className="w-full">
								<Link href="/login">Return to Sign In</Link>
							</Button>
						</CardFooter>
					) : (
						<form onSubmit={handleSubmit}>
							<CardContent className="space-y-4">
								<div className="space-y-2">
									<label
										htmlFor="email"
										className="text-xs font-semibold text-foreground"
									>
										Email Address
									</label>
									<div className="relative">
										<Mail className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
										<Input
											id="email"
											type="email"
											value={email}
											onChange={(e) => setEmail(e.target.value)}
											className="pl-9"
											required
										/>
									</div>
								</div>
							</CardContent>
							<CardFooter className="flex flex-col space-y-3">
								<Button type="submit" className="w-full">
									Send Reset Instructions
								</Button>
								<Link
									href="/login"
									className="flex items-center text-xs text-muted-foreground hover:text-foreground"
								>
									<ArrowLeft className="mr-1 h-3.5 w-3.5" />
									Back to login
								</Link>
							</CardFooter>
						</form>
					)}
				</Card>
			</div>
		</div>
	);
}

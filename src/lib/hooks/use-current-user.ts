"use client";

import { useQuery } from "@tanstack/react-query";
import type {
	UserProfile,
	Workspace,
	WorkspaceMember,
	WorkspaceRole,
} from "@/types";

export interface CurrentUserResponse {
	user: UserProfile;
	workspace: Workspace;
	membership: WorkspaceMember;
	role: WorkspaceRole;
	isAdmin: boolean;
	isMember: boolean;
}

export const useCurrentUser = () => {
	const query = useQuery<CurrentUserResponse>({
		queryKey: ["current-user"],
		queryFn: async () => {
			const res = await fetch("/api/auth/me");
			if (!res.ok) throw new Error("Failed to load user session");
			return res.json();
		},
		staleTime: 60 * 1000,
	});

	return {
		...query,
		user: query.data?.user,
		workspace: query.data?.workspace,
		membership: query.data?.membership,
		role: query.data?.role || "member",
		isAdmin: query.data?.isAdmin ?? false,
		isMember: query.data?.isMember ?? true,
	};
};

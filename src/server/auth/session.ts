import { cookies } from "next/headers";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { userRepository, workspaceRepository } from "@/server/repositories";
import type { UserProfile, Workspace } from "@/types";

export interface SessionContext {
	user: UserProfile;
	workspace: Workspace;
}

export const getSessionContext = async (
	requestedWorkspaceId?: string,
): Promise<SessionContext> => {
	let userId = "usr-admin"; // Default fallback user for dev/testing (Admin account)

	try {
		const cookieStore = await cookies();
		const activeUserCookie = cookieStore.get("teamflow_active_user")?.value;
		if (
			activeUserCookie &&
			(activeUserCookie === "usr-admin" || activeUserCookie === "usr-member")
		) {
			userId = activeUserCookie;
		}
	} catch {
		// Serverless or unconfigured environment fallback
	}

	try {
		const supabase = await createServerSupabaseClient();
		const {
			data: { user: authUser },
		} = await supabase.auth.getUser();

		if (authUser?.id) {
			const existingProfile = await userRepository.getById(authUser.id);
			if (existingProfile) {
				userId = existingProfile.id;
			} else {
				const newProfile = await userRepository.upsertProfile({
					id: authUser.id,
					email: authUser.email || "user@example.com",
					fullName:
						authUser.user_metadata?.full_name ||
						authUser.email?.split("@")[0] ||
						"User",
				});
				userId = newProfile.id;
			}
		}
	} catch {
		// Serverless or unconfigured Supabase environment fallback
		if (userId !== "usr-member") {
			userId = "usr-admin";
		}
	}

	const user =
		(await userRepository.getById(userId)) ||
		(await userRepository.getById("usr-admin"));
	if (!user) {
		throw new Error("Unable to resolve session user profile.");
	}

	const workspaces = await workspaceRepository.listForUser(userId);
	let workspace: Workspace | null = null;

	if (requestedWorkspaceId) {
		workspace = workspaces.find((w) => w.id === requestedWorkspaceId) || null;
	}
	if (!workspace && workspaces.length > 0) {
		workspace = workspaces[0];
	}
	if (!workspace) {
		// Provision default workspace for the user
		workspace = await workspaceRepository.create({
			name: `${user.fullName}'s Workspace`,
			slug: `workspace-${user.id.slice(0, 8)}`,
			createdBy: user.id,
		});
	}

	return { user, workspace };
};

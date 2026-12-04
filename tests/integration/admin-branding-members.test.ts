import { describe, expect, it } from "vitest";
import { userRepository } from "@/server/repositories";
import { workspaceService } from "@/server/services";

describe("Admin Branding & Member Management", () => {
	const adminId = "usr-admin";
	const memberId = "usr-member";
	const workspaceId = "ws-teamflow-core";

	it("allows admin to update app name, workspace name, and logoUrl", async () => {
		const updated = await workspaceService.updateWorkspace(
			adminId,
			workspaceId,
			{
				appName: "TaxCare Pro",
				name: "TaxCare Associates",
				logoUrl: "data:image/png;base64,iVBORw0KGgo=",
			},
		);

		expect(updated.appName).toBe("TaxCare Pro");
		expect(updated.name).toBe("TaxCare Associates");
		expect(updated.logoUrl).toBe("data:image/png;base64,iVBORw0KGgo=");
	});

	it("blocks standard members from updating workspace branding", async () => {
		await expect(
			workspaceService.updateWorkspace(memberId, workspaceId, {
				name: "Hacked Workspace",
			}),
		).rejects.toThrow("Forbidden");
	});

	it("allows admin to edit team member profile details and role", async () => {
		const updated = await workspaceService.updateMemberDetails(
			adminId,
			workspaceId,
			memberId,
			{
				fullName: "Updated Member",
				email: "updated.member@teamflow.io",
				jobTitle: "Senior Associate",
				phoneNumber: "+977-9811112222",
				role: "admin",
			},
		);

		expect(updated.role).toBe("admin");
		expect(updated.user?.fullName).toBe("Updated Member");
		expect(updated.user?.email).toBe("updated.member@teamflow.io");
		expect(updated.user?.jobTitle).toBe("Senior Associate");
		expect(updated.user?.phoneNumber).toBe("+977-9811112222");

		// Restore member role so other RBAC tests stay unaffected
		await workspaceService.updateMemberDetails(
			adminId,
			workspaceId,
			memberId,
			{
				fullName: "Member",
				email: "member@teamflow.io",
				jobTitle: "Team Member",
				phoneNumber: null,
				role: "member",
			},
		);
	});

	it("defaults invited member email to firstname@taxcare.com.np when email is omitted", async () => {
		const invited = await workspaceService.inviteMember(
			adminId,
			workspaceId,
			"",
			"member",
			"Aarav Sharma",
		);
		expect(invited.user?.email).toBe("aarav@taxcare.com.np");
		expect(invited.user?.fullName).toBe("Aarav Sharma");
	});

	it("records login, heartbeat, and logout presence timestamps for team members", async () => {
		const loggedIn = await userRepository.recordPresence(memberId, "login");
		expect(loggedIn?.isOnline).toBe(true);
		expect(loggedIn?.lastLoginAt).toBeTruthy();
		expect(loggedIn?.lastActiveAt).toBeTruthy();

		const loggedOut = await userRepository.recordPresence(memberId, "logout");
		expect(loggedOut?.isOnline).toBe(false);
		expect(loggedOut?.lastLogoutAt).toBeTruthy();
	});

	it("allows admin to remove an invited team member but blocks removing owner or self", async () => {
		const invited = await workspaceService.inviteMember(
			adminId,
			workspaceId,
			"",
			"member",
			"Temp Member",
		);
		const removed = await workspaceService.removeMember(
			adminId,
			workspaceId,
			invited.userId,
		);
		expect(removed).toBe(true);

		const membersAfter = await workspaceService.listMembers(
			adminId,
			workspaceId,
		);
		expect(membersAfter.some((m) => m.userId === invited.userId)).toBe(false);

		await expect(
			workspaceService.removeMember(adminId, workspaceId, adminId),
		).rejects.toThrow("Cannot remove yourself");

		await expect(
			workspaceService.removeMember(memberId, workspaceId, adminId),
		).rejects.toThrow("Forbidden");
	});

	it("prevents modifying master admin details", async () => {
		await expect(
			workspaceService.updateMemberDetails(adminId, workspaceId, adminId, {
				fullName: "Changed Name",
				email: "changed@taxcare.com.np",
			}),
		).rejects.toThrow("Master admin details cannot be modified.");
	});

	it("prevents adding another owner or assigning owner role", async () => {
		await expect(
			workspaceService.inviteMember(
				adminId,
				workspaceId,
				"second@taxcare.com.np",
				"owner",
				"Second Owner",
			),
		).rejects.toThrow("Cannot add another owner");

		await expect(
			workspaceService.updateMemberDetails(adminId, workspaceId, memberId, {
				role: "owner",
			}),
		).rejects.toThrow("Cannot assign owner role");
	});
});

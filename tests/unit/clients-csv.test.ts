import { describe, expect, it } from "vitest";
import { buildClientsCsv, parseClientsCsv } from "@/lib/utils";
import type { Client } from "@/types";

describe("buildClientsCsv", () => {
	it("exports client details in Excel-compatible CSV format without passwords", () => {
		const sampleClients: Client[] = [
			{
				id: "client-1",
				workspaceId: "ws-1",
				name: 'Acme, "Corp"',
				contactNumber: "+977-9800000001",
				panNumber: "123456789",
				password: "SuperSecretPassword#123",
				email: "contact@acme.test",
				address: "Kathmandu\nNepal",
				notes: "VIP client",
				createdBy: "usr-admin",
				createdAt: "2026-12-03T10:00:00.000Z",
				updatedAt: "2026-12-03T10:00:00.000Z",
			},
			{
				id: "client-2",
				workspaceId: "ws-1",
				name: "Simple Client",
				contactNumber: "9811111111",
				panNumber: "987654321",
				password: "AnotherSecretPassword!",
				email: null,
				address: null,
				notes: null,
				createdBy: "usr-admin",
				createdAt: "2026-12-04T10:00:00.000Z",
				updatedAt: "2026-12-04T10:00:00.000Z",
			},
		];

		const csv = buildClientsCsv(sampleClients);

		// UTF-8 BOM for Excel
		expect(csv.startsWith("\uFEFF")).toBe(true);

		// Header row includes all non-sensitive fields and excludes Password
		const [headerLine] = csv.slice(1).split("\r\n");
		expect(headerLine).toBe(
			"Name,PAN Number,Contact Number,Email,Address,Notes,Created At",
		);
		expect(csv).not.toContain("Password");
		expect(csv).not.toContain("SuperSecretPassword#123");
		expect(csv).not.toContain("AnotherSecretPassword!");

		// Properly escapes quotes and newlines
		expect(csv).toContain('"Acme, ""Corp"""');
		expect(csv).toContain('"Kathmandu\nNepal"');
		expect(csv).toContain("Simple Client");

		// Round-trip parseClientsCsv on exported CSV
		const parsed = parseClientsCsv(csv);
		expect(parsed.errors).toEqual([]);
		expect(parsed.rows).toHaveLength(2);
		expect(parsed.rows[0]).toEqual({
			name: 'Acme, "Corp"',
			panNumber: "123456789",
			contactNumber: "+977-9800000001",
			email: "contact@acme.test",
			address: "Kathmandu\nNepal",
			notes: "VIP client",
		});
	});

	it("parses custom CSV headers and reports missing required fields", () => {
		const rawCsv = [
			"Client Name,PAN,Phone,Password",
			"New Client,555666777,9800000099,Pass#123",
			",111222333,9800000000,Pass#456",
		].join("\n");

		const parsed = parseClientsCsv(rawCsv);
		expect(parsed.rows).toEqual([
			{
				name: "New Client",
				panNumber: "555666777",
				contactNumber: "9800000099",
				password: "Pass#123",
				email: null,
				address: null,
				notes: null,
			},
		]);
		expect(parsed.errors).toEqual([
			"Row 3: Missing required Name, PAN Number, or Contact Number.",
		]);
	});
});

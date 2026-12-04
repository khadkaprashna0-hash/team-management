import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Client } from "@/types";

export const cn = (...inputs: ClassValue[]) => {
	return twMerge(clsx(inputs));
};

const escapeCsvField = (value: string | null | undefined): string => {
	const raw = value ?? "";
	return `"${String(raw).replace(/"/g, '""')}"`;
};

/**
 * Builds an Excel-compatible UTF-8 CSV string of client details,
 * intentionally excluding sensitive password fields.
 */
export const buildClientsCsv = (clients: Client[]): string => {
	const headers = [
		"Name",
		"PAN Number",
		"Contact Number",
		"Email",
		"Address",
		"Notes",
		"Created At",
	];

	const rows = clients.map((c) => [
		escapeCsvField(c.name),
		escapeCsvField(c.panNumber),
		escapeCsvField(c.contactNumber),
		escapeCsvField(c.email),
		escapeCsvField(c.address),
		escapeCsvField(c.notes),
		escapeCsvField(
			c.createdAt ? new Date(c.createdAt).toLocaleDateString() : "",
		),
	]);

	return `\uFEFF${[headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n")}`;
};

export interface ParsedClientCsvRow {
	name: string;
	panNumber: string;
	contactNumber: string;
	password?: string;
	email?: string | null;
	address?: string | null;
	notes?: string | null;
}

const parseCsvMatrix = (text: string): string[][] => {
	const cleaned = text.replace(/^\uFEFF/, "");
	const rows: string[][] = [];
	let currentRow: string[] = [];
	let currentField = "";
	let inQuotes = false;

	for (let i = 0; i < cleaned.length; i++) {
		const ch = cleaned[i];
		const next = cleaned[i + 1];

		if (inQuotes) {
			if (ch === '"' && next === '"') {
				currentField += '"';
				i++;
			} else if (ch === '"') {
				inQuotes = false;
			} else {
				currentField += ch;
			}
		} else if (ch === '"') {
			inQuotes = true;
		} else if (ch === ",") {
			currentRow.push(currentField);
			currentField = "";
		} else if (ch === "\r" && next === "\n") {
			currentRow.push(currentField);
			rows.push(currentRow);
			currentRow = [];
			currentField = "";
			i++;
		} else if (ch === "\n" || ch === "\r") {
			currentRow.push(currentField);
			rows.push(currentRow);
			currentRow = [];
			currentField = "";
		} else {
			currentField += ch;
		}
	}

	if (currentField.length > 0 || currentRow.length > 0) {
		currentRow.push(currentField);
		rows.push(currentRow);
	}

	return rows.filter((r) => r.some((cell) => cell.trim() !== ""));
};

const normalizeHeader = (h: string): string =>
	h.toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * Parses an uploaded CSV string into validated client rows.
 */
export const parseClientsCsv = (
	csvText: string,
): { rows: ParsedClientCsvRow[]; errors: string[] } => {
	const matrix = parseCsvMatrix(csvText);
	if (matrix.length < 2) {
		return {
			rows: [],
			errors: ["CSV must include a header row and at least one data row."],
		};
	}

	const rawHeaders = matrix[0].map(normalizeHeader);
	const findIdx = (aliases: string[]): number =>
		rawHeaders.findIndex((h) => aliases.includes(h));

	const nameIdx = findIdx(["name", "clientname", "companyname"]);
	const panIdx = findIdx(["pannumber", "pan"]);
	const contactIdx = findIdx([
		"contactnumber",
		"contact",
		"phone",
		"phonenumber",
		"mobile",
	]);
	const passwordIdx = findIdx(["password", "pass"]);
	const emailIdx = findIdx(["email", "emailaddress"]);
	const addressIdx = findIdx(["address", "location"]);
	const notesIdx = findIdx(["notes", "note"]);

	if (nameIdx === -1 || panIdx === -1 || contactIdx === -1) {
		return {
			rows: [],
			errors: [
				"CSV must include 'Name', 'PAN Number', and 'Contact Number' columns.",
			],
		};
	}

	const parsedRows: ParsedClientCsvRow[] = [];
	const errors: string[] = [];

	for (let r = 1; r < matrix.length; r++) {
		const row = matrix[r];
		const get = (idx: number) => (idx >= 0 ? (row[idx] ?? "").trim() : "");

		const name = get(nameIdx);
		const panNumber = get(panIdx);
		const contactNumber = get(contactIdx);
		const password = get(passwordIdx);
		const email = get(emailIdx);
		const address = get(addressIdx);
		const notes = get(notesIdx);

		if (!name || !panNumber || !contactNumber) {
			errors.push(
				`Row ${r + 1}: Missing required Name, PAN Number, or Contact Number.`,
			);
			continue;
		}

		parsedRows.push({
			name,
			panNumber,
			contactNumber,
			...(password ? { password } : {}),
			email: email || null,
			address: address || null,
			notes: notes || null,
		});
	}

	return { rows: parsedRows, errors };
};

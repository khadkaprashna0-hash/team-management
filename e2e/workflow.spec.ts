import { expect, test } from "@playwright/test";

test.describe("TeamFlow Core User Journeys", () => {
	test("1. Dashboard displays core KPI metrics and quick actions", async ({
		page,
	}) => {
		await page.goto("/dashboard");

		// Header and Title
		await expect(
			page.getByRole("heading", { name: "Executive Dashboard" }),
		).toBeVisible();

		// Metric Cards
		await expect(page.getByText("Active Tasks")).toBeVisible();
		await expect(
			page.getByRole("paragraph").filter({ hasText: "In Progress" }),
		).toBeVisible();
		await expect(page.getByText("Pending Transfers")).toBeVisible();
		await expect(page.getByText("Total Agreed")).toBeVisible();
		await expect(page.getByText("Outstanding Balance")).toBeVisible();
	});

	test("2. Task list allows creating new tasks and switching to Kanban", async ({
		page,
	}) => {
		await page.goto("/tasks");

		await expect(
			page.getByRole("heading", { name: "Task Management" }),
		).toBeVisible();

		// Create Task Dialog
		const createTaskButton = page.getByRole("button", {
			name: "Create Task",
			exact: true,
		});
		await expect(createTaskButton).toBeVisible();
		await createTaskButton.click();

		await expect(page.getByText("Create New Task")).toBeVisible();

		// Fill Task Form
		const taskTitle = `E2E Automated Task ${Date.now()}`;
		await page.locator("#task-title").fill(taskTitle);
		await page
			.locator("#task-desc")
			.fill("Testing end-to-end task creation workflow");

		// Submit
		await page
			.getByRole("button", { name: "Create Task", exact: true })
			.click();

		// Verify task appears in table/list
		await expect(page.getByText(taskTitle)).toBeVisible();

		// Switch to Kanban Board
		await page
			.getByRole("link", { name: "Kanban Board", exact: true })
			.first()
			.click();
		await expect(page).toHaveURL(/\/tasks\/board/);
		await expect(
			page.getByRole("heading", { name: "Kanban Board" }),
		).toBeVisible();
	});

	test("3. Task transfers workflow displays incoming and outgoing transfers", async ({
		page,
	}) => {
		await page.goto("/tasks/transfers");

		await expect(
			page.getByRole("heading", { name: "Task Handover & Transfers" }),
		).toBeVisible();

		// Tabs for received and initiated
		await expect(
			page.getByRole("tab", { name: /Pending Requests/i }),
		).toBeVisible();
		await expect(
			page.getByRole("tab", { name: /Transfer Audit History/i }),
		).toBeVisible();
		await expect(page.getByText("Pending Handover")).toBeVisible();
	});

	test("4. Payment ledger tracks obligations, partial payments, and balances", async ({
		page,
	}) => {
		await page.goto("/payments");

		await expect(
			page.getByRole("heading", { name: "Financial Obligation Ledger" }),
		).toBeVisible();

		// Metric cards
		await expect(page.getByText("Total Agreed").first()).toBeVisible();
		await expect(page.getByText("Total Settled").first()).toBeVisible();
		await expect(page.getByText("Outstanding Balance").first()).toBeVisible();

		// New Obligation Button
		await expect(
			page.getByRole("button", { name: /New Payment Obligation/i }),
		).toBeVisible();
	});

	test("5. Team members page renders workspace roster", async ({ page }) => {
		await page.goto("/members");

		await expect(
			page.getByRole("heading", { name: "Workspace Team Members" }),
		).toBeVisible();
		await expect(
			page.getByRole("heading", { name: /Active Members/i }),
		).toBeVisible();
		await expect(page.getByText("Alex Rivera")).toBeVisible();
		await expect(page.getByText("Sarah Chen")).toBeVisible();
	});
});

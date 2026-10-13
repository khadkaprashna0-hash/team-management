"use client";

import {
	closestCorners,
	DndContext,
	type DragEndEvent,
	DragOverlay,
	type DragStartEvent,
	KeyboardSensor,
	PointerSensor,
	useDroppable,
	useSensor,
	useSensors,
} from "@dnd-kit/core";
import {
	SortableContext,
	sortableKeyboardCoordinates,
	useSortable,
	verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	Briefcase,
	CheckSquare,
	Clock,
	GripVertical,
	Search,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useCurrentUser } from "@/lib/hooks/use-current-user";
import type { Task, TaskStatus } from "@/types";

const COLUMNS: { id: TaskStatus; label: string; color: string }[] = [
	{ id: "backlog", label: "Backlog", color: "bg-slate-500/10 text-slate-500" },
	{ id: "todo", label: "Todo", color: "bg-sky-500/10 text-sky-500" },
	{
		id: "in_progress",
		label: "In Progress",
		color: "bg-blue-500/10 text-blue-500",
	},
	{
		id: "in_review",
		label: "In Review",
		color: "bg-amber-500/10 text-amber-500",
	},
	{ id: "done", label: "Done", color: "bg-emerald-500/10 text-emerald-500" },
];

interface SortableTaskCardProps {
	task: Task;
	onStatusChange: (taskId: string, newStatus: TaskStatus) => void;
}

const SortableTaskCard = ({ task, onStatusChange }: SortableTaskCardProps) => {
	const {
		attributes,
		listeners,
		setNodeRef,
		transform,
		transition,
		isDragging,
	} = useSortable({
		id: task.id,
		data: { task },
	});

	const style = {
		transform: CSS.Transform.toString(transform),
		transition,
	};

	const isOverdue =
		task.dueDate &&
		new Date(task.dueDate).getTime() < Date.now() &&
		task.status !== "done";

	return (
		<div
			ref={setNodeRef}
			style={style}
			className={`group rounded-lg border border-border bg-card p-3 shadow-xs hover:border-primary/40 hover:shadow-sm transition-all space-y-2.5 ${
				isDragging ? "opacity-30 border-dashed border-primary" : ""
			}`}
		>
			<div className="flex items-start justify-between gap-2">
				<div className="flex items-center gap-1.5">
					<button
						type="button"
						{...attributes}
						{...listeners}
						className="cursor-grab active:cursor-grabbing text-muted-foreground/60 hover:text-foreground touch-none"
						aria-label="Drag handle"
					>
						<GripVertical className="h-4 w-4" />
					</button>

					<Badge
						variant="outline"
						className="font-mono text-[9px] uppercase px-1 py-0 font-bold"
					>
						TASK-{task.referenceNum}
					</Badge>
				</div>

				<Badge
					variant={
						task.priority === "urgent"
							? "destructive"
							: task.priority === "high"
								? "warning"
								: task.priority === "medium"
									? "info"
									: "secondary"
					}
					className="text-[10px] px-1.5 py-0 capitalize"
				>
					{task.priority}
				</Badge>
			</div>

			<Link
				href={`/tasks/${task.id}`}
				className="block font-medium text-xs sm:text-sm text-foreground hover:text-primary transition-colors line-clamp-2"
			>
				{task.title}
			</Link>

			{task.project && (
				<div className="flex items-center gap-1 text-[11px] text-muted-foreground">
					<Briefcase className="h-3 w-3 shrink-0" />
					<span className="truncate">{task.project.name}</span>
				</div>
			)}

			<div className="flex items-center justify-between pt-1 border-t border-border/60 text-[11px] text-muted-foreground">
				<div className="flex items-center gap-2">
					{task.subtasks && task.subtasks.length > 0 && (
						<span className="flex items-center gap-0.5">
							<CheckSquare className="h-3 w-3" />
							{task.subtasks.filter((s) => s.isCompleted).length}/
							{task.subtasks.length}
						</span>
					)}

					{task.dueDate && (
						<span
							className={`flex items-center gap-0.5 ${
								isOverdue ? "text-destructive font-semibold" : ""
							}`}
						>
							<Clock className="h-3 w-3" />
							{new Date(task.dueDate).toLocaleDateString(undefined, {
								month: "short",
								day: "numeric",
							})}
						</span>
					)}
				</div>

				<Avatar className="h-5 w-5">
					<AvatarFallback className="text-[9px] bg-muted font-medium">
						{task.assignee
							? task.assignee.fullName
									.split(" ")
									.map((n) => n[0])
									.join("")
							: "?"}
					</AvatarFallback>
				</Avatar>
			</div>

			{/* Accessible Non-Drag Status Switcher */}
			<div className="pt-1 flex items-center justify-between border-t border-dashed border-border/50 text-[10px]">
				<span className="text-muted-foreground text-[10px]">Move to:</span>
				<div className="flex flex-wrap gap-1 justify-end">
					{COLUMNS.filter((c) => c.id !== task.status).map((col) => (
						<button
							key={col.id}
							type="button"
							onClick={(e) => {
								e.stopPropagation();
								onStatusChange(task.id, col.id);
							}}
							className="rounded px-1.5 py-0.5 bg-muted/70 hover:bg-primary hover:text-primary-foreground text-muted-foreground text-[10px] font-medium transition-colors cursor-pointer"
						>
							{col.label === "In Progress"
								? "Prog"
								: col.label === "In Review"
									? "Rev"
									: col.label}
						</button>
					))}
				</div>
			</div>
		</div>
	);
};

interface KanbanColumnProps {
	column: (typeof COLUMNS)[number];
	columnTasks: Task[];
	onStatusChange: (taskId: string, newStatus: TaskStatus) => void;
}

const KanbanColumn = ({
	column,
	columnTasks,
	onStatusChange,
}: KanbanColumnProps) => {
	const { setNodeRef, isOver } = useDroppable({
		id: column.id,
	});

	return (
		<div
			ref={setNodeRef}
			id={column.id}
			className={`flex flex-col rounded-xl border border-border bg-muted/20 min-h-[500px] transition-colors ${
				isOver ? "border-primary/60 bg-primary/5 ring-2 ring-primary/20" : ""
			}`}
		>
			{/* Column Header */}
			<div className="flex items-center justify-between p-3.5 border-b border-border/60">
				<div className="flex items-center gap-2">
					<span
						className={`rounded-md px-2 py-0.5 text-xs font-semibold ${column.color}`}
					>
						{column.label}
					</span>
				</div>
				<Badge variant="secondary" className="text-xs h-5 px-1.5">
					{columnTasks.length}
				</Badge>
			</div>

			{/* Tasks Container */}
			<div className="flex-1 p-2 space-y-2.5">
				<SortableContext
					items={columnTasks.map((t) => t.id)}
					strategy={verticalListSortingStrategy}
				>
					{columnTasks.map((task) => (
						<SortableTaskCard
							key={task.id}
							task={task}
							onStatusChange={onStatusChange}
						/>
					))}
				</SortableContext>

				{columnTasks.length === 0 && (
					<div
						className={`h-32 border border-dashed rounded-lg flex items-center justify-center text-xs transition-colors ${
							isOver
								? "border-primary text-primary font-medium bg-primary/10"
								: "border-border/60 text-muted-foreground/60"
						}`}
					>
						Drop tasks here
					</div>
				)}
			</div>
		</div>
	);
};

export default function KanbanBoardPage() {
	const queryClient = useQueryClient();
	const { isMember } = useCurrentUser();
	const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
	const [searchQuery, setSearchQuery] = useState("");

	const sensors = useSensors(
		useSensor(PointerSensor, {
			activationConstraint: {
				distance: 5,
			},
		}),
		useSensor(KeyboardSensor, {
			coordinateGetter: sortableKeyboardCoordinates,
		}),
	);

	// Fetch tasks
	const { data: tasks, isLoading } = useQuery<Task[]>({
		queryKey: ["tasks"],
		queryFn: async () => {
			const res = await fetch("/api/tasks");
			if (!res.ok) throw new Error("Failed to load tasks");
			return res.json();
		},
	});

	// Status mutation
	const statusMutation = useMutation({
		mutationFn: async ({
			taskId,
			status,
		}: {
			taskId: string;
			status: TaskStatus;
		}) => {
			const res = await fetch(`/api/tasks/${taskId}/status`, {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ status, position: 0 }),
			});
			if (!res.ok) {
				const text = await res.text();
				let errorMsg = "Failed to update status";
				try {
					const json = JSON.parse(text);
					errorMsg = json.error || errorMsg;
				} catch {
					if (text) errorMsg = text;
				}
				throw new Error(errorMsg);
			}
			return res.json();
		},
		onMutate: async ({ taskId, status }) => {
			await queryClient.cancelQueries({ queryKey: ["tasks"] });
			const prevTasks = queryClient.getQueryData<Task[]>(["tasks"]);

			queryClient.setQueryData<Task[]>(["tasks"], (old) => {
				if (!old) return [];
				return old.map((t) => (t.id === taskId ? { ...t, status } : t));
			});

			return { prevTasks };
		},
		onError: (err: Error, _, context) => {
			toast.error(`Could not move task: ${err.message}`);
			if (context?.prevTasks) {
				queryClient.setQueryData(["tasks"], context.prevTasks);
			}
		},
		onSuccess: (_, { status }) => {
			const label = COLUMNS.find((c) => c.id === status)?.label || status;
			toast.success(`Task moved to ${label}`);
		},
		onSettled: () => {
			queryClient.invalidateQueries({ queryKey: ["tasks"] });
			queryClient.invalidateQueries({ queryKey: ["dashboard-metrics"] });
		},
	});

	const handleStatusChange = (taskId: string, newStatus: TaskStatus) => {
		statusMutation.mutate({ taskId, status: newStatus });
	};

	const handleDragStart = (event: DragStartEvent) => {
		setActiveTaskId(String(event.active.id));
	};

	const handleDragEnd = (event: DragEndEvent) => {
		const { active, over } = event;
		setActiveTaskId(null);

		if (!over) return;

		const activeId = String(active.id);
		const overId = over.id;

		// Check if dropped directly onto a column container or another card
		let targetColumnId: TaskStatus | null = null;

		if (COLUMNS.some((col) => col.id === overId)) {
			targetColumnId = overId as TaskStatus;
		} else {
			const overTask = tasks?.find((t) => t.id === overId);
			if (overTask) {
				targetColumnId = overTask.status;
			}
		}

		if (targetColumnId) {
			const currentTask = tasks?.find((t) => t.id === activeId);
			if (currentTask && currentTask.status !== targetColumnId) {
				statusMutation.mutate({ taskId: activeId, status: targetColumnId });
			}
		}
	};

	const filteredTasks =
		tasks?.filter((t) => {
			if (!searchQuery) return true;
			const q = searchQuery.toLowerCase();
			return (
				t.title.toLowerCase().includes(q) ||
				t.description?.toLowerCase().includes(q)
			);
		}) || [];

	const activeDragTask = activeTaskId
		? tasks?.find((t) => t.id === activeTaskId)
		: null;

	return (
		<AppShell>
			<div className="space-y-6">
				{/* Header */}
				<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
					<div>
						<h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
							{isMember ? "My Personal Kanban Board" : "Kanban Board"}
						</h1>
						<p className="text-sm text-muted-foreground mt-1">
							{isMember
								? "Drag and drop your assigned tasks across workflow columns or use the quick status switcher."
								: "Drag and drop tasks across workflow columns or use the quick status switcher."}
						</p>
					</div>

					<div className="flex items-center gap-2">
						<div className="relative w-64">
							<Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
							<Input
								placeholder="Search board tasks..."
								value={searchQuery}
								onChange={(e) => setSearchQuery(e.target.value)}
								className="pl-9 h-9"
							/>
						</div>

						<Button asChild variant="outline">
							<Link href="/tasks">List View</Link>
						</Button>
					</div>
				</div>

				{/* Kanban Columns */}
				{isLoading ? (
					<div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
						{COLUMNS.map((col) => (
							<Skeleton key={col.id} className="h-96 w-full rounded-xl" />
						))}
					</div>
				) : (
					<DndContext
						sensors={sensors}
						collisionDetection={closestCorners}
						onDragStart={handleDragStart}
						onDragEnd={handleDragEnd}
					>
						<div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 overflow-x-auto pb-4">
							{COLUMNS.map((column) => {
								const columnTasks = filteredTasks.filter(
									(t) => t.status === column.id,
								);

								return (
									<KanbanColumn
										key={column.id}
										column={column}
										columnTasks={columnTasks}
										onStatusChange={handleStatusChange}
									/>
								);
							})}
						</div>

						<DragOverlay>
							{activeDragTask ? (
								<div className="rounded-lg border border-primary bg-card p-3 shadow-xl space-y-2 opacity-95">
									<p className="font-semibold text-xs text-foreground">
										{activeDragTask.title}
									</p>
									<Badge variant="outline" className="text-[10px]">
										TASK-{activeDragTask.referenceNum}
									</Badge>
								</div>
							) : null}
						</DragOverlay>
					</DndContext>
				)}
			</div>
		</AppShell>
	);
}

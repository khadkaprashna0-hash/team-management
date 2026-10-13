import { Suspense, use } from "react";
import { TaskDetailClient } from "@/components/tasks/task-detail-client";
import { Skeleton } from "@/components/ui/skeleton";

function TaskContent({ params }: { params: Promise<{ taskId: string }> }) {
	const { taskId } = use(params);
	return <TaskDetailClient taskId={taskId} />;
}

export default function TaskDetailPage({
	params,
}: {
	params: Promise<{ taskId: string }>;
}) {
	return (
		<Suspense
			fallback={
				<div className="min-h-screen bg-background p-8 flex justify-center">
					<div className="space-y-4 max-w-4xl w-full">
						<Skeleton className="h-8 w-48" />
						<Skeleton className="h-64 w-full" />
					</div>
				</div>
			}
		>
			<TaskContent params={params} />
		</Suspense>
	);
}

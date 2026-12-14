import { db } from "@/db";
import { auditLogs } from "@/db/schema";

type DbExecutor = Pick<typeof db, "insert">;

export async function logAudit(
  params: {
    actorId: string | null;
    action: string;
    targetType: string;
    targetId?: string | null;
    metadata?: Record<string, unknown>;
  },
  executor: DbExecutor = db
): Promise<void> {
  await executor.insert(auditLogs).values({
    actorId: params.actorId,
    action: params.action,
    targetType: params.targetType,
    targetId: params.targetId ?? null,
    metadata: params.metadata ? JSON.stringify(params.metadata) : null,
  });
}

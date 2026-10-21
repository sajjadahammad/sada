import { z } from 'zod';
import { TASK_STATUSES } from '@/lib/workspace';

export const taskUpdatesSchema = z.object({
  title: z.string().trim().min(1).max(500).optional(),
  status: z.enum(TASK_STATUSES).optional(),
  due_date: z.string().trim().min(1).max(100).nullable().optional(),
}).strict().refine((v) => Object.values(v).some((x) => x !== undefined), 'At least one change is required');

export type TaskUpdates = z.infer<typeof taskUpdatesSchema>;

import { z } from 'zod';

export const roadmapGapSchema = z.object({
  nodeId: z.string().min(1),
  recommendedItems: z.array(z.string().min(1)).readonly(),
});

export type RoadmapGap = z.infer<typeof roadmapGapSchema>;
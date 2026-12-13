import {z} from 'zod';
export const batchReviewInput=z.object({ids:z.array(z.string().uuid()).min(1).max(500).refine(ids=>new Set(ids).size===ids.length,'Select each request once.'),decision:z.enum(['approved','rejected']),note:z.string().trim().max(1000).default('')}).strict();

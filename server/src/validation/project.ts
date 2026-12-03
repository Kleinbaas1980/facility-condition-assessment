import { z } from "zod";
const text = (max = 160) => z.string().trim().max(max);
const numeric = z.number().finite().min(0).max(1e12).nullable();
export const disciplines = [
  "Architect",
  "Plumber",
  "Electrician",
  "Structural Engineer",
  "Fire Engineer",
  "Mechanical Engineer",
  "Civil Engineer",
] as const;

export const costBuildUpSchema=z.object({
 resources:z.array(z.object({id:text(160).min(1),category:z.enum(['Material','Labour','Plant','Subcontractor','Other']),description:text(600),unit:text(40),quantity:numeric,rate:numeric,wastePercent:z.number().finite().min(0).max(100)}).strict()).max(100),
 overheadPercent:z.number().finite().min(0).max(100),profitPercent:z.number().finite().min(0).max(100),reference:text(2000),notes:text(8000)
}).strict();
const area = z
  .object({
    id: z.string().uuid().optional(),
    code: text(100).min(1),
    unit: text(),
    type: text(),
    name: text(240).min(1),
    sqm: numeric,
  })
  .strict();
export const capture = z
  .object({
    costTemplateId:text(1000).nullable().optional(),
    costBuildUp:costBuildUpSchema.nullable().optional(),
    id: z.string().uuid().optional(),
    area: text(240).min(1),
    section: text(),
    element: text().min(1),
    component: text(300).min(1),
    type: text(),
    exists: z.enum(["", "Yes", "No", "Required"]),
    extent: numeric,
    extentUnit: text(40).optional(),
    remedialCost: numeric.optional(),
    remedialQuantity: numeric.optional(),
    unitRate: numeric.optional(),
    priority: z.enum(["", "P1", "P2", "P3", "P4"]).optional(),
    measuredScope: text(10_000).optional(),
    workType: z
      .enum(["", "Condition", "Compliance", "Preventative", "Upgrade"])
      .optional(),
    maintenanceWork: z
      .enum([
        "",
        "Repair",
        "Replacement",
        "Routine maintenance",
        "Preventative maintenance",
        "Refurbishment",
        "New installation",
      ])
      .optional(),
    ratings: z.array(z.number().finite().min(0).max(100)).length(5),
    comment: text(10_000),
    discipline: text(),
    photos: z
      .array(
        z
          .object({ id: z.string().uuid(), name: text(255), type: text(100) })
          .strict(),
      )
      .max(10)
      .optional(),
  })
  .strict();

export const payloadSchema = z
  .object({
    areas: z.array(area).max(1000),
    elements: z
      .array(z.object({ area: text(240).min(1), name: text().min(1) }).strict())
      .max(10000)
      .optional(),
    captures: z.array(capture).max(10000),
    pricing: z
      .object({
        pg: z.number().min(0).max(100),
        fees: z.number().min(0).max(100),
        contingency: z.number().min(0).max(100),
        vat: z.number().min(0).max(100),
      })
      .strict()
      .optional(),
  })
  .strict()
  .superRefine((payload, ctx) => {
    const names = new Set(payload.areas.map((value) => value.name));
    if (names.size !== payload.areas.length)
      ctx.addIssue({
        code: "custom",
        message: "Functional area names must be unique.",
      });
    if (
      new Set(payload.areas.map((value) => value.code)).size !==
      payload.areas.length
    )
      ctx.addIssue({
        code: "custom",
        message: "Functional area codes must be unique.",
      });
    for (const item of [...payload.captures, ...(payload.elements || [])])
      if (!names.has(item.area))
        ctx.addIssue({
          code: "custom",
          message:
            "Every component and element must belong to a functional area.",
        });
  });
export const projectSchema = z
  .object({
    name: text().min(1),
    assetNumber: text(100),
    client: text(),
    discipline: text().min(1),
    companyName: text().optional(),
    companyAddress: text(500).optional(),
    clientAddress: text(500).optional(),
    assessorName: text().optional(),
    assessorRole: text().optional(),
    assessorRegistration: text().optional(),
    payload: payloadSchema,
    version: z.number().int().positive().optional(),
  })
  .strict();
export const updateProjectSchema = projectSchema.extend({
  version: z.number().int().positive(),
});
export const restoreSchema = z
  .object({ assetNumber: text(100).min(1), projectName: text().optional() })
  .strict();

const change = z.object({ base: z.unknown(), value: z.unknown() }).strict();
export const syncSchema = z
  .object({
    areas: z
      .array(area.omit({ id: true }))
      .max(200)
      .optional(),
    elements: z
      .array(z.object({ area: text(240).min(1), name: text().min(1) }).strict())
      .max(1000)
      .optional(),
    ops: z
      .array(
        z.discriminatedUnion("kind", [
          z
            .object({
              kind: z.literal("create"),
              id: z.string().uuid(),
              row: capture.omit({ id: true, photos: true }),
            })
            .strict(),
          z
            .object({
              kind: z.literal("patch"),
              id: z.string().uuid(),
              changes: z.record(z.string(), change),
            })
            .strict(),
        ]),
      )
      .max(200)
      .optional(),
    details: z.record(z.string(), change).optional(),
    pricing: z.record(z.string(), change).optional(),
  })
  .strict();
export type SyncInput = z.infer<typeof syncSchema>;

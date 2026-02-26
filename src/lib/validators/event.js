import { z } from "zod";

const eventStatusEnum = z.enum(["pending", "approved", "rejected"]);

const baseEventSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(160),
  category: z.string().trim().min(2, "Category is required").max(60),
  division: z.string().trim().min(2, "Division is required").max(80),
  district: z.string().trim().min(2, "District is required").max(80),
  upazila: z.string().trim().min(2, "Upazila is required").max(80),
  area: z.string().trim().min(2, "Area is required").max(120),
  mosqueName: z.string().trim().min(2, "Mosque name is required").max(160),
  fullAddress: z.string().trim().min(5, "Full address is required").max(400),
  items: z.array(z.string().trim().min(1).max(80)).min(1, "At least one item is required"),
  startTime: z.coerce.date(),
  endTime: z.coerce.date(),
  geoLocation: z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
  }),
});

export const createEventSchema = baseEventSchema.superRefine((value, ctx) => {
  if (value.endTime <= value.startTime) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "endTime must be later than startTime",
      path: ["endTime"],
    });
  }
});

export const updateEventSchema = baseEventSchema.partial().superRefine((value, ctx) => {
  if (value.startTime && value.endTime && value.endTime <= value.startTime) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "endTime must be later than startTime",
      path: ["endTime"],
    });
  }
});

export const eventStatusSchema = eventStatusEnum;

export function validateCreateEventInput(input) {
  return createEventSchema.parse(input);
}

export function validateUpdateEventInput(input) {
  return updateEventSchema.parse(input);
}

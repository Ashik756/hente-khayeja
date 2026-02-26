import { z } from "zod";

export const voteSchema = z.object({
  eventId: z.string().trim().min(1, "eventId is required"),
  value: z.enum(["true", "fake"]),
});

export function validateVoteInput(input) {
  return voteSchema.parse(input);
}

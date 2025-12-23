import { z } from "zod";

/**
 * Validation schema for UpdateProfileCommand
 * Used by: PATCH /api/profile
 *
 * Validates partial profile updates:
 * - llm_name: Optional non-empty string for LLM model name
 * - llm_temperature: Optional number between 0.0 and 2.0
 */
export const updateProfileSchema = z
  .object({
    llm_name: z.string().min(1, "LLM name cannot be empty").optional(),
    llm_temperature: z
      .number()
      .min(0.0, "Temperature must be at least 0.0")
      .max(2.0, "Temperature must be at most 2.0")
      .optional(),
  })
  .refine((data) => data.llm_name !== undefined || data.llm_temperature !== undefined, {
    message: "At least one field (llm_name or llm_temperature) must be provided",
  });

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

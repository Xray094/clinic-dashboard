import * as z from "zod";

const noNumbersRegex = /^[^\d]+$/;
const phoneRegex = /^\d{7,15}$/;

export const secretaryCreateSchema = z.object({
  first_name: z
    .string()
    .trim()
    .min(1, "First name is required")
    .regex(noNumbersRegex, "First name cannot contain numbers"),
  last_name: z
    .string()
    .trim()
    .min(1, "Last name is required")
    .regex(noNumbersRegex, "Last name cannot contain numbers"),
  email: z.string().trim().email("Please enter a valid email address."),
  phone: z.string().trim().regex(phoneRegex, "Phone number must be 7 to 15 digits."),
  password: z
    .string()
    .optional()
    .transform((value) => value ?? "")
    .pipe(
      z
        .string()
        .min(8, "Password must be at least 8 characters long.")
        .regex(/[A-Z]/, "Password must contain at least 1 uppercase letter.")
        .regex(/\d/, "Password must contain at least 1 number."),
    ),
  monthly_salary: z.coerce
    .number({ invalid_type_error: "Monthly pay must be a number" })
    .min(0, "Monthly pay cannot be negative"),
  work_days: z.array(z.string().trim()).min(1, "Select at least one working day"),
});

export const secretaryEditSchema = secretaryCreateSchema.extend({
  password: z
    .string()
    .optional()
    .transform((value) => value ?? "")
    .pipe(
      z
        .string()
        .max(0, "Leave password empty to keep the current password")
        .or(
          z
            .string()
            .min(8, "Password must be at least 8 characters long.")
            .regex(/[A-Z]/, "Password must contain at least 1 uppercase letter.")
            .regex(/\d/, "Password must contain at least 1 number."),
        ),
    ),
});

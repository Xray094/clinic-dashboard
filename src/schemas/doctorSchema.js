import * as z from "zod";

const noNumbersRegex = /^[^\d]+$/;
const phoneRegex = /^\d{7,15}$/;

const requiredString = (label) => z.string().trim().min(1, `${label} is required`);

const doctorPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters long.")
  .regex(/[A-Z]/, "Password must contain at least 1 uppercase letter.")
  .regex(/\d/, "Password must contain at least 1 number.");

const requiredNumber = (label) =>
  z.preprocess(
    (value) => {
      if (value === "" || value === null || value === undefined) {
        return undefined;
      }

      const parsed = Number(value);
      return Number.isNaN(parsed) ? Number.NaN : parsed;
    },
    z.union([
      z.number({ invalid_type_error: `${label} must be a number` }).min(0, `${label} cannot be negative`),
      z.undefined().refine(() => false, { message: `${label} is required` }),
    ]),
  );

export const doctorUserSchema = z.object({
  first_name: requiredString("First name").regex(noNumbersRegex, "First name cannot contain numbers"),
  last_name: requiredString("Last name").regex(noNumbersRegex, "Last name cannot contain numbers"),
  email: z.string().trim().email("Please enter a valid email address."),
  phone: z.string().trim().regex(phoneRegex, "Phone number must be 7 to 15 digits."),
  password: doctorPasswordSchema,
});

export const doctorCreateSchema = z.object({
  user: doctorUserSchema,
  specialization: requiredString("Specialization"),
  bio: requiredString("Bio"),
  education: requiredString("Education"),
  certification: requiredString("Certification"),
  years_of_experience: requiredNumber("Years of experience"),
  session_price: requiredNumber("Session price"),
  license_number: requiredString("License number"),
  gender: z.enum(["male", "female"], {
    errorMap: () => ({ message: "Gender must be male or female" }),
  }),
  photo: z.any().optional(),
});

export const doctorEditSchema = doctorCreateSchema.extend({
  user: doctorUserSchema.extend({
    password: z.string().optional().superRefine((value, ctx) => {
      if (!value) {
        return;
      }

      const parsed = doctorPasswordSchema.safeParse(value);
      if (parsed.success) {
        return;
      }

      parsed.error.issues.forEach((issue) => ctx.addIssue(issue));
    }),
  }),
});

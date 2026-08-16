import * as z from "zod";

const noNumbersRegex = /^[^\d]+$/;
const phoneRegex = /^\d{7,15}$/;

const requiredNumber = (label, maxValue = Number.POSITIVE_INFINITY) =>
  z.preprocess(
    (value) => {
      if (value === "" || value === null || value === undefined) {
        return undefined;
      }
      const parsed = Number(value);
      return Number.isNaN(parsed) ? Number.NaN : parsed;
    },
    z.union([
      z.number({ invalid_type_error: `${label} must be a number` }).refine((value) => value > 0, { message: `${label} must be greater than 0` }).refine((value) => value <= maxValue, { message: `${label} value is unrealistic` }),
      z.undefined().refine(() => false, { message: `${label} is required` }),
    ]),
  );

const habitSchema = z.preprocess(
  (val) => {
    if (val === "" || val === null || val === undefined) return "No";
    const str = String(val).trim().toLowerCase();
    if (str === "yes") return "Yes";
    if (str === "occasionally") return "Occasionally";
    if (str === "no") return "No";
    return val;
  },
  z.enum(["Yes", "No", "Occasionally"], {
    errorMap: () => ({ message: "Must be Yes, No, or Occasionally" }),
  })
);

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters long.")
  .regex(/[A-Z]/, "Password must contain at least 1 uppercase letter.")
  .regex(/(?:.*[0-9]){2}/, "Password must contain at least 2 numbers.");

const patientBaseSchema = z.object({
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
  date_of_birth: z
    .string()
    .trim()
    .min(1, "Date of birth is required")
    .refine((val) => !Number.isNaN(Date.parse(val)), "Invalid date format")
    .refine((val) => new Date(val) < new Date(), "Date of birth must be in the past"),
  phone_number: z
    .string()
    .trim()
    .regex(phoneRegex, "Phone number must contain only numbers and be between 7 and 15 digits"),
  city: z
    .string()
    .trim()
    .min(1, "City is required")
    .regex(noNumbersRegex, "City cannot contain numbers"),
  gender: z.enum(["male", "female"], {
    errorMap: () => ({ message: "Gender must be male or female" }),
  }),
  email: z.string().trim().email("Please enter a valid email address."),
  password: passwordSchema,
  emergency_contact_name: z
    .string()
    .trim()
    .min(1, "Emergency contact name is required")
    .regex(noNumbersRegex, "Emergency contact name cannot contain numbers"),
  emergency_contact_relationship: z
    .string()
    .trim()
    .min(1, "Relationship is required")
    .regex(noNumbersRegex, "Relationship cannot contain numbers"),
  emergency_contact_phone_number: z
    .string()
    .trim()
    .regex(phoneRegex, "Emergency contact phone must contain only numbers and be between 7 and 15 digits"),
  emergency_contact_email: z.string().trim().email("Please enter a valid emergency contact email."),
  emergency_contact_city: z
    .string()
    .trim()
    .min(1, "Emergency contact city is required")
    .regex(noNumbersRegex, "Emergency contact city cannot contain numbers"),
  blood_type: z.enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"], {
    errorMap: () => ({ message: "Invalid blood type" }),
  }),
  allergies: z.string().trim().optional().or(z.literal("")),
  chronic_condition: z.string().trim().optional().or(z.literal("")),
  height: requiredNumber("Height", 300),
  weight: requiredNumber("Weight", 500),
  smoking: habitSchema,
  alcohol: habitSchema,
});

export const patientCreateSchema = patientBaseSchema;
export const patientEditSchema = patientBaseSchema.extend({
  password: z
    .string()
    .optional()
    .transform((value) => value ?? "")
    .pipe(z.string().max(0).or(passwordSchema)),
});

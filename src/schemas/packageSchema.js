import * as z from "zod";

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
      z.number({ invalid_type_error: `${label} must be a number` }).positive(`${label} must be greater than 0`),
      z.undefined().refine(() => false, { message: `${label} is required` }),
    ]),
  );

export const packageCreateSchema = z.object({
  name: z.string().trim().min(1, "Package name is required"),
  balance_amount: requiredNumber("Balance amount"),
});

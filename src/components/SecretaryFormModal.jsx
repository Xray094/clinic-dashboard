import { useEffect, useMemo, useState } from "react";
import { Plus, Save } from "lucide-react";
import { secretaryCreateSchema, secretaryEditSchema } from "../schemas/secretarySchema";
import { SECRETARY_DAY_OPTIONS, parseWorkingDays, serializeWorkingDays } from "../utils/secretaryUtils";

const emptyForm = {
  first_name: "",
  last_name: "",
  email: "",
  phone: "",
  password: "",
  monthly_salary: "",
  selected_days: [],
};

export default function SecretaryFormModal({
  isOpen,
  mode = "create",
  initialData = null,
  isSubmitting = false,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});

  const validationSchema = mode === "edit" ? secretaryEditSchema : secretaryCreateSchema;

  const validateForm = (nextForm, onlyField = null) => {
    const payload = {
      first_name: nextForm.first_name,
      last_name: nextForm.last_name,
      email: nextForm.email,
      phone: nextForm.phone,
      password: nextForm.password,
      monthly_salary: nextForm.monthly_salary === "" ? undefined : Number(nextForm.monthly_salary),
      work_days: nextForm.selected_days,
    };

    const result = validationSchema.safeParse(payload);

    if (result.success) {
      return {};
    }

    if (onlyField) {
      const fieldIssue = result.error.issues.find(
        (issue) => issue.path.join(".") === onlyField,
      );

      if (!fieldIssue) {
        return {};
      }

      return { [onlyField]: fieldIssue.message };
    }

    return result.error.issues.reduce((accumulator, issue) => {
      const fieldPath = issue.path.join(".");
      if (!accumulator[fieldPath]) {
        accumulator[fieldPath] = issue.message;
      }
      return accumulator;
    }, {});
  };

  const updateFieldError = (fieldPath, nextForm) => {
    const nextFieldErrors = validateForm(nextForm, fieldPath);

    setErrors((current) => {
      const updated = { ...current };
      if (nextFieldErrors[fieldPath]) {
        updated[fieldPath] = nextFieldErrors[fieldPath];
      } else {
        delete updated[fieldPath];
      }
      return updated;
    });
  };

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    if (!initialData) {
      setForm(emptyForm);
      setErrors({});
      return;
    }

    const attributes = initialData.attributes ?? initialData;
    const user = initialData.relationships?.user ?? initialData.user ?? {};

    const nextForm = {
      first_name: user.first_name ?? "",
      last_name: user.last_name ?? "",
      email: user.email ?? "",
      phone: user.phone ?? "",
      password: "",
      monthly_salary: attributes.monthly_salary ?? "",
      selected_days: parseWorkingDays(attributes.work_days),
    };

    setForm(nextForm);
    setErrors({});
  }, [isOpen, initialData]);

  const canSubmit = useMemo(() => {
    const nextErrors = validateForm(form);
    return Object.keys(nextErrors).length === 0;
  }, [form]);

  if (!isOpen) {
    return null;
  }

  const toggleDay = (dayValue) => {
    const nextForm = {
      ...form,
      selected_days: form.selected_days.includes(dayValue)
        ? form.selected_days.filter((value) => value !== dayValue)
        : [...form.selected_days, dayValue],
    };

    setForm(nextForm);
    updateFieldError("work_days", nextForm);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = validateForm(form);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length) {
      return;
    }

    const payload = {
      first_name: form.first_name.trim(),
      last_name: form.last_name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim() || null,
      monthly_salary: form.monthly_salary === "" ? null : Number(form.monthly_salary),
      work_days: serializeWorkingDays(form.selected_days),
    };

    if (form.password.trim()) {
      payload.password = form.password;
    }

    onSubmit?.(payload);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-medics-dark/70 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-[1.75rem] border border-medics-light/60 bg-medics-bg p-5 shadow-2xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">Secretary management</p>
            <h2 className="mt-1 text-xl font-black text-medics-dark">{mode === "edit" ? "Edit secretary" : "Create secretary"}</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-2xl border border-medics-light/60 px-3 py-2 text-sm font-bold text-medics-dark">Close</button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <Field label="First name" error={errors.first_name}>
            <input value={form.first_name} onChange={(event) => {
              const nextForm = { ...form, first_name: event.target.value };
              setForm(nextForm);
              updateFieldError("first_name", nextForm);
            }} className="input" />
          </Field>
          <Field label="Last name" error={errors.last_name}>
            <input value={form.last_name} onChange={(event) => {
              const nextForm = { ...form, last_name: event.target.value };
              setForm(nextForm);
              updateFieldError("last_name", nextForm);
            }} className="input" />
          </Field>
          <Field label="Email" error={errors.email}>
            <input type="email" value={form.email} onChange={(event) => {
              const nextForm = { ...form, email: event.target.value };
              setForm(nextForm);
              updateFieldError("email", nextForm);
            }} className="input" />
          </Field>
          <Field label="Phone" error={errors.phone}>
            <input value={form.phone} onChange={(event) => {
              const nextForm = { ...form, phone: event.target.value };
              setForm(nextForm);
              updateFieldError("phone", nextForm);
            }} className="input" />
          </Field>
          <Field label={mode === "edit" ? "Password (optional)" : "Password"} error={errors.password}>
            <input value={form.password} onChange={(event) => {
              const nextForm = { ...form, password: event.target.value };
              setForm(nextForm);
              updateFieldError("password", nextForm);
            }} placeholder={mode === "edit" ? "Leave empty to keep current password" : "Required for login"} className="input" />
          </Field>
          <Field label="Monthly pay" error={errors.monthly_salary}>
            <input type="number" min="0" step="0.01" value={form.monthly_salary} onChange={(event) => {
              const nextForm = { ...form, monthly_salary: event.target.value };
              setForm(nextForm);
              updateFieldError("monthly_salary", nextForm);
            }} className="input" />
          </Field>

          <div className="space-y-2">
            <p className="ml-1 text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">Working days</p>
            <div className="flex flex-wrap gap-2">
              {SECRETARY_DAY_OPTIONS.map((day) => {
                const active = form.selected_days.includes(day.value);

                return (
                  <button
                    key={day.value}
                    type="button"
                    onClick={() => toggleDay(day.value)}
                    className={`rounded-xl border px-3 py-2 text-sm font-bold transition-all ${active ? "border-medics-primary/50 bg-medics-primary/15 text-medics-dark" : "border-medics-light/60 bg-medics-bg/35 text-medics-accent hover:border-medics-secondary/70 hover:text-medics-dark"}`}
                  >
                    {day.label}
                  </button>
                );
              })}
            </div>
            {errors.work_days ? <span className="ml-1 block text-xs font-medium text-red-500">{errors.work_days}</span> : null}
          </div>

          <button
            type="submit"
            disabled={!canSubmit || isSubmitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-medics-primary to-medics-secondary px-4 py-3 text-sm font-bold text-white shadow-lg shadow-medics-primary/20 disabled:opacity-50"
          >
            {mode === "edit" ? <Save size={16} /> : <Plus size={16} />}
            {mode === "edit" ? "Update secretary" : "Save secretary"}
          </button>
        </form>
      </div>
    </div>
  );
}

function Field({ label, error, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="ml-1 text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">{label}</span>
      {children}
      {error ? <span className="ml-1 block text-xs font-medium text-red-500">{error}</span> : null}
    </label>
  );
}

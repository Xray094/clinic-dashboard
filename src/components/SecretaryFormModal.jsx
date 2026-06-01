import { useEffect, useMemo, useState } from "react";
import { Plus, Save } from "lucide-react";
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

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    if (!initialData) {
      setForm(emptyForm);
      return;
    }

    const attributes = initialData.attributes ?? initialData;
    const user = initialData.relationships?.user ?? initialData.user ?? {};

    setForm({
      first_name: user.first_name ?? "",
      last_name: user.last_name ?? "",
      email: user.email ?? "",
      phone: user.phone ?? "",
      password: "",
      monthly_salary: attributes.monthly_salary ?? "",
      selected_days: parseWorkingDays(attributes.work_days),
    });
  }, [isOpen, initialData]);

  const canSubmit = useMemo(() => {
    if (!form.first_name || !form.last_name || !form.email) {
      return false;
    }

    if (mode === "create" && !form.password) {
      return false;
    }

    return true;
  }, [form, mode]);

  if (!isOpen) {
    return null;
  }

  const toggleDay = (dayValue) => {
    setForm((current) => {
      const exists = current.selected_days.includes(dayValue);

      return {
        ...current,
        selected_days: exists
          ? current.selected_days.filter((value) => value !== dayValue)
          : [...current.selected_days, dayValue],
      };
    });
  };

  const handleSubmit = (event) => {
    event.preventDefault();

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
          <Field label="First name">
            <input value={form.first_name} onChange={(event) => setForm((current) => ({ ...current, first_name: event.target.value }))} className="input" />
          </Field>
          <Field label="Last name">
            <input value={form.last_name} onChange={(event) => setForm((current) => ({ ...current, last_name: event.target.value }))} className="input" />
          </Field>
          <Field label="Email">
            <input type="email" value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} className="input" />
          </Field>
          <Field label="Phone">
            <input value={form.phone} onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))} className="input" />
          </Field>
          <Field label={mode === "edit" ? "Password (optional)" : "Password"}>
            <input value={form.password} onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))} placeholder={mode === "edit" ? "Leave empty to keep current password" : "Required for login"} className="input" />
          </Field>
          <Field label="Monthly pay">
            <input type="number" min="0" step="0.01" value={form.monthly_salary} onChange={(event) => setForm((current) => ({ ...current, monthly_salary: event.target.value }))} className="input" />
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

function Field({ label, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="ml-1 text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">{label}</span>
      {children}
    </label>
  );
}

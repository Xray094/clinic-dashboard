import { useMemo } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { ArrowLeft, LoaderCircle, Plus, Trash2, UserRound, HeartPulse, Ruler } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import PatientProfileCard from "../components/PatientProfileCard";
import { useAppointmentByIdQuery, useStoreConsultationMutation } from "../repos/doctorRepo";
import { usePatientByIdQuery } from "../repos/patientRepo";
import { formatDateOnly, getPatientIdentity } from "../utils/patientUtils";

const medicineSchema = z.object({
  name: z.string().min(1, "Medicine name is required"),
  category: z.string().min(1, "Category is required"),
  dosage: z.string().min(1, "Dosage is required"),
  form_and_quantity: z.string().min(1, "Form and Quantity is required"),
  frequency: z.string().min(1, "Frequency is required"),
  duration: z.string().min(1, "Duration is required"),
  special_instructions: z.string().min(1, "Special Instructions is required"),
  storage_instructions: z.string().optional(),
  side_effects: z.string().optional(),
  allergy_warnings: z.string().optional(),
});

const consultationSchema = z.object({
  anamnesis: z.string().optional(),
  symptomsText: z.string().optional(),
  diagnosis: z.string().optional(),
  next_visit_date: z.string().optional(),
  medicines: z.array(medicineSchema).default([]),
});

const blankMedicine = {
  name: "",
  category: "",
  dosage: "",
  form_and_quantity: "",
  frequency: "",
  duration: "",
  special_instructions: "",
  storage_instructions: "",
  side_effects: "",
  allergy_warnings: "",
};

const inputClassName =
  "w-full rounded-2xl border border-medics-light/60 bg-medics-bg/40 px-4 py-3 text-sm font-medium text-medics-dark outline-none transition-colors placeholder:text-medics-accent/70 focus:border-medics-secondary";

const getTodayDateString = () => {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

export default function DoctorConsultationPage() {
  const navigate = useNavigate();
  const { appointmentId } = useParams();

  const { data: appointmentData, isLoading, isError, error } = useAppointmentByIdQuery(appointmentId);
  const appointment = appointmentData?.data ?? null;
  const appointmentAttributes = appointment?.attributes ?? {};
  const isPendingAppointment =
    String(appointmentAttributes.status).toLowerCase() === "pending";
  const patientId = appointment?.relationships?.patient?.id ?? null;
  const { data: patient } = usePatientByIdQuery(patientId);
  const patientIdentity = useMemo(() => getPatientIdentity(patient), [patient]);
  const { name, user } = patientIdentity;
  
  const attrs = patient?.attributes || {};
  const personal = attrs.personal_data || {};
  const emergency = attrs.emergency_contact || {};
  const health = attrs.health_assessment || {};
  const lifestyle = attrs.life_style || {};

  const storeConsultationMutation = useStoreConsultationMutation();

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(consultationSchema),
    defaultValues: {
      anamnesis: "",
      symptomsText: "",
      diagnosis: "",
      next_visit_date: "",
      medicines: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "medicines",
  });

  const onSubmit = (values) => {
    if (!isPendingAppointment) return;

    const symptoms = (values.symptomsText || "")
      .split("\n")
      .map((item) => item.trim())
      .filter(Boolean);

    const medicines = values.medicines.map((medicine) => ({
      name: medicine.name.trim(),
      category: medicine.category?.trim() || null,
      dosage: medicine.dosage.trim(),
      form_and_quantity: medicine.form_and_quantity?.trim() || null,
      frequency: medicine.frequency.trim(),
      duration: medicine.duration.trim(),
      special_instructions: medicine.special_instructions?.trim() || null,
      storage_instructions: medicine.storage_instructions?.trim() || null,
      side_effects: medicine.side_effects?.trim() || null,
      allergy_warnings: medicine.allergy_warnings?.trim() || null,
    }));

    storeConsultationMutation.mutate(
      {
        appointmentId,
        payload: {
          anamnesis: values.anamnesis?.trim() || null,
          symptoms,
          diagnosis: values.diagnosis?.trim() || null,
          next_visit_date: values.next_visit_date || null,
          medicines,
        },
      },
      {
        onSuccess: () => {
          navigate("/doctors/dashboard", { replace: true, state: { openSchedule: true } });
        },
      },
    );
  };

  if (isLoading) {
    return (
      <main className="grid min-h-screen place-items-center bg-medics-bg  p-6">
        <div className="inline-flex items-center gap-2 rounded-2xl border border-medics-light/60 bg-medics-bg/70 px-4 py-3 text-sm font-semibold text-medics-accent backdrop-blur-sm">
          <LoaderCircle size={18} className="animate-spin" />
          Loading consultation workspace...
        </div>
      </main>
    );
  }

  if (isError || !appointment) {
    return (
      <main className="grid min-h-screen place-items-center bg-medics-bg p-6">
        <div className="max-w-xl rounded-2xl border border-red-400/30 bg-red-500/10 p-5 text-sm font-semibold text-red-100">
          {error?.response?.data?.message || "Could not load the appointment for this consultation."}
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen w-full bg-medics-bg p-4 sm:p-6">
      <div className="mx-auto max-w-7xl space-y-5">
        
        {/* Header section */}
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-medics-light/60 bg-medics-bg/70 p-4 shadow-xl backdrop-blur-sm">
          <button
            type="button"
            onClick={() => navigate("/doctors/dashboard", { replace: true, state: { openSchedule: true } })}
            className="inline-flex items-center gap-2 rounded-xl border border-medics-light/60 bg-medics-bg/40 px-3 py-2 text-sm font-semibold text-medics-dark transition-all hover:border-medics-secondary"
          >
            <ArrowLeft size={16} />
            Back to schedule
          </button>

          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">Consultation Workspace</p>
            <h1 className="mt-1 text-xl font-black text-medics-dark">Appointment #{appointment.id}</h1>
          </div>
        </header>

        {/* Segment 1: Appointment Summary Block (Moved to Top & Made Wide) */}
        <section className="w-full rounded-3xl border border-medics-light/60 bg-medics-bg/70 p-5 shadow-xl backdrop-blur-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-medics-light/20 pb-3 mb-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">Appointment summary</p>
              <h2 className="mt-0.5 text-xl font-black text-medics-dark">{appointmentAttributes.reason || "No summary specified"}</h2>
            </div>
          </div>
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            <SummaryRow label="Date" value={formatDateOnly(appointmentAttributes.appointment_date)} />
            <SummaryRow label="Time" value={`${appointmentAttributes.start_time || "N/A"} - ${appointmentAttributes.end_time || "N/A"}`} />
            <SummaryRow label="Status" value={appointmentAttributes.status} />
            <SummaryRow label="Created At" value={appointmentAttributes.created_at} />
          </div>
        </section>

        {/* Segment 2: Main Consultation Form Fields & Medicines Section */}
        <form onSubmit={handleSubmit(onSubmit)} className="w-full space-y-5 rounded-3xl border border-medics-light/60 bg-medics-bg/70 p-5 shadow-xl backdrop-blur-sm">
          <section className="rounded-2xl border border-medics-light/60 bg-medics-bg/35 p-5">
            <h2 className="text-lg font-black text-medics-dark border-b border-medics-light/20 pb-2 mb-4">Consultation details</h2>
            <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
              <Field label="Anamnesis" error={errors.anamnesis?.message}>
                <textarea {...register("anamnesis")} rows="4" className={`${inputClassName} min-h-28`} placeholder="Patient history and complaint details" />
              </Field>
              <Field label="Symptoms" hint="One symptom per line" error={errors.symptomsText?.message}>
                <textarea {...register("symptomsText")} rows="4" className={`${inputClassName} min-h-28`} placeholder="Fever&#10;Headache&#10;Nausea" />
              </Field>
              <Field label="Diagnosis" error={errors.diagnosis?.message}>
                <textarea {...register("diagnosis")} rows="4" className={`${inputClassName} min-h-28`} placeholder="Diagnosis notes" />
              </Field>
              <Field label="Next visit date" error={errors.next_visit_date?.message}>
                <input {...register("next_visit_date")} type="date" min={getTodayDateString()} className={inputClassName} />
              </Field>
            </div>
          </section>

          <section className="rounded-2xl border border-medics-light/60 bg-medics-bg/35 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-medics-light/20 pb-3 mb-4">
              <div>
                <h2 className="text-lg font-black text-medics-dark">Medicines</h2>
                <p className="text-sm font-medium text-medics-accent">Add medicine rows only if treatment is needed.</p>
              </div>

              <button
                type="button"
                onClick={() => append(blankMedicine)}
                className="inline-flex items-center gap-2 rounded-xl border border-medics-light/60 bg-medics-bg/40 px-4 py-2.5 text-sm font-semibold text-medics-dark transition-all hover:border-medics-secondary"
              >
                <Plus size={16} />
                Add medicine
              </button>
            </div>

            <div className="space-y-4">
              {fields.length ? (
                fields.map((field, index) => (
                  <article key={field.id} className="rounded-2xl border border-medics-light/60 bg-medics-bg/35 p-5">
                    <div className="flex items-center justify-between gap-3 border-b border-medics-light/20 pb-2 mb-4">
                      <h3 className="text-sm font-black uppercase tracking-[0.18em] text-medics-secondary">Medicine {index + 1}</h3>
                      <button
                        type="button"
                        onClick={() => remove(index)}
                        className="inline-flex items-center gap-2 rounded-xl border border-medics-delete/30 bg-medics-delete/10 px-3 py-2 text-xs font-bold text-medics-delete"
                      >
                        <Trash2 size={14} />
                        Remove
                      </button>
                    </div>

                    <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      <Field label="Name">
                        <input {...register(`medicines.${index}.name`)} className={inputClassName} placeholder="Medicine name" />
                      </Field>
                      <Field label="Category">
                        <input {...register(`medicines.${index}.category`)} className={inputClassName} placeholder="Category" />
                      </Field>
                      <Field label="Dosage">
                        <input {...register(`medicines.${index}.dosage`)} className={inputClassName} placeholder="500 mg" />
                      </Field>
                      <Field label="Form and quantity">
                        <input {...register(`medicines.${index}.form_and_quantity`)} className={inputClassName} placeholder="Tablet x 20" />
                      </Field>
                      <Field label="Frequency">
                        <input {...register(`medicines.${index}.frequency`)} className={inputClassName} placeholder="Twice daily" />
                      </Field>
                      <Field label="Duration">
                        <input {...register(`medicines.${index}.duration`)} className={inputClassName} placeholder="5 days" />
                      </Field>
                      <Field label="Special instructions">
                        <input {...register(`medicines.${index}.special_instructions`)} className={inputClassName} placeholder="Take after meals" />
                      </Field>
                      <Field label="Storage instructions">
                        <input {...register(`medicines.${index}.storage_instructions`)} className={inputClassName} placeholder="Store below 25 C" />
                      </Field>
                      <Field label="Side effects">
                        <input {...register(`medicines.${index}.side_effects`)} className={inputClassName} placeholder="Drowsiness" />
                      </Field>
                      <Field label="Allergy warnings">
                        <input {...register(`medicines.${index}.allergy_warnings`)} className={inputClassName} placeholder="Penicillin allergy" />
                      </Field>
                    </div>
                  </article>
                ))
              ) : (
                <div className="rounded-2xl border border-dashed border-medics-light/60 bg-medics-bg/25 px-4 py-8 text-center text-sm font-semibold text-medics-accent">
                  No medicines added yet.
                </div>
              )}
            </div>
          </section>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={!isPendingAppointment || storeConsultationMutation.isPending}
              className="inline-flex items-center gap-2 rounded-2xl border border-medics-primary/40 bg-medics-primary/15 px-6 py-3.5 text-sm font-bold text-medics-dark transition-all hover:border-medics-secondary disabled:cursor-not-allowed disabled:opacity-60"
            >
              {storeConsultationMutation.isPending ? <LoaderCircle size={16} className="animate-spin" /> : null}
              Save consultation
            </button>
          </div>
        </form>

        {/* Segment 3: Patient Profile Block (Placed underneath, expanded wide) */}
        {patient && (
          <div className="w-full project-profile-container">
            <PatientProfileCard
              name={name}
              patientId={patient?.id || "Not specified"}
              sections={[
                {
                  icon: UserRound,
                  title: "Patient Details",
                  items: [
                    { label: "Date of Birth", value: formatDateOnly(personal.date_of_birth) },
                    { label: "Gender", value: personal.gender },
                    { label: "Blood Type", value: health.blood_type },
                    { label: "City", value: personal.city },
                  ],
                },
                {
                  title: "Account & Contact",
                  items: [
                    { label: "Email", value: user?.email },
                    { label: "Phone", value: personal.phone_number || user?.phone },
                  ],
                },
                {
                  title: "Emergency Contact Details",
                  items: [
                    { label: "Name", value: emergency.name },
                    { label: "Relationship", value: emergency.relationship },
                    { label: "Phone Number", value: emergency.phone_number },
                    { label: "Email", value: emergency.email },
                    { label: "City", value: emergency.city },
                  ],
                },
                [
                  {
                    icon: HeartPulse,
                    title: "Medical Details",
                    items: [
                      { label: "Allergies", value: health.allergies },
                      { label: "Chronic Diseases", value: health.chronic_condition },
                      { label: "Smoking History", value: lifestyle.smoking || "Not specified" },
                      { label: "Alcohol Consumption", value: lifestyle.alcohol || "Not specified" },
                    ],
                  },
                  {
                    icon: Ruler,
                    title: "Physical Stats",
                    items: [
                      { label: "Weight (kg)", value: health.weight },
                      { label: "Height (cm)", value: health.height },
                    ],
                  },
                ],
              ]}
            />
          </div>
        )}
      </div>
    </main>
  );
}

function Field({ label, hint, error, children }) {
  return (
    <label className="block space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-bold text-medics-dark">{label}</span>
        {hint ? <span className="text-xs font-semibold text-medics-accent">{hint}</span> : null}
      </div>
      {children}
      {error ? <p className="text-xs font-semibold text-red-200">{error}</p> : null}
    </label>
  );
}

function SummaryRow({ label, value }) {
  return (
    <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/35 px-4 py-3 flex flex-col justify-center">
      <p className="text-[10px] font-bold uppercase tracking-wide text-medics-secondary">{label}</p>
      <p className="mt-1 text-sm font-semibold text-medics-dark truncate">{value || "N/A"}</p>
    </div>
  );
}

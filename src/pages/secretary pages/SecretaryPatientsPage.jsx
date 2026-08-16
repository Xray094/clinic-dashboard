import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarDays, Download, ReceiptText, ShoppingCart, Plus, Search } from "lucide-react";
import { useSecretaryBuyPackageMutation, useSecretaryPackagesQuery, useSecretaryPatientsQuery, useSaveSecretaryPatientMutation } from "../../repos/secretaryRepo";
import PackageSelectionModal from "../../components/PackageSelectionModal";
import { downloadApiFile } from "../../services/api";
import {
  patientCreateSchema,
  patientEditSchema,
} from "../../schemas/patientcreateschema";

const emptyForm = {
  first_name: "",
  last_name: "",
  date_of_birth: "",
  phone_number: "",
  city: "",
  gender: "male",
  email: "",
  password: "",
  emergency_contact_name: "",
  emergency_contact_relationship: "",
  emergency_contact_phone_number: "",
  emergency_contact_email: "",
  emergency_contact_city: "",
  blood_type: "A+",
  allergies: "",
  chronic_condition: "",
  height: "",
  weight: "",
  smoking: "No",
  alcohol: "No",
};

const bloodTypes = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];
const habitOptions = ["Yes", "No", "Occasionally"];
const normalizeHabit = (val) => {
  if (!val) return "No";
  const found = habitOptions.find(
    (opt) => opt.toLowerCase() === String(val).toLowerCase()
  );
  return found ?? "No";
};

export default function SecretaryPatientsPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [buyTargetPatient, setBuyTargetPatient] = useState(null);
  const [recentInvoice, setRecentInvoice] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [errors, setErrors] = useState({});

  const validationSchema = selectedPatient ? patientEditSchema : patientCreateSchema;

  const validateForm = (nextForm, onlyField = null) => {
    const result = validationSchema.safeParse({
      first_name: nextForm.first_name,
      last_name: nextForm.last_name,
      date_of_birth: nextForm.date_of_birth,
      phone_number: nextForm.phone_number,
      city: nextForm.city,
      gender: nextForm.gender,
      email: nextForm.email,
      password: nextForm.password,
      emergency_contact_name: nextForm.emergency_contact_name,
      emergency_contact_relationship: nextForm.emergency_contact_relationship,
      emergency_contact_phone_number: nextForm.emergency_contact_phone_number,
      emergency_contact_email: nextForm.emergency_contact_email,
      emergency_contact_city: nextForm.emergency_contact_city,
      blood_type: nextForm.blood_type,
      allergies: nextForm.allergies,
      chronic_condition: nextForm.chronic_condition,
      height: nextForm.height === "" ? undefined : Number(nextForm.height),
      weight: nextForm.weight === "" ? undefined : Number(nextForm.weight),
      smoking: nextForm.smoking,
      alcohol: nextForm.alcohol,
    });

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

  const { data, isLoading } = useSecretaryPatientsQuery({ page, search });
  const { data: packagesData } = useSecretaryPackagesQuery();
  const savePatientMutation = useSaveSecretaryPatientMutation();
  const buyPatientPackageMutation = useSecretaryBuyPackageMutation();
  const patients = data?.data ?? [];
  const packages = packagesData?.data ?? [];
  const meta = data?.meta ?? { page: 1, totalPages: 1, total: 0 };

  const getPatientUser = (patient) => patient.relationships?.user ?? {};
  const getPatientAttributes = (patient) => patient.attributes ?? {};

  const startCreate = () => {
    setSelectedPatient(null);
    setErrors({});
    setForm(emptyForm);
    setIsFormOpen(true);
  };

  const startEdit = (patient) => {
    const patientUser = getPatientUser(patient);
    const patientAttributes = getPatientAttributes(patient);
    const emergencyContact = patientAttributes.emergency_contact ?? {};

    setSelectedPatient(patient);
    setErrors({});
    setForm({
      first_name: patientUser?.first_name ?? "",
      last_name: patientUser?.last_name ?? "",
      email: patientUser?.email ?? "",
      phone_number: patientUser?.phone ?? "",
      password: "",
      date_of_birth: patientAttributes.date_of_birth ?? patientAttributes.personal_data?.date_of_birth ?? "",
      city: patientAttributes.city ?? patientAttributes.personal_data?.city ?? "",
      gender: patientAttributes.gender ?? patientAttributes.personal_data?.gender ?? "male",
      emergency_contact_name: emergencyContact.name ?? "",
      emergency_contact_relationship: emergencyContact.relationship ?? "",
      emergency_contact_phone_number: emergencyContact.phone_number ?? "",
      emergency_contact_email: emergencyContact.email ?? "",
      emergency_contact_city: emergencyContact.city ?? "",
      blood_type: patientAttributes.blood_type ?? patientAttributes.health_assessment?.blood_type ?? "A+",
      allergies: patientAttributes.allergies ?? patientAttributes.health_assessment?.allergies ?? "",
      chronic_condition: patientAttributes.chronic_diseases ?? patientAttributes.health_assessment?.chronic_condition ?? "",
      height: patientAttributes.height ?? patientAttributes.health_assessment?.height ?? "",
      weight: patientAttributes.weight ?? patientAttributes.health_assessment?.weight ?? "",
      smoking: normalizeHabit(patientAttributes.smoking ?? patientAttributes.smoking_status ?? patientAttributes.life_style?.smoking),
      alcohol: normalizeHabit(patientAttributes.alcohol ?? patientAttributes.alcohol_status ?? patientAttributes.life_style?.alcohol),
    });
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setSelectedPatient(null);
    setErrors({});
    setForm(emptyForm);
  };

  const closeBuyModal = () => {
    setBuyTargetPatient(null);
  };

  const openBuyModal = (patient) => {
    setBuyTargetPatient(patient);
  };

  const handleBuyPackage = async (selectedPackage) => {
    if (!buyTargetPatient) {
      return;
    }

    const response = await buyPatientPackageMutation.mutateAsync({
      patientId: buyTargetPatient.id,
      packageId: selectedPackage.id,
    });

    if (response?.data?.invoice_id) {
      setRecentInvoice({
        invoiceId: response.data.invoice_id,
        invoiceNumber: response.data.invoice_number,
      });
    }

    closeBuyModal();
  };

  const handleDownloadInvoice = async (invoiceId, invoiceNumber) => {
    await downloadApiFile(`/invoices/${invoiceId}/download`, `invoice_${invoiceNumber}.pdf`);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = validateForm(form);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length) {
      return;
    }

    savePatientMutation.mutate(
      {
        id: selectedPatient?.id,
        user: {
          first_name: form.first_name,
          last_name: form.last_name,
          email: form.email,
          phone: form.phone_number,
          password: form.password,
        },
        emergency_contact_name: form.emergency_contact_name,
        emergency_contact_phone: form.emergency_contact_phone_number,
        emergency_contact_relationship: form.emergency_contact_relationship,
        emergency_contact_email: form.emergency_contact_email,
        emergency_contact_city: form.emergency_contact_city,
        allergies: form.allergies.trim() || "No Allergies",
        chronic_diseases: form.chronic_condition.trim() || "No Chronic Condition",
        weight: form.weight,
        height: form.height,
        gender: form.gender,
        blood_type: form.blood_type,
        date_of_birth: form.date_of_birth,
        city: form.city,
        smoking: form.smoking,
        alcohol: form.alcohol,
      },
      { onSuccess: () => closeForm() },
    );
  };

  return (
    <>
      {isFormOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-medics-dark/70 p-4 backdrop-blur-sm"
          onClick={closeForm}
        >
          <div
            className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-[1.75rem] border border-medics-light/60 bg-medics-bg p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-medics-light/30 pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">Secretary desk</p>
                <h2 className="mt-1 text-xl font-black text-medics-dark">
                  {selectedPatient ? "Edit patient" : "Create patient account"}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeForm}
                className="rounded-xl border border-medics-light bg-medics-bg/40 px-4 py-2 text-sm font-bold text-medics-dark hover:bg-medics-light/20 transition-colors"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-8">
              {/* Personal Data Section */}
              <div>
                <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-medics-secondary mb-4">Personal Data</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                  <Field label="First name" error={errors.first_name}>
                    <input
                      value={form.first_name}
                      onChange={(event) => {
                        const nextForm = {
                          ...form,
                          first_name: event.target.value,
                        };
                        setForm(nextForm);
                        updateFieldError("first_name", nextForm);
                      }}
                      className="input"
                    />
                  </Field>
                  <Field label="Last name" error={errors.last_name}>
                    <input
                      value={form.last_name}
                      onChange={(event) => {
                        const nextForm = {
                          ...form,
                          last_name: event.target.value,
                        };
                        setForm(nextForm);
                        updateFieldError("last_name", nextForm);
                      }}
                      className="input"
                    />
                  </Field>
                  <Field label="Date of birth" error={errors.date_of_birth}>
                    <input
                      type="date"
                      value={form.date_of_birth}
                      onChange={(event) => {
                        const nextForm = {
                          ...form,
                          date_of_birth: event.target.value,
                        };
                        setForm(nextForm);
                        updateFieldError("date_of_birth", nextForm);
                      }}
                      className="input"
                    />
                  </Field>
                  <Field label="Phone number" error={errors.phone_number}>
                    <input
                      value={form.phone_number}
                      onChange={(event) => {
                        const nextForm = {
                          ...form,
                          phone_number: event.target.value,
                        };
                        setForm(nextForm);
                        updateFieldError("phone_number", nextForm);
                      }}
                      className="input"
                    />
                  </Field>
                  <Field label="City" error={errors.city}>
                    <input
                      value={form.city}
                      onChange={(event) => {
                        const nextForm = {
                          ...form,
                          city: event.target.value,
                        };
                        setForm(nextForm);
                        updateFieldError("city", nextForm);
                      }}
                      className="input"
                    />
                  </Field>
                  <Field label="Gender" error={errors.gender}>
                    <select
                      value={form.gender}
                      onChange={(event) => {
                        const nextForm = {
                          ...form,
                          gender: event.target.value,
                        };
                        setForm(nextForm);
                        updateFieldError("gender", nextForm);
                      }}
                      className="input"
                    >
                      <option value="male">male</option>
                      <option value="female">female</option>
                    </select>
                  </Field>
                </div>
              </div>

              {/* Account Section */}
              <div>
                <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-medics-secondary mb-4">Account</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                  <Field label="Email" error={errors.email}>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(event) => {
                        const nextForm = {
                          ...form,
                          email: event.target.value,
                        };
                        setForm(nextForm);
                        updateFieldError("email", nextForm);
                      }}
                      className="input"
                    />
                  </Field>
                  <Field label="Password" error={errors.password}>
                    <input
                      type="password"
                      value={form.password}
                      onChange={(event) => {
                        const nextForm = {
                          ...form,
                          password: event.target.value,
                        };
                        setForm(nextForm);
                        updateFieldError("password", nextForm);
                      }}
                      placeholder="Required for login"
                      className="input"
                    />
                  </Field>
                </div>
              </div>

              {/* Emergency Contact Section */}
              <div>
                <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-medics-secondary mb-4">Emergency Contact</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                  <Field label="Name" error={errors.emergency_contact_name}>
                    <input
                      value={form.emergency_contact_name}
                      onChange={(event) => {
                        const nextForm = {
                          ...form,
                          emergency_contact_name: event.target.value,
                        };
                        setForm(nextForm);
                        updateFieldError("emergency_contact_name", nextForm);
                      }}
                      className="input"
                    />
                  </Field>
                  <Field label="Relationship" error={errors.emergency_contact_relationship}>
                    <input
                      value={form.emergency_contact_relationship}
                      onChange={(event) => {
                        const nextForm = {
                          ...form,
                          emergency_contact_relationship: event.target.value,
                        };
                        setForm(nextForm);
                        updateFieldError("emergency_contact_relationship", nextForm);
                      }}
                      className="input"
                    />
                  </Field>
                  <Field label="Phone number" error={errors.emergency_contact_phone_number}>
                    <input
                      value={form.emergency_contact_phone_number}
                      onChange={(event) => {
                        const nextForm = {
                          ...form,
                          emergency_contact_phone_number: event.target.value,
                        };
                        setForm(nextForm);
                        updateFieldError("emergency_contact_phone_number", nextForm);
                      }}
                      className="input"
                    />
                  </Field>
                  <Field label="Email" error={errors.emergency_contact_email}>
                    <input
                      type="email"
                      value={form.emergency_contact_email}
                      onChange={(event) => {
                        const nextForm = {
                          ...form,
                          emergency_contact_email: event.target.value,
                        };
                        setForm(nextForm);
                        updateFieldError("emergency_contact_email", nextForm);
                      }}
                      className="input"
                    />
                  </Field>
                  <Field label="City" error={errors.emergency_contact_city}>
                    <input
                      value={form.emergency_contact_city}
                      onChange={(event) => {
                        const nextForm = {
                          ...form,
                          emergency_contact_city: event.target.value,
                        };
                        setForm(nextForm);
                        updateFieldError("emergency_contact_city", nextForm);
                      }}
                      className="input"
                    />
                  </Field>
                </div>
              </div>

              {/* Health Assessment Section */}
              <div>
                <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-medics-secondary mb-4">Health Assessment</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                  <Field label="Blood type" error={errors.blood_type}>
                    <select
                      value={form.blood_type}
                      onChange={(event) => {
                        const nextForm = {
                          ...form,
                          blood_type: event.target.value,
                        };
                        setForm(nextForm);
                        updateFieldError("blood_type", nextForm);
                      }}
                      className="input"
                    >
                      {bloodTypes.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Allergies" error={errors.allergies}>
                    <input
                      value={form.allergies}
                      onChange={(event) => {
                        const nextForm = {
                          ...form,
                          allergies: event.target.value,
                        };
                        setForm(nextForm);
                        updateFieldError("allergies", nextForm);
                      }}
                      className="input"
                    />
                  </Field>
                  <Field label="Chronic condition" error={errors.chronic_condition}>
                    <input
                      value={form.chronic_condition}
                      onChange={(event) => {
                        const nextForm = {
                          ...form,
                          chronic_condition: event.target.value,
                        };
                        setForm(nextForm);
                        updateFieldError("chronic_condition", nextForm);
                      }}
                      className="input"
                    />
                  </Field>
                  <Field label="Height (cm)" error={errors.height}>
                    <input
                      type="number"
                      value={form.height}
                      onChange={(event) => {
                        const nextForm = {
                          ...form,
                          height: event.target.value,
                        };
                        setForm(nextForm);
                        updateFieldError("height", nextForm);
                      }}
                      className="input"
                    />
                  </Field>
                  <Field label="Weight (kg)" error={errors.weight}>
                    <input
                      type="number"
                      value={form.weight}
                      onChange={(event) => {
                        const nextForm = {
                          ...form,
                          weight: event.target.value,
                        };
                        setForm(nextForm);
                        updateFieldError("weight", nextForm);
                      }}
                      className="input"
                    />
                  </Field>
                </div>
              </div>

              {/* Life Style Section */}
              <div>
                <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-medics-secondary mb-4">Life Style</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                  <Field label="Smoking" error={errors.smoking}>
                    <div className="grid grid-cols-3 gap-2">
                      {habitOptions.map((option) => {
                        const isSelected =
                          form.smoking?.toLowerCase() === option.toLowerCase();
                        return (
                          <button
                            key={option}
                            type="button"
                            onClick={() => {
                              const nextForm = {
                                ...form,
                                smoking: option,
                              };
                              setForm(nextForm);
                              updateFieldError("smoking", nextForm);
                            }}
                            className={`rounded-xl py-2.5 px-3 text-xs md:text-sm font-bold border transition-all ${
                              isSelected
                                ? "bg-linear-to-r from-medics-primary to-medics-secondary text-white border-transparent shadow-md shadow-medics-primary/20"
                                : "bg-medics-bg/40 text-medics-dark border-medics-light/60 hover:bg-medics-light/20"
                            }`}
                          >
                            {option}
                          </button>
                        );
                      })}
                    </div>
                  </Field>
                  <Field label="Alcohol" error={errors.alcohol}>
                    <div className="grid grid-cols-3 gap-2">
                      {habitOptions.map((option) => {
                        const isSelected =
                          form.alcohol?.toLowerCase() === option.toLowerCase();
                        return (
                          <button
                            key={option}
                            type="button"
                            onClick={() => {
                              const nextForm = {
                                ...form,
                                alcohol: option,
                              };
                              setForm(nextForm);
                              updateFieldError("alcohol", nextForm);
                            }}
                            className={`rounded-xl py-2.5 px-3 text-xs md:text-sm font-bold border transition-all ${
                              isSelected
                                ? "bg-linear-to-r from-medics-primary to-medics-secondary text-white border-transparent shadow-md shadow-medics-primary/20"
                                : "bg-medics-bg/40 text-medics-dark border-medics-light/60 hover:bg-medics-light/20"
                            }`}
                          >
                            {option}
                          </button>
                        );
                      })}
                    </div>
                  </Field>
                </div>
              </div>

              {/* Form Action Controls */}
              <div className="border-t border-medics-light/30 pt-4 space-y-2">
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-medics-primary to-medics-secondary px-4 py-3 text-sm font-bold text-white shadow-lg shadow-medics-primary/20 hover:opacity-95 transition-opacity"
                >
                  <Plus size={16} />
                  {selectedPatient ? "Update patient" : "Save patient"}
                </button>
                {selectedPatient && (
                  <button
                    type="button"
                    onClick={closeForm}
                    className="w-full rounded-2xl border border-medics-light/60 px-4 py-3 text-sm font-bold text-medics-dark bg-transparent hover:bg-medics-light/10 transition-colors"
                  >
                    Cancel edit
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="grid gap-4">
        {recentInvoice ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-medics-secondary/20 bg-medics-secondary/10 px-4 py-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">Purchase complete</p>
              <p className="mt-1 text-sm font-semibold text-medics-dark">Invoice #{recentInvoice.invoiceNumber}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleDownloadInvoice(recentInvoice.invoiceId, recentInvoice.invoiceNumber)}
                className="inline-flex items-center gap-2 rounded-2xl bg-linear-to-r from-medics-primary to-medics-secondary px-4 py-2 text-sm font-bold text-white"
              >
                <Download size={16} />
                Download invoice
              </button>
              <button
                type="button"
                onClick={() => setRecentInvoice(null)}
                className="rounded-2xl border border-medics-light/60 px-3 py-2 text-sm font-bold text-medics-dark"
              >
                Dismiss
              </button>
            </div>
          </div>
        ) : null}

        <PackageSelectionModal
          isOpen={Boolean(buyTargetPatient)}
          packages={packages}
          patientName={buyTargetPatient ? `${buyTargetPatient.relationships?.user?.first_name ?? ""} ${buyTargetPatient.relationships?.user?.last_name ?? ""}`.trim() : "this patient"}
          actionLabel="buy"
          title="Buy package"
          description="Select a package to add credits to the patient wallet."
          confirmQuestion={buyTargetPatient ? `Are you sure you want to buy a package for ${buyTargetPatient.relationships?.user?.first_name ?? "this"} ${buyTargetPatient.relationships?.user?.last_name ?? "patient"}?` : undefined}
          onClose={closeBuyModal}
          onConfirm={handleBuyPackage}
        />

        <section className="space-y-4">
          <div className="rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">Patients</p>
                <h2 className="mt-1 text-xl font-black text-medics-dark">Search, open profiles, and create accounts</h2>
              </div>
              <button
                onClick={startCreate}
                className="inline-flex items-center gap-2 rounded-2xl bg-linear-to-r from-medics-secondary to-medics-primary px-4 py-3 text-sm font-bold text-white shadow-lg shadow-medics-primary/20"
              >
                <Plus size={16} />
                New patient
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <div className="flex min-w-72 flex-1 items-center rounded-2xl border border-medics-light/60 bg-medics-bg/35">
                <Search size={16} className="ml-4 text-medics-accent" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search patients by name or email..."
                  className="w-full bg-transparent px-3 py-3 text-sm outline-none text-medics-dark"
                />
              </div>
              <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/35 px-4 py-3 text-sm font-semibold text-medics-dark">
                Total: {meta.total}
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
            <table className="min-w-full divide-y divide-medics-light/50">
              <thead className="bg-medics-bg/55">
                <tr className="text-left text-xs font-bold uppercase tracking-[0.16em] text-medics-secondary">
                  <th className="px-4 py-3">Patient</th>
                  <th className="px-4 py-3">Account</th>
                  <th className="px-4 py-3">Wallet</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-medics-light/40 bg-medics-bg/20">
                {isLoading ? (
                  <tr>
                    <td colSpan="4" className="px-4 py-8 text-center text-sm font-semibold text-medics-accent">
                      Loading patients...
                    </td>
                  </tr>
                ) : patients.length ? (
                  patients.map((patient) => {
                    const patientUser = patient.relationships?.user ?? {};
                    const attrs = patient.attributes ?? {};

                    return (
                      <tr
                        key={patient.id}
                        onClick={() => navigate(`/secretary/patients/${patient.id}`)}
                        className="cursor-pointer text-sm text-medics-dark transition-colors hover:bg-medics-primary/8"
                      >
                        <td className="px-4 py-4">
                          <p className="font-bold">{patientUser.first_name} {patientUser.last_name}</p>
                          <p className="text-xs text-medics-accent">{patientUser.email}</p>
                        </td>
                        <td className="px-4 py-4">
                          <p className="font-semibold">{patientUser.user_status ?? "-"}</p>
                          <p className="text-xs text-medics-accent">Appointments: {attrs.appointments_count ?? 0}</p>
                        </td>
                        <td className="px-4 py-4 font-semibold">${attrs.wallet_balance ?? patientUser.wallet_balance ?? "0.00"}</td>
                        <td className="px-4 py-4">
                          <div className="flex flex-wrap gap-2">
                            <button
                              onClick={(event) => { event.stopPropagation(); openBuyModal(patient); }}
                              className="inline-flex items-center gap-1 rounded-xl border border-medics-secondary/40 bg-medics-secondary/10 px-3 py-2 text-xs font-bold text-medics-dark"
                            >
                              <ShoppingCart size={14} />
                              Buy
                            </button>
                            <button
                              onClick={(event) => { event.stopPropagation(); navigate(`/secretary/patients/${patient.id}/appointments`); }}
                              className="inline-flex items-center gap-1 rounded-xl border border-medics-secondary/40 bg-medics-secondary/10 px-3 py-2 text-xs font-bold text-medics-dark"
                            >
                              <CalendarDays size={14} />
                              Appointments
                            </button>
                            <button
                              onClick={(event) => { event.stopPropagation(); navigate(`/secretary/patients/${patient.id}/invoices`); }}
                              className="inline-flex items-center gap-1 rounded-xl border border-medics-secondary/40 bg-medics-secondary/10 px-3 py-2 text-xs font-bold text-medics-dark"
                            >
                              <ReceiptText size={14} />
                              Invoice
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="4" className="px-4 py-8 text-center text-sm font-semibold text-medics-accent">
                      No patients found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            <div className="mt-4 flex items-center justify-between">
              <button
                disabled={meta.page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                className="rounded-xl border border-medics-light/60 px-3 py-2 text-sm font-semibold text-medics-dark disabled:opacity-40"
              >
                Previous
              </button>
              <button
                disabled={meta.page >= meta.totalPages}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-xl border border-medics-light/60 px-3 py-2 text-sm font-semibold text-medics-dark disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}

function Field({ label, error, children }) {
  return (
    <label className="block space-y-1.5 w-full">
      <span className="ml-1 text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">
        {label}
      </span>
      <div className="w-full relative">{children}</div>
      {error ? <span className="ml-1 block text-xs font-medium text-red-500">{error}</span> : null}
    </label>
  );
}
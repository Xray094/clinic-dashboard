import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowDown,
  ArrowDownUp,
  ArrowUp,
  CalendarDays,
  Check,
  ChevronDown,
  MessageSquare,
  Plus,
  Search,
  PencilLine,
  Trash2,
} from "lucide-react";
import {
  useDeleteDoctorMutation,
  useDoctorsQuery,
  useSaveDoctorMutation,
} from "../../repos/adminRepo";
import {
  doctorCreateSchema,
  doctorEditSchema,
} from "../../schemas/doctorSchema";

const emptyForm = {
  user: {
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    password: "",
  },
  specialization: "General Practitioner",
  bio: "",
  education: "",
  certification: "",
  years_of_experience: 1,
  session_price: "25.00",
  license_number: "",
  gender: "male",
  photo: null,
};

const specializationOptions = [
  "General Practitioner",
  "Cardiologist",
  "Pulmonologist",
  "Gastroenterologist",
  "Otolaryngologist",
  "Dentist",
  "Ophthalmologist",
  "Urologist",
  "Hepatologist",
  "Traumatologist",
  "Gynecologist",
  "Neurologist",
  "Geneticist",
  "Radiologist",
  "Pathologist",
];

const getDoctorUser = (doctor) =>
  doctor.user ?? doctor.relationships?.user ?? null;
const getDoctorAttributes = (doctor) => doctor.attributes ?? doctor;

export default function AdminDoctorsPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [selectedSpecializations, setSelectedSpecializations] = useState([]);
  const [genderFilter, setGenderFilter] = useState("");
  const [walletBalanceFilter, setWalletBalanceFilter] = useState("");
  const [specializationOpen, setSpecializationOpen] = useState(false);
  const [genderOpen, setGenderOpen] = useState(false);
  const [sessionPriceSort, setSessionPriceSort] = useState("none");
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [errors, setErrors] = useState({});

  const validationSchema = selectedDoctor
    ? doctorEditSchema
    : doctorCreateSchema;

  const validateForm = (nextForm, onlyField = null) => {
    const result = validationSchema.safeParse({
      user: {
        first_name: nextForm.user.first_name,
        last_name: nextForm.user.last_name,
        email: nextForm.user.email,
        phone: nextForm.user.phone,
        password: nextForm.user.password,
      },
      specialization: nextForm.specialization,
      bio: nextForm.bio,
      education: nextForm.education,
      certification: nextForm.certification,
      years_of_experience:
        nextForm.years_of_experience === ""
          ? undefined
          : Number(nextForm.years_of_experience),
      session_price:
        nextForm.session_price === ""
          ? undefined
          : Number(nextForm.session_price),
      license_number: nextForm.license_number,
      gender: nextForm.gender,
      photo: nextForm.photo,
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

      if (onlyField.startsWith("user.")) {
        const [, childField] = onlyField.split(".");
        return { user: { [childField]: fieldIssue.message } };
      }

      return { [onlyField]: fieldIssue.message };
    }

    return result.error.issues.reduce((accumulator, issue) => {
      const fieldPath = issue.path;

      if (fieldPath[0] === "user") {
        accumulator.user ??= {};
        if (!accumulator.user[fieldPath[1]]) {
          accumulator.user[fieldPath[1]] = issue.message;
        }
        return accumulator;
      }

      if (!accumulator[fieldPath[0]]) {
        accumulator[fieldPath[0]] = issue.message;
      }
      return accumulator;
    }, {});
  };

  const updateFieldError = (fieldPath, nextForm) => {
    const nextFieldErrors = validateForm(nextForm, fieldPath);

    setErrors((current) => {
      const updated = {
        ...current,
        user: current.user ? { ...current.user } : undefined,
      };

      if (fieldPath.startsWith("user.")) {
        const [, childField] = fieldPath.split(".");
        if (nextFieldErrors.user?.[childField]) {
          updated.user = {
            ...(updated.user ?? {}),
            [childField]: nextFieldErrors.user[childField],
          };
        } else if (updated.user) {
          delete updated.user[childField];
          if (!Object.keys(updated.user).length) {
            delete updated.user;
          }
        }

        return updated;
      }

      if (nextFieldErrors[fieldPath]) {
        updated[fieldPath] = nextFieldErrors[fieldPath];
      } else {
        delete updated[fieldPath];
      }

      return updated;
    });
  };

  const params = {
    page,
    search,
    specialization: selectedSpecializations.length
      ? selectedSpecializations.join(",")
      : undefined,
    gender: genderFilter || undefined,
    wallet_balance: walletBalanceFilter || undefined,
  };
  const { data, isLoading } = useDoctorsQuery(params);
  const saveDoctorMutation = useSaveDoctorMutation();
  const deleteDoctorMutation = useDeleteDoctorMutation();

  const doctors = useMemo(() => {
    const nextDoctors = data?.data ?? [];

    if (sessionPriceSort === "none") {
      return nextDoctors;
    }

    return [...nextDoctors].sort((leftDoctor, rightDoctor) => {
      const leftPrice = Number(
        getDoctorAttributes(leftDoctor)?.session_price ??
          getDoctorUser(leftDoctor)?.session_price ??
          0,
      );
      const rightPrice = Number(
        getDoctorAttributes(rightDoctor)?.session_price ??
          getDoctorUser(rightDoctor)?.session_price ??
          0,
      );

      return sessionPriceSort === "asc"
        ? leftPrice - rightPrice
        : rightPrice - leftPrice;
    });
  }, [data?.data, sessionPriceSort]);

  const meta = data?.meta ?? { page: 1, totalPages: 1, total: 0 };

  const clearFilters = () => {
    setSelectedSpecializations([]);
    setGenderFilter("");
    setWalletBalanceFilter("");
    setSessionPriceSort("none");
    setSpecializationOpen(false);
    setGenderOpen(false);
    setPage(1);
  };

  const toggleSpecialization = (specialization) => {
    setSelectedSpecializations((current) =>
      current.includes(specialization)
        ? current.filter((item) => item !== specialization)
        : [...current, specialization],
    );
    setPage(1);
  };

  const cycleSessionPriceSort = () => {
    setSessionPriceSort((current) =>
      current === "none" ? "desc" : current === "desc" ? "asc" : "none",
    );
  };

  const startCreate = () => {
    setSelectedDoctor(null);
    setErrors({});
    setForm({
      ...emptyForm,
      photo: null,
    });
    setIsFormOpen(true);
  };

  const startEdit = (doctor) => {
    const doctorUser = getDoctorUser(doctor);
    const doctorAttributes = getDoctorAttributes(doctor);

    setSelectedDoctor(doctor);
    setErrors({});
    setForm({
      user: {
        id: doctorUser?.id,
        first_name: doctorUser?.first_name ?? "",
        last_name: doctorUser?.last_name ?? "",
        email: doctorUser?.email ?? "",
        phone: doctorUser?.phone ?? "",
        password: "",
      },
      specialization: doctorAttributes.specialization ?? "General Practitioner",
      bio: doctorAttributes.bio ?? "",
      education: doctorAttributes.education ?? "",
      certification: doctorAttributes.certification ?? "",
      years_of_experience: doctorAttributes.years_of_experience ?? 1,
      session_price: doctorAttributes.session_price ?? "25.00",
      license_number: doctorAttributes.license_number ?? "",
      gender: doctorAttributes.gender ?? "male",
      photo: null,
    });
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setSelectedDoctor(null);
    setErrors({});
    setForm(emptyForm);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = validateForm(form);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length) {
      return;
    }

    saveDoctorMutation.mutate(
      {
        id: selectedDoctor?.id,
        user: form.user,
        specialization: form.specialization,
        bio: form.bio,
        education: form.education,
        certification: form.certification,
        years_of_experience: form.years_of_experience,
        session_price: form.session_price,
        license_number: form.license_number,
        gender: form.gender,
        photo: form.photo,
      },
      {
        onSuccess: () => {
          closeForm();
        },
      },
    );
  };

  return (
    <>
      {isFormOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={closeForm}
        >
          <div
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-[1.75rem] border border-medics-light/60 bg-medics-bg p-5 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">
                  Doctor management
                </p>
                <h2 className="mt-1 text-xl font-black text-medics-dark">
                  {selectedDoctor
                    ? "Edit doctor account"
                    : "Create doctor account"}
                </h2>
                <p className="mt-1 text-sm font-medium text-medics-accent">
                  Manage contact details, specialization, and account settings.
                </p>
              </div>
              <button
                type="button"
                onClick={closeForm}
                className="rounded-2xl border border-medics-light/60 px-3 py-2 text-sm font-bold text-medics-dark"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <FieldGroup label="First name" error={errors.user?.first_name}>
                <input
                  value={form.user.first_name}
                  onChange={(event) => {
                    const nextForm = {
                      ...form,
                      user: {
                        ...form.user,
                        first_name: event.target.value,
                      },
                    };
                    setForm(nextForm);
                    updateFieldError("user.first_name", nextForm);
                  }}
                  className="input"
                />
              </FieldGroup>
              <FieldGroup label="Last name" error={errors.user?.last_name}>
                <input
                  value={form.user.last_name}
                  onChange={(event) => {
                    const nextForm = {
                      ...form,
                      user: {
                        ...form.user,
                        last_name: event.target.value,
                      },
                    };
                    setForm(nextForm);
                    updateFieldError("user.last_name", nextForm);
                  }}
                  className="input"
                />
              </FieldGroup>
              <FieldGroup label="Email" error={errors.user?.email}>
                <input
                  type="email"
                  value={form.user.email}
                  onChange={(event) => {
                    const nextForm = {
                      ...form,
                      user: {
                        ...form.user,
                        email: event.target.value,
                      },
                    };
                    setForm(nextForm);
                    updateFieldError("user.email", nextForm);
                  }}
                  className="input"
                />
              </FieldGroup>
              <FieldGroup label="Phone" error={errors.user?.phone}>
                <input
                  value={form.user.phone}
                  onChange={(event) => {
                    const nextForm = {
                      ...form,
                      user: {
                        ...form.user,
                        phone: event.target.value,
                      },
                    };
                    setForm(nextForm);
                    updateFieldError("user.phone", nextForm);
                  }}
                  className="input"
                />
              </FieldGroup>
              <FieldGroup label="Password" error={errors.user?.password}>
                <input
                  value={form.user.password}
                  onChange={(event) => {
                    const nextForm = {
                      ...form,
                      user: {
                        ...form.user,
                        password: event.target.value,
                      },
                    };
                    setForm(nextForm);
                    updateFieldError("user.password", nextForm);
                  }}
                  placeholder={
                    selectedDoctor
                      ? "Leave empty to keep current password"
                      : "Required for login"
                  }
                  className="input"
                />
              </FieldGroup>
              <FieldGroup label="Specialization" error={errors.specialization}>
                <select
                  value={form.specialization}
                  onChange={(event) => {
                    const nextForm = {
                      ...form,
                      specialization: event.target.value,
                    };
                    setForm(nextForm);
                    updateFieldError("specialization", nextForm);
                  }}
                  className="input"
                >
                  {specializationOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </FieldGroup>
              <FieldGroup label="Education" error={errors.education}>
                <input
                  value={form.education}
                  onChange={(event) => {
                    const nextForm = {
                      ...form,
                      education: event.target.value,
                    };
                    setForm(nextForm);
                    updateFieldError("education", nextForm);
                  }}
                  className="input"
                />
              </FieldGroup>
              <FieldGroup label="Certification" error={errors.certification}>
                <input
                  value={form.certification}
                  onChange={(event) => {
                    const nextForm = {
                      ...form,
                      certification: event.target.value,
                    };
                    setForm(nextForm);
                    updateFieldError("certification", nextForm);
                  }}
                  className="input"
                />
              </FieldGroup>
              <FieldGroup
                label="Years of experience"
                error={errors.years_of_experience}
              >
                <input
                  type="number"
                  min="0"
                  value={form.years_of_experience}
                  onChange={(event) => {
                    const nextForm = {
                      ...form,
                      years_of_experience: event.target.value,
                    };
                    setForm(nextForm);
                    updateFieldError("years_of_experience", nextForm);
                  }}
                  className="input"
                />
              </FieldGroup>
              <FieldGroup label="Session price" error={errors.session_price}>
                <input
                  value={form.session_price}
                  onChange={(event) => {
                    const nextForm = {
                      ...form,
                      session_price: event.target.value,
                    };
                    setForm(nextForm);
                    updateFieldError("session_price", nextForm);
                  }}
                  className="input"
                />
              </FieldGroup>
              <FieldGroup label="License number" error={errors.license_number}>
                <input
                  value={form.license_number}
                  onChange={(event) => {
                    const nextForm = {
                      ...form,
                      license_number: event.target.value,
                    };
                    setForm(nextForm);
                    updateFieldError("license_number", nextForm);
                  }}
                  className="input"
                />
              </FieldGroup>
              <FieldGroup label="Gender" error={errors.gender}>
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
              </FieldGroup>
              <FieldGroup label="Bio" error={errors.bio}>
                <textarea
                  rows="4"
                  value={form.bio}
                  onChange={(event) => {
                    const nextForm = {
                      ...form,
                      bio: event.target.value,
                    };
                    setForm(nextForm);
                    updateFieldError("bio", nextForm);
                  }}
                  className="input"
                />
              </FieldGroup>
              <FieldGroup label="Doctor photo" error={errors.photo}>
                <input
                  type="file"
                  accept="image/*"
                  className="input"
                  onChange={(event) => {
                    const nextForm = {
                      ...form,
                      photo: event.target.files?.[0] ?? null,
                    };
                    setForm(nextForm);
                    updateFieldError("photo", nextForm);
                  }}
                />
                <p className="mt-1 text-xs font-semibold text-medics-accent">
                  {selectedDoctor
                    ? "Upload to replace current photo"
                    : "Required for create"}
                </p>
              </FieldGroup>

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-medics-primary to-medics-secondary px-4 py-3 text-sm font-bold text-white shadow-lg shadow-medics-primary/20"
              >
                <Plus size={16} />
                {selectedDoctor ? "Update doctor" : "Save doctor"}
              </button>
            </form>
          </div>
        </div>
      )}

      <div className="grid gap-4">
        <section className="space-y-4">
          <div className="rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">
                  Doctor accounts
                </p>
                <h2 className="mt-1 text-xl font-black text-medics-dark">
                  Create, edit, and delete doctors
                </h2>
              </div>
              <button
                onClick={startCreate}
                className="inline-flex items-center gap-2 rounded-2xl bg-linear-to-r from-medics-primary to-medics-secondary px-4 py-3 text-sm font-bold text-white shadow-lg shadow-medics-primary/20"
              >
                <Plus size={16} />
                Create Doctor
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <div className="flex min-w-72 flex-1 items-center rounded-2xl border border-medics-light/60 bg-medics-bg/55">
                <Search size={16} className="ml-4 text-medics-secondary" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search doctors by name or specialization..."
                  maxLength={255}
                  className="w-full bg-transparent px-3 py-3 text-sm outline-none text-medics-dark placeholder:text-medics-accent/70"
                />
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setGenderOpen(false);
                    setSpecializationOpen((current) => !current);
                  }}
                  className="inline-flex min-w-72 items-center justify-between gap-3 rounded-2xl border border-medics-light/60 bg-medics-bg/55 px-4 py-3 text-sm font-semibold text-medics-dark transition-all hover:border-medics-secondary/80"
                >
                  <span className="truncate text-left">
                    {selectedSpecializations.length
                      ? `${selectedSpecializations.length} specialization${selectedSpecializations.length === 1 ? "" : "s"} selected`
                      : "Specialization"}
                  </span>
                  <ChevronDown
                    size={16}
                    className={`shrink-0 transition-transform ${specializationOpen ? "rotate-180" : ""}`}
                  />
                </button>

                {specializationOpen && (
                  <div className="absolute left-0 z-20 mt-2 w-88 rounded-3xl border border-medics-light/70 bg-medics-bg/95 p-3 shadow-2xl backdrop-blur-sm">
                    <p className="px-2 pb-2 text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">
                      Pick specializations
                    </p>
                    <div className="max-h-64 overflow-auto pr-1">
                      {specializationOptions.map((option) => {
                        const checked =
                          selectedSpecializations.includes(option);

                        return (
                          <label
                            key={option}
                            className="flex cursor-pointer items-center justify-between rounded-2xl px-3 py-2 text-sm font-semibold text-medics-dark transition-colors hover:bg-medics-primary/8"
                          >
                            <span>{option}</span>
                            <span
                              className={`grid h-5 w-5 place-items-center rounded-full border ${checked ? "border-medics-primary bg-medics-primary text-white" : "border-medics-light/70 bg-medics-bg/70 text-transparent"}`}
                            >
                              <Check size={12} />
                            </span>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleSpecialization(option)}
                              className="sr-only"
                            />
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setSpecializationOpen(false);
                    setGenderOpen((current) => !current);
                  }}
                  className="inline-flex min-w-48 items-center justify-between gap-3 rounded-2xl border border-medics-light/60 bg-medics-bg/55 px-4 py-3 text-sm font-semibold text-medics-dark transition-all hover:border-medics-secondary/80"
                >
                  <span>
                    {genderFilter
                      ? genderFilter[0].toUpperCase() + genderFilter.slice(1)
                      : "Any gender"}
                  </span>
                  <ChevronDown
                    size={16}
                    className={`shrink-0 transition-transform ${genderOpen ? "rotate-180" : ""}`}
                  />
                </button>

                {genderOpen && (
                  <div className="absolute left-0 z-20 mt-2 w-48 rounded-3xl border border-medics-light/70 bg-medics-bg/95 p-2 shadow-2xl backdrop-blur-sm">
                    {[
                      { value: "", label: "Any gender" },
                      { value: "male", label: "Male" },
                      { value: "female", label: "Female" },
                    ].map((option) => (
                      <button
                        key={option.label}
                        type="button"
                        onClick={() => {
                          setGenderFilter(option.value);
                          setGenderOpen(false);
                          setPage(1);
                        }}
                        className={`flex w-full items-center justify-between rounded-2xl px-3 py-2 text-left text-sm font-semibold transition-colors hover:bg-medics-primary/8 ${genderFilter === option.value ? "text-medics-primary" : "text-medics-dark"}`}
                      >
                        <span>{option.label}</span>
                        {genderFilter === option.value ? (
                          <Check size={14} />
                        ) : null}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/35 px-4 py-3 text-sm font-semibold text-medics-dark">
                Total: {meta.total}
              </div>
              <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/35 px-4 py-3 text-sm font-semibold text-medics-dark">
                Page {meta.page} / {meta.totalPages}
              </div>
              <button
                onClick={clearFilters}
                className="rounded-2xl border border-medics-light/60 bg-medics-bg/55 px-4 py-3 text-sm font-bold text-medics-dark transition-all hover:border-medics-secondary/80"
              >
                Clear
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
            <table className="min-w-full divide-y divide-medics-light/50">
              <thead className="bg-medics-bg/55">
                <tr className="text-left text-xs font-bold uppercase tracking-[0.16em] text-medics-secondary">
                  <th className="px-4 py-3">Doctor</th>
                  <th className="px-4 py-3">Specialization</th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={cycleSessionPriceSort}
                      className="inline-flex items-center gap-2 rounded-xl border border-medics-light/60 bg-medics-bg/35 px-3 py-2 text-left text-xs font-bold uppercase tracking-[0.16em] text-medics-secondary transition-all hover:border-medics-secondary/80 hover:text-medics-dark"
                    >
                      <span>Session price</span>
                      {sessionPriceSort === "none" ? (
                        <ArrowDownUp size={14} />
                      ) : sessionPriceSort === "desc" ? (
                        <ArrowDown size={14} />
                      ) : (
                        <ArrowUp size={14} />
                      )}
                    </button>
                  </th>
                  <th className="px-4 py-3">Metrics</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-medics-light/40 bg-medics-bg/20">
                {isLoading ? (
                  <tr>
                    <td
                      colSpan="5"
                      className="px-4 py-8 text-center text-sm font-semibold text-medics-accent"
                    >
                      Loading doctors...
                    </td>
                  </tr>
                ) : doctors.length ? (
                  doctors.map((doctor) => (
                    <tr
                      key={doctor.id}
                      onClick={() =>
                        navigate(`/admin/doctors/${doctor.id}/profile`)
                      }
                      className="cursor-pointer text-sm text-medics-dark transition-colors hover:bg-medics-primary/8"
                    >
                      <td className="px-4 py-4">
                        <p className="font-bold">
                          {getDoctorUser(doctor)?.first_name}{" "}
                          {getDoctorUser(doctor)?.last_name}
                        </p>
                        <p className="text-xs text-medics-accent">
                          {getDoctorUser(doctor)?.email}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        {getDoctorAttributes(doctor)?.specialization}
                      </td>
                      <td className="px-4 py-4 font-semibold text-medics-dark">
                        $
                        {Number(
                          getDoctorAttributes(doctor)?.session_price ?? 0,
                        ).toFixed(2)}
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-semibold">
                          Status:{" "}
                          {getDoctorAttributes(doctor)?.status ??
                            getDoctorUser(doctor)?.user_status ??
                            "-"}
                        </p>
                        <p className="text-xs text-medics-accent">
                          Wallet: $
                          {getDoctorAttributes(doctor)?.wallet_balance ??
                            getDoctorUser(doctor)?.wallet_balance ??
                            "0.00"}
                        </p>
                        <p className="text-xs text-medics-accent">
                          Appointments:{" "}
                          {getDoctorAttributes(doctor)?.appointments_count ?? 0}{" "}
                        </p>
                        <p className="text-xs text-medics-accent">
                          Rating:{" "}
                          {Number(
                            getDoctorAttributes(doctor)?.rating_average ?? 0,
                          ).toFixed(1)}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap gap-2">
                          {!["Pathologist", "Radiologist"].includes(
                            getDoctorAttributes(doctor)?.specialization,
                          ) && (
                            <button
                              onClick={(event) => {
                                event.stopPropagation();
                                navigate(`/admin/schedules/${doctor.id}`);
                              }}
                              className="inline-flex items-center gap-1 rounded-xl border border-medics-light/60 px-3 py-2 text-xs font-bold text-medics-dark"
                            >
                              <CalendarDays size={14} />
                              Schedule
                            </button>
                          )}
                          {!["Pathologist", "Radiologist"].includes(
                            getDoctorAttributes(doctor)?.specialization,
                          ) && (
                            <button
                              onClick={(event) => {
                                event.stopPropagation();
                                navigate(`/admin/doctors/${doctor.id}/reviews`);
                              }}
                              className="inline-flex items-center gap-1 rounded-xl border border-medics-light/60 px-3 py-2 text-xs font-bold text-medics-dark"
                            >
                              <MessageSquare size={14} />
                              Reviews
                            </button>
                          )}
                          <button
                            onClick={(event) => {
                              event.stopPropagation();
                              startEdit(doctor);
                            }}
                            className="inline-flex items-center gap-1 rounded-xl border border-medics-light/60 px-3 py-2 text-xs font-bold text-medics-dark"
                          >
                            <PencilLine size={14} />
                            Edit
                          </button>
                          <button
                            onClick={(event) => {
                              event.stopPropagation();
                              deleteDoctorMutation.mutate(doctor.id);
                            }}
                            className="inline-flex items-center gap-1 rounded-xl border border-red-400/40 bg-red-500/10 px-3 py-2 text-xs font-bold text-medics-delete"
                          >
                            <Trash2 size={14} />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan="5"
                      className="px-4 py-8 text-center text-sm font-semibold text-medics-accent"
                    >
                      No doctors found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            <div className="mt-4 flex items-center justify-between gap-3 text-sm font-semibold text-medics-accent">
              <button
                disabled={meta.page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                className="rounded-xl border border-medics-light/60 px-3 py-2 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                disabled={meta.page >= meta.totalPages}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-xl border border-medics-light/60 px-3 py-2 disabled:opacity-40"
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

function FieldGroup({ label, error, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="ml-1 text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">
        {label}
      </span>
      {children}
      {error ? (
        <span className="ml-1 block text-xs font-medium text-red-500">
          {error}
        </span>
      ) : null}
    </label>
  );
}

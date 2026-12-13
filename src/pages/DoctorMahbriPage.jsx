import React, { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  UserCircle2,
  LoaderCircle,
  Upload,
  ArrowLeft,
  BriefcaseMedical,
  GraduationCap,
  BadgeCheck,
  Timer,
  IdCard,
  Wallet,
  Mail,
  Phone,
  Image as ImageIcon,
  FileText,
  Stethoscope,
  LogOut,
  Sun,
  Moon,
  Search,
  Users,
} from "lucide-react";
import { useAuthStore } from "../store/useAuthStore";
import { useDoctorProfile, useDoctorSummaryQuery } from "../repos/doctorRepo";
import { usePatientsQuery, usePatientByIdQuery } from "../repos/patientRepo";
import {
  usePatientXraysQuery,
  usePatientMedicalTestsQuery,
  useUploadXrayMutation,
  useUploadMedicalTestsMutation,
} from "../repos/patientMediaRepo";
import PatientProfileCard, { formatMediaTimestamp } from "../components/PatientProfileCard";
import { toast } from "react-toastify";

// Simple child component inline declaration for context architecture safety
function InfoRow({ icon, label, value }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-medics-light/40 bg-medics-bg/20 p-3">
      <div className="text-medics-accent">{icon}</div>
      <div>
        <p className="text-[10px] font-bold uppercase tracking-wider text-medics-accent">{label}</p>
        <p className="text-sm font-bold text-medics-dark">{value || "N/A"}</p>
      </div>
    </div>
  );
}

export default function DoctorPatientListPage({ spec }) {
  const location = useLocation();
  const [activeTab, setActiveTab] = useState("patients");
  const [selectedPatientId, setSelectedPatientId] = useState(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [summarySearch, setSummarySearch] = useState("");
  const [theme, setTheme] = useState("dark");
  const fileInputRef = useRef(null);

  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const isXRay = spec === "x-ray";
  const pageTitle = isXRay ? "X-Ray Patients" : "Medical Tests Patients";

  // Light/Dark Theme Controller initialization
  useEffect(() => {
    const savedTheme = localStorage.getItem("medics-theme");
    const nextTheme = savedTheme === "light" ? "light" : "dark";
    setTheme(nextTheme);
    if (nextTheme === "light") {
      document.documentElement.setAttribute("data-theme", "light");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
  }, []);

  useEffect(() => {
    if (location.state?.openSummary) {
      setActiveTab("summary");
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location, navigate]);

  const toggleTheme = () => {
    setTheme((currentTheme) => {
      const nextTheme = currentTheme === "dark" ? "light" : "dark";
      localStorage.setItem("medics-theme", nextTheme);
      if (nextTheme === "light") {
        document.documentElement.setAttribute("data-theme", "light");
      } else {
        document.documentElement.removeAttribute("data-theme");
      }
      return nextTheme;
    });
  };

  const handleLogout = () => {
    logout();
    navigate("/", { replace: true });
  };

  // Get doctor profile data
  const profileDoctorId =
    user?.relationships?.doctor?.id ??
    user?.relationships?.doctor?.attributes?.id ??
    user?.doctor_id ??
    user?.attributes?.doctor_id ??
    null;

  const { data: doctorData, isLoading: doctorLoading } = useDoctorProfile(profileDoctorId);

  const { data: summaryData, isLoading: summaryLoading } = useDoctorSummaryQuery(summarySearch);
  const summaryPatients = summaryData?.data.data?.patients ?? [];

  // Get patients list
  const { data: patientsData, isLoading: patientsLoading } = usePatientsQuery();
  
  // Extract data root safely depending on JSON:API Resource Wrappers
  const patientsList = Array.isArray(patientsData) ? patientsData : patientsData?.data || [];

  // Filter patients dynamically on client side using the search state
  const filteredPatients = patientsList.filter((p) => {
    // FIXED: Accessing object directly instead of array [0] matching payload root structure
    const patientUser = p.relationships?.user;
    const fullName = `${patientUser?.first_name ?? ""} ${patientUser?.last_name ?? ""}`.toLowerCase();
    return fullName.includes(searchTerm.toLowerCase());
  });

  // Get selected patient data
  const { data: singlePatientData } = usePatientByIdQuery(selectedPatientId);
  const selectedPatient = singlePatientData?.data || singlePatientData; // Handles single nested payloads
  
  // FIXED: Object mapping instead of array access
  const selectedPatientUser = selectedPatient?.relationships?.user;
  const selectedPatientAttrs = selectedPatient?.attributes;

  // Get patient media based on specialization
  const { data: xrays, refetch: refetchXrays } = usePatientXraysQuery(selectedPatientId);
  const { data: medicalTests, refetch: refetchMedicalTests } = usePatientMedicalTestsQuery(selectedPatientId);

  // Upload mutations
  const uploadXrayMutation = useUploadXrayMutation();
  const uploadMedicalTestsMutation = useUploadMedicalTestsMutation();
  const uploadMutation = isXRay ? uploadXrayMutation : uploadMedicalTestsMutation;

  // Extract doctor info
  const doctor = doctorData?.data;
  const doctorDetails = doctor?.attributes;
  const doctorAccount = doctor?.relationships?.user;
  const doctorFullName = [doctorAccount?.first_name, doctorAccount?.last_name].filter(Boolean).join(" ");
  const doctorImageUrl = doctorDetails?.photo_url ?? null;

  const handleSelectPatient = (patientId) => {
    setSelectedPatientId(patientId);
  };

  const handleBackToList = () => {
    setSelectedPatientId(null);
  };

  const handleUploadClick = () => {
    setShowUploadModal(true);
  };

  const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      setUploadingImage(file);
    }
  };

  const handleUpload = async () => {
    if (!uploadingImage || !selectedPatientId) return;

    const refetch = isXRay ? refetchXrays : refetchMedicalTests;

    try {
      await uploadMutation.mutateAsync({
        patientId: selectedPatientId,
        image: uploadingImage,
      });
      await refetch();
      toast.success(`${isXRay ? "X-ray" : "Medical test"} uploaded successfully!`);
      setShowUploadModal(false);
      setUploadingImage(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || `Failed to upload ${isXRay ? "x-ray" : "medical test"}`);
    }
  };

  return (
    <main
      className={`h-screen w-full overflow-hidden bg-linear-to-br ${
        theme === "light"
          ? "from-medics-bg via-white to-medics-light/60"
          : "from-medics-bg via-[#122425] to-[#183638]"
      }`}
    >
      <div className="grid h-full w-full gap-4 p-4 lg:grid-cols-[280px_1fr]">
        {/* SIDEBAR NAVIGATION PANEL */}
        <aside className="flex h-full flex-col rounded-3xl border border-medics-light/70 bg-medics-bg/70 p-5 shadow-2xl backdrop-blur-sm justify-between">
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-medics-light/40 pb-4">
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-linear-to-br from-medics-primary to-medics-secondary text-white shadow-md">
                  <Stethoscope size={18} />
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-medics-accent">Medics</p>
                  <p className="text-xs font-bold text-medics-dark">Doctor Console</p>
                </div>
              </div>

              <button
                onClick={toggleTheme}
                className="p-2 rounded-xl border border-medics-light/60 bg-medics-bg/40 text-medics-dark hover:border-medics-secondary transition-all"
                title={theme === "light" ? "Switch to Dark" : "Switch to Light"}
              >
                {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
              </button>
            </div>

            <nav className="space-y-2">
              <button
                onClick={() => {
                  setActiveTab("patients");
                  handleBackToList();
                }}
                className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-bold transition-all ${
                  activeTab === "patients"
                    ? "border-medics-primary/50 bg-medics-primary/20 text-medics-dark"
                    : "border-medics-light/70 bg-medics-bg/30 text-medics-accent hover:border-medics-secondary/70 hover:text-medics-dark"
                }`}
              >
                <Users size={18} />
                Patients
              </button>

              <button
                onClick={() => setActiveTab("summary")}
                className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-bold transition-all ${
                  activeTab === "summary"
                    ? "border-medics-primary/50 bg-medics-primary/20 text-medics-dark"
                    : "border-medics-light/70 bg-medics-bg/30 text-medics-accent hover:border-medics-secondary/70 hover:text-medics-dark"
                }`}
              >
                <FileText size={18} />
                Summary
              </button>

              <button
                onClick={() => setActiveTab("profile")}
                className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-bold transition-all ${
                  activeTab === "profile"
                    ? "border-medics-primary/50 bg-medics-primary/20 text-medics-dark"
                    : "border-medics-light/70 bg-medics-bg/30 text-medics-accent hover:border-medics-secondary/70 hover:text-medics-dark"
                }`}
              >
                <UserCircle2 size={18} />
                Profile
              </button>
            </nav>
          </div>

          <button
            onClick={handleLogout}
            className="mt-auto inline-flex w-full items-center justify-center gap-2 rounded-xl border border-medics-light/70 bg-medics-bg/40 px-4 py-3 text-sm font-bold text-medics-dark transition-all hover:border-medics-secondary"
          >
            <LogOut size={18} />
            Sign Out
          </button>
        </aside>

        {/* MAIN BODY CONTENT AREA */}
        <div className="flex h-full flex-col overflow-y-auto pr-1 space-y-4">
          {selectedPatientId && selectedPatient ? (
            <div className="space-y-4 animate-in fade-in duration-200">
              <header className="flex items-center justify-between rounded-2xl border border-medics-light/60 bg-medics-bg/60 p-4 backdrop-blur-sm">
                <button
                  onClick={handleBackToList}
                  className="inline-flex items-center gap-2 rounded-xl border border-medics-light/60 bg-medics-bg/40 px-3 py-2 text-sm font-semibold text-medics-dark transition-all hover:border-medics-secondary"
                >
                  <ArrowLeft size={16} />
                  Back to Patients
                </button>
                <button
                  onClick={handleUploadClick}
                  className="inline-flex items-center gap-2 rounded-xl border border-medics-primary/40 bg-medics-primary/20 px-4 py-2 text-sm font-bold text-medics-dark transition-all hover:border-medics-secondary"
                >
                  <Upload size={16} />
                  Upload {isXRay ? "X-ray" : "Medical Test"}
                </button>
              </header>
              <PatientProfileCard
                name={`${selectedPatientAttrs?.personal_data?.first_name ?? ""} ${selectedPatientAttrs?.personal_data?.last_name ?? ""}`.trim()}
                patientId={selectedPatient?.id || "N/A"}
                sections={[
                  {
                    icon: UserCircle2,
                    title: "Patient Details",
                    items: [
                      {
                        label: "Date of Birth",
                        value: selectedPatientAttrs?.personal_data?.date_of_birth
                          ? new Date(selectedPatientAttrs.personal_data.date_of_birth).toLocaleDateString()
                          : "N/A",
                      },
                      {
                        label: "Gender",
                        value: selectedPatientAttrs?.personal_data?.gender,
                      },
                      {
                        label: "Blood Type",
                        value: selectedPatientAttrs?.health_assessment?.blood_type,
                      },
                      {
                        label: "City",
                        value: selectedPatientAttrs?.personal_data?.city,
                      },
                    ],
                  },
                  {
                    title: "Account & Contact",
                    items: [
                      {
                        label: "Email",
                        value: selectedPatientUser?.email,
                      },
                      {
                        label: "Phone",
                        value: selectedPatientAttrs?.personal_data?.phone_number || selectedPatientUser?.phone,
                      },
                    ],
                  },
                  {
                    title: "Emergency Contact Details",
                    items: [
                      {
                        label: "Name",
                        value: selectedPatientAttrs?.emergency_contact?.name,
                      },
                      {
                        label: "Relationship",
                        value: selectedPatientAttrs?.emergency_contact?.relationship,
                      },
                      {
                        label: "Phone Number",
                        value: selectedPatientAttrs?.emergency_contact?.phone_number,
                      },
                      {
                        label: "Email",
                        value: selectedPatientAttrs?.emergency_contact?.email,
                      },
                      {
                        label: "City",
                        value: selectedPatientAttrs?.emergency_contact?.city,
                      },
                    ],
                  },
                  {
                    icon: BriefcaseMedical,
                    title: "Medical Details",
                    items: [
                      {
                        label: "Allergies",
                        value: selectedPatientAttrs?.health_assessment?.allergies,
                      },
                      {
                        label: "Chronic Diseases",
                        value: selectedPatientAttrs?.health_assessment?.chronic_condition,
                      },
                      {
                        label: "Smoker",
                        value: selectedPatientAttrs?.life_style?.is_smoker ? "Yes" : "No",
                      },
                      {
                        label: "Drinks Alcohol",
                        value: selectedPatientAttrs?.life_style?.drinks_alcohol ? "Yes" : "No",
                      },
                    ],
                  },
                  {
                    icon: FileText,
                    title: "Physical Stats",
                    items: [
                      {
                        label: "Weight (kg)",
                        value: selectedPatientAttrs?.health_assessment?.weight,
                      },
                      {
                        label: "Height (cm)",
                        value: selectedPatientAttrs?.health_assessment?.height,
                      },
                    ],
                  },
                ]}
              />
            </div>
          ) : activeTab === "patients" ? (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="relative w-full">
                <input
                  type="text"
                  placeholder="Search clinic patients by name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-11 pr-4 py-3.5 border border-medics-light/70 bg-medics-bg/60 backdrop-blur-sm rounded-2xl focus:outline-none focus:ring-2 focus:ring-medics-secondary/40 text-sm text-medics-dark shadow-sm transition"
                />
                <Search className="absolute left-4 top-4 text-medics-accent" size={18} />
              </div>

              <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/60 p-5 backdrop-blur-sm shadow-xl">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-medics-secondary">
                    ={pageTitle} ({filteredPatients.length})
                  </h2>
                </div>

                {patientsLoading ? (
                  <div className="flex items-center justify-center py-12 text-sm font-semibold text-medics-accent gap-2">
                    <LoaderCircle size={18} className="animate-spin" /> Loading patient data...
                  </div>
                ) : filteredPatients.length > 0 ? (
                  <div className="space-y-3">
                    {filteredPatients.map((patient) => {
                      // FIXED: Structural alignment with real object relationship reference payload data
                      const patientUser = patient.relationships?.user;
                      const patientAttrs = patient.attributes;

                      const patientName =
                        `${patientAttrs?.personal_data?.first_name ?? ""} ${patientAttrs?.personal_data?.last_name ?? ""}`.trim() ||
                        `${patientUser?.first_name ?? ""} ${patientUser?.last_name ?? ""}`.trim();

                      const patientEmail = patientUser?.email ?? "No email provided";

                      return (
                        <article
                          key={patient.id}
                          className="group flex flex-col gap-3 rounded-xl border border-medics-light/40 bg-medics-bg/30 p-4 transition-all  md:flex-row md:items-center md:justify-between shadow-xs"
                        >
                          <div className="flex items-center gap-3">
                            <div className="grid h-12 w-12 place-items-center rounded-xl bg-medics-primary/15 text-medics-accent">
                              <UserCircle2 size={24} />
                            </div>
                            <div>
                              <h3 className="font-bold text-medics-dark">{patientName || "Unknown Patient"}</h3>
                              <p className="text-sm text-medics-accent">{patientEmail}</p>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleSelectPatient(patient.id)}
                              className="rounded-xl border border-medics-light/60 bg-medics-bg/40 px-4 py-2 text-xs font-bold text-medics-dark transition-all hover:border-medics-secondary"
                            >
                              Profile
                            </button>
                            <button
                              onClick={() => {
                                handleSelectPatient(patient.id);
                                setTimeout(() => setShowUploadModal(true), 100);
                              }}
                              className="inline-flex items-center gap-2 rounded-xl border border-medics-primary/40 bg-medics-primary/15 px-4 py-2 text-xs font-bold text-medics-dark transition-all hover:border-medics-secondary"
                            >
                              <Upload size={14} />
                              Upload
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-3 border border-dashed border-medics-light/40 bg-medics-bg/20 py-12 rounded-xl">
                    <UserCircle2 size={48} className="text-medics-accent/50" />
                    <p className="text-sm font-semibold text-medics-accent">No matched patient records found</p>
                  </div>
                )}
              </div>
            </div>
          ) : activeTab === "summary" ? (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/60 p-5 backdrop-blur-sm shadow-xl">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-black text-medics-dark">Summary</h3>
                    <p className="text-sm font-medium text-medics-accent">Patients with completed visits and consultations at this doctor.</p>
                  </div>
                  <span className="inline-flex items-center gap-2 rounded-full bg-medics-primary/15 px-3 py-1 text-xs font-bold text-medics-accent">
                    <FileText size={13} />
                    {summaryPatients.length} patients
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-medics-light/60 bg-medics-bg/30 p-3">
                  <div className="flex flex-1 items-center gap-2 rounded-xl border border-medics-light/60 bg-medics-bg/40 px-3 py-2">
                    <Search size={16} className="text-medics-accent" />
                    <input
                      value={summarySearch}
                      onChange={(event) => setSummarySearch(event.target.value)}
                      className="w-full bg-transparent text-sm font-medium text-medics-dark outline-none placeholder:text-medics-accent"
                      placeholder="Search patient by name"
                    />
                  </div>
                </div>

                <div className="mt-4 space-y-4">
                  {summaryLoading ? (
                    <div className="flex items-center gap-2 text-sm font-semibold text-medics-accent">
                      <LoaderCircle size={16} className="animate-spin" />
                      Loading summary...
                    </div>
                  ) : summaryPatients.length ? (
                    summaryPatients.map((patientEntry) => (
                      <article key={patientEntry.patient.id} className="rounded-3xl border border-medics-light/60 bg-medics-bg/35 p-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">Completed patient</p>
                            <h4 className="mt-1 text-lg font-black text-medics-dark">
                              {patientEntry.patient.user.first_name} {patientEntry.patient.user.last_name}
                            </h4>
                            <p className="mt-1 text-sm text-medics-accent">{patientEntry.completed_appointments_count} completed appointments</p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => navigate(`/patients/${patientEntry.patient.id}`, { state: { fromMahbri: true, openSummary: true, backTo: location.pathname } })}
                              className="rounded-xl border border-medics-light/60 bg-medics-bg/40 px-4 py-2 text-xs font-bold text-medics-dark hover:border-medics-secondary"
                            >
                              Profile
                            </button>
                            <button
                              type="button"
                              onClick={() => navigate(`/doctors/summary/patients/${patientEntry.patient.id}/appointments`, { state: { fromMahbri: true, backTo: location.pathname } })}
                              className="rounded-xl border border-medics-primary/40 bg-medics-primary/15 px-4 py-2 text-xs font-bold text-medics-dark hover:border-medics-secondary"
                            >
                              Appointments
                            </button>
                          </div>
                        </div>
                        <p className="mt-3 text-xs font-semibold text-medics-accent">
                          Last completed: {formatMediaTimestamp(patientEntry.last_completed_at) || "N/A"}
                        </p>
                      </article>
                    ))
                  ) : (
                    <div className="rounded-2xl border border-dashed border-medics-light/60 bg-medics-bg/25 px-4 py-6 text-sm font-semibold text-medics-accent">
                      No patients matched the current search.
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* DOCTOR PROFILE TAB */
            <div className="space-y-4 animate-in fade-in duration-200">
              {doctorLoading ? (
                <div className="grid min-h-60 place-items-center text-medics-accent text-sm font-semibold">
                  <span className="inline-flex items-center gap-2">
                    <LoaderCircle size={18} className="animate-spin" /> Loading details...
                  </span>
                </div>
              ) : !doctor ? (
                <div className="rounded-2xl border border-red-400/40 bg-red-500/10 p-5 text-sm font-semibold text-red-200">
                  Could not retrieve doctor profile information.
                </div>
              ) : (
                <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
                  <article className="rounded-2xl border border-medics-light/60 bg-medics-bg/60 p-6 shadow-xl backdrop-blur-sm">
                    <div className="flex items-start gap-4">
                      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-medics-light/80 bg-medics-primary/20 text-medics-dark flex items-center justify-center shadow-inner">
                        {doctorImageUrl ? (
                          <img
                            src={doctorImageUrl}
                            alt={doctorFullName}
                            className="h-full w-full object-cover object-center"
                          />
                        ) : (
                          <UserCircle2 size={40} className="text-medics-dark/70" />
                        )}
                      </div>
                      <div>
                        <h1 className="text-2xl font-black text-medics-dark">{doctorFullName}</h1>
                        <p className="mt-1 text-sm font-semibold text-medics-secondary">
                          {doctorDetails?.specialization ?? "General Practice"}
                        </p>
                        <p className="mt-1 text-xs font-medium text-medics-accent">
                          License Reference: {doctorDetails?.license_number ?? "N/A"}
                        </p>
                      </div>
                    </div>

                    <div className="mt-6 grid gap-3 sm:grid-cols-2">
                      <InfoRow icon={<BriefcaseMedical size={16} />} label="Specialization" value={doctorDetails?.specialization} />
                      <InfoRow icon={<GraduationCap size={16} />} label="Education" value={doctorDetails?.education} />
                      <InfoRow icon={<BadgeCheck size={16} />} label="Certification" value={doctorDetails?.certification} />
                      <InfoRow icon={<Timer size={16} />} label="Experience" value={`${doctorDetails?.years_of_experience ?? 0} Years`} />
                      <InfoRow icon={<IdCard size={16} />} label="License" value={doctorDetails?.license_number} />
                      <InfoRow icon={<Wallet size={16} />} label="Consultation Rate" value={`$${doctorDetails?.session_price ?? "0.00"}`} />
                    </div>

                    <div className="mt-4 rounded-xl border border-medics-light/60 bg-medics-bg/30 p-4">
                      <h2 className="text-sm font-bold uppercase tracking-wide text-medics-secondary">Biography</h2>
                      <p className="mt-2 text-sm leading-relaxed text-medics-dark">
                        {doctorDetails?.bio ?? "No public biography provided."}
                      </p>
                    </div>
                  </article>

                  <article className="rounded-2xl border border-medics-light/60 bg-medics-bg/60 p-6 shadow-xl backdrop-blur-sm space-y-4">
                    <h2 className="text-lg font-black text-medics-dark border-b border-medics-light/40 pb-2">
                      Account Administration
                    </h2>
                    <div className="space-y-3">
                      <InfoRow icon={<Mail size={16} />} label="Email Address" value={doctorAccount?.email} />
                      <InfoRow icon={<Phone size={16} />} label="Contact Number" value={doctorAccount?.phone ?? "N/A"} />
                      <InfoRow icon={<Wallet size={16} />} label="Platform Balance" value={`$${doctorAccount?.wallet_balance ?? "0.00"}`} />
                      <InfoRow icon={<BadgeCheck size={16} />} label="User Status" value={doctorAccount?.user_status ?? "Active"} />
                    </div>
                  </article>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* PERSISTENT MODAL DIALOG - MEDIA ATTACHMENTS */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-2xl border border-medics-light/60 bg-medics-bg p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-medics-dark mb-4">
              Upload {isXRay ? "X-ray" : "Medical Test Record"}
            </h3>
            <div className="space-y-4">
              <div className="flex flex-col items-center justify-center border-2 border-dashed border-medics-light/60 rounded-xl p-6 bg-medics-bg/40">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="image/*,.pdf"
                  className="hidden"
                  id="modal-file-upload"
                />
                <label htmlFor="modal-file-upload" className="cursor-pointer flex flex-col items-center gap-2">
                  <Upload className="text-medics-accent" size={32} />
                  <span className="text-xs font-semibold text-medics-dark">
                    {uploadingImage ? uploadingImage.name : "Select a document file or photo"}
                  </span>
                </label>
              </div>

              <div className="flex gap-3 justify-end mt-4">
                <button
                  onClick={() => {
                    setShowUploadModal(false);
                    setUploadingImage(null);
                  }}
                  className="px-4 py-2 text-xs font-bold text-medics-accent hover:text-medics-dark transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpload}
                  disabled={!uploadingImage}
                  className="px-4 py-2 rounded-xl bg-medics-primary text-white text-xs font-bold disabled:opacity-50 transition"
                >
                  Confirm Upload
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

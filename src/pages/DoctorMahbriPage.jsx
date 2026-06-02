import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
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
import { useDoctorProfile } from "../repos/doctorRepo";
import { usePatientsQuery, usePatientByIdQuery } from "../repos/patientRepo";
import {
  usePatientXraysQuery,
  usePatientMedicalTestsQuery,
  useUploadXrayMutation,
  useUploadMedicalTestsMutation,
} from "../repos/patientMediaRepo";
import PatientProfileCard from "../components/PatientProfileCard";
import { toast } from "react-toastify";

export default function DoctorPatientListPage({ spec }) {
  // Navigation tabs are now driving the main left-hand sidebar navigation choices
  const [activeTab, setActiveTab] = useState("patients");
  const [selectedPatientId, setSelectedPatientId] = useState(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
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

  const { data: doctorData, isLoading: doctorLoading } =
    useDoctorProfile(profileDoctorId);

  // Get patients list
  const { data: patients, isLoading: patientsLoading } = usePatientsQuery();

  // Filter patients dynamically on client side using the search state
  const filteredPatients = (patients || []).filter((p) => {
    const patientUser = p.relationships?.user?.[0];

    const fullName =
      `${patientUser?.first_name ?? ""} ${patientUser?.last_name ?? ""}`.toLowerCase();

    return fullName.includes(searchTerm.toLowerCase());
  });
  // Get selected patient data
  // Get selected patient data
  const { data: selectedPatient } = usePatientByIdQuery(selectedPatientId);

  const selectedPatientUser = selectedPatient?.relationships?.user?.[0];

  // Get patient media based on specialization
  const { data: xrays, refetch: refetchXrays } =
    usePatientXraysQuery(selectedPatientId);
  const { data: medicalTests, refetch: refetchMedicalTests } =
    usePatientMedicalTestsQuery(selectedPatientId);

  // Upload mutations
  const uploadXrayMutation = useUploadXrayMutation();
  const uploadMedicalTestMutation = useUploadMedicalTestsMutation();

  // Extract doctor info
  const doctor = doctorData?.data;
  const doctorDetails = doctor?.attributes;
  const doctorAccount = doctor?.relationships?.user;
  const doctorFullName = [doctorAccount?.first_name, doctorAccount?.last_name]
    .filter(Boolean)
    .join(" ");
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

    const mutation = isXRay ? uploadXrayMutation : uploadMedicalTestMutation;
    const refetch = isXRay ? refetchXrays : refetchMedicalTests;

    try {
      await mutation.mutateAsync({
        patientId: selectedPatientId,
        image: uploadingImage,
      });
      await refetch();
      toast.success(
        `${isXRay ? "X-ray" : "Medical test"} uploaded successfully!`,
      );
      setShowUploadModal(false);
      setUploadingImage(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          `Failed to upload ${isXRay ? "x-ray" : "medical test"}`,
      );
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
        {/* SIDEBAR NAVIGATION PANEL (Matches image_3ab40a.png) */}
        <aside className="flex h-full flex-col rounded-3xl border border-medics-light/70 bg-medics-bg/70 p-5 shadow-2xl backdrop-blur-sm justify-between">
          <div className="space-y-6">
            {/* Top Branding Section with Light Toggle layout integration */}
            <div className="flex items-center justify-between border-b border-medics-light/40 pb-4">
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-linear-to-br from-medics-primary to-medics-secondary text-white shadow-md">
                  <Stethoscope size={18} />
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-medics-accent">
                    Medics
                  </p>
                  <p className="text-xs font-bold text-medics-dark">
                    Doctor Console
                  </p>
                </div>
              </div>

              {/* Theme Toggle located inside sidebar menu header exactly like sketch */}
              <button
                onClick={toggleTheme}
                className="p-2 rounded-xl border border-medics-light/60 bg-medics-bg/40 text-medics-dark hover:border-medics-secondary transition-all"
                title={theme === "light" ? "Switch to Dark" : "Switch to Light"}
              >
                {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
              </button>
            </div>

            {/* Realigned Main Navigation Categories */}
            <nav className="space-y-2">
              <button
                onClick={() => {
                  setActiveTab("patients");
                  handleBackToList(); // Ensure list state resets if looking at a single profile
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

          {/* SIDEBAR FOOTER - SIGN OUT */}
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 px-4 py-3 text-left text-sm font-bold hover:bg-red-500/20 hover:text-red-300 transition-all"
          >
            <LogOut size={18} />
            Sign Out
          </button>
        </aside>

        {/* MAIN BODY CONTENT AREA */}
        <div className="flex h-full flex-col overflow-y-auto pr-1 space-y-4">
          {/* Dynamic Content Switching Logic depending on active main navigation */}
          {selectedPatientId && selectedPatient ? (
            /* VIEW INDIVIDUAL PATIENT DATA (TRIGGERED FROM WORKFLOW) */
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
                name={`${selectedPatientUser?.first_name ?? ""} ${selectedPatientUser?.last_name ?? ""}`.trim()}
                patientId={selectedPatient?.id || "N/A"}
                topPills={[
                  {
                    label: "Gender",
                    value: selectedPatient?.attributes?.gender,
                  },
                  {
                    label: "Blood Type",
                    value: selectedPatient?.attributes?.blood_type,
                  },
                ]}
                sections={[
                  {
                    icon: UserCircle2,
                    title: "Account & Contact",
                    items: [
                      {
                        label: "Email",
                        value: selectedPatientUser?.email,
                      },
                      {
                        label: "Phone",
                        value: selectedPatientUser?.phone,
                      },
                      {
                        label: "Date of Birth",
                        value: selectedPatient?.attributes?.date_of_birth
                          ? new Date(
                              selectedPatient.attributes.date_of_birth,
                            ).toLocaleDateString()
                          : "N/A",
                      },
                      {
                        label: "Emergency Contact",
                        value:
                          selectedPatient?.attributes?.emergency_contact_name,
                      },
                      {
                        label: "Emergency Contact Phone",
                        value:
                          selectedPatient?.attributes?.emergency_contact_phone,
                      },
                    ],
                  },
                  [
                    {
                      icon: BriefcaseMedical,
                      title: "Medical Details",
                      items: [
                        {
                          label: "Allergies",
                          value:
                            selectedPatient?.attributes?.medical_details
                              ?.allergies,
                        },
                        {
                          label: "Chronic Diseases",
                          value:
                            selectedPatient?.attributes?.medical_details
                              ?.chronic_diseases,
                        },
                        {
                          label: "Smoker",
                          value: selectedPatient?.attributes?.habits?.is_smoker
                            ? "Yes"
                            : "No",
                        },
                        {
                          label: "Drinks Alcohol",
                          value: selectedPatient?.attributes?.habits
                            ?.drinks_alcohol
                            ? "Yes"
                            : "No",
                        },
                      ],
                    },
                    {
                      icon: FileText,
                      title: "Physical Stats",
                      items: [
                        {
                          label: "Weight (kg)",
                          value:
                            selectedPatient?.attributes?.physical_stats?.weight,
                        },
                        {
                          label: "Height (cm)",
                          value:
                            selectedPatient?.attributes?.physical_stats?.height,
                        },
                      ],
                    },
                  ],
                ]}
              />
            </div>
          ) : activeTab === "patients" ? (
            /* PATIENTS CONTENT TAB (Direct structural mirror of image_3ab40a.png) */
            <div className="space-y-4 animate-in fade-in duration-200">
              {/* Main Structural Search Input positioned directly at the top of the content panel */}
              <div className="relative w-full">
                <input
                  type="text"
                  placeholder="Search clinic patients by name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-11 pr-4 py-3.5 border border-medics-light/70 bg-medics-bg/60 backdrop-blur-sm rounded-2xl focus:outline-none focus:ring-2 focus:ring-medics-secondary/40 text-sm text-medics-dark shadow-sm transition"
                />
                <Search
                  className="absolute left-4 top-4 text-medics-accent"
                  size={18}
                />
              </div>

              {/* Dedicated list layout wrapper */}
              <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/60 p-5 backdrop-blur-sm shadow-xl">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-medics-secondary">
                    {pageTitle} ({filteredPatients.length})
                  </h2>
                </div>

                {patientsLoading ? (
                  <div className="flex items-center justify-center py-12 text-sm font-semibold text-medics-accent gap-2">
                    <LoaderCircle size={18} className="animate-spin" /> Loading
                    patient data...
                  </div>
                ) : filteredPatients.length > 0 ? (
                  <div className="space-y-3">
                    {filteredPatients.map((patient) => {
                      const patientUser = patient.relationships?.user?.[0];

                      const patientName =
                        `${patientUser?.first_name ?? ""} ${patientUser?.last_name ?? ""}`.trim();

                      const patientEmail =
                        patientUser?.email ?? "No email provided";

                      return (
                        <article
                          key={patient.id}
                          className="group flex flex-col gap-3 rounded-xl border border-medics-light/40 bg-medics-bg/30 p-4 transition-all hover:border-medics-secondary md:flex-row md:items-center md:justify-between shadow-xs"
                        >
                          <div className="flex items-center gap-3">
                            <div className="grid h-12 w-12 place-items-center rounded-xl bg-medics-primary/15 text-medics-accent">
                              <UserCircle2 size={24} />
                            </div>
                            <div>
                              <h3 className="font-bold text-medics-dark">
                                {patientName || "Unknown Patient"}
                              </h3>
                              <p className="text-sm text-medics-accent">
                                {patientEmail || "No email provided"}
                              </p>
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
                    <p className="text-sm font-semibold text-medics-accent">
                      No matched patient records found
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* DOCTOR PROFILE ACCOUNT DETAILS CONTENT VIEW TAB */
            <div className="space-y-4 animate-in fade-in duration-200">
              {doctorLoading ? (
                <div className="grid min-h-60 place-items-center text-medics-accent text-sm font-semibold">
                  <span className="inline-flex items-center gap-2">
                    <LoaderCircle size={18} className="animate-spin" /> Loading
                    details...
                  </span>
                </div>
              ) : !doctor ? (
                <div className="rounded-2xl border border-red-400/40 bg-red-500/10 p-5 text-sm font-semibold text-red-200">
                  Could not retrieve doctor profile information.
                </div>
              ) : (
                <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
                  {/* Doctor Profile Info */}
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
                          <UserCircle2
                            size={40}
                            className="text-medics-dark/70"
                          />
                        )}
                      </div>
                      <div>
                        <h1 className="text-2xl font-black text-medics-dark">
                          {doctorFullName}
                        </h1>
                        <p className="mt-1 text-sm font-semibold text-medics-secondary">
                          {doctorDetails?.specialization ?? "General Practice"}
                        </p>
                        <p className="mt-1 text-xs font-medium text-medics-accent">
                          License Reference:{" "}
                          {doctorDetails?.license_number ?? "N/A"}
                        </p>
                      </div>
                    </div>

                    <div className="mt-6 grid gap-3 sm:grid-cols-2">
                      <InfoRow
                        icon={<BriefcaseMedical size={16} />}
                        label="Specialization"
                        value={doctorDetails?.specialization}
                      />
                      <InfoRow
                        icon={<GraduationCap size={16} />}
                        label="Education"
                        value={doctorDetails?.education}
                      />
                      <InfoRow
                        icon={<BadgeCheck size={16} />}
                        label="Certification"
                        value={doctorDetails?.certification}
                      />
                      <InfoRow
                        icon={<Timer size={16} />}
                        label="Experience"
                        value={`${doctorDetails?.years_of_experience ?? 0} Years`}
                      />
                      <InfoRow
                        icon={<IdCard size={16} />}
                        label="License"
                        value={doctorDetails?.license_number}
                      />
                      <InfoRow
                        icon={<Wallet size={16} />}
                        label="Consultation Rate"
                        value={`$${doctorDetails?.session_price ?? "0.00"}`}
                      />
                    </div>

                    <div className="mt-4 rounded-xl border border-medics-light/60 bg-medics-bg/30 p-4">
                      <h2 className="text-sm font-bold uppercase tracking-wide text-medics-secondary">
                        Biography
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-medics-dark">
                        {doctorDetails?.bio ?? "No public biography provided."}
                      </p>
                    </div>
                  </article>

                  {/* Associated Account Specifications */}
                  <article className="rounded-2xl border border-medics-light/60 bg-medics-bg/60 p-6 shadow-xl backdrop-blur-sm space-y-4">
                    <h2 className="text-lg font-black text-medics-dark border-b border-medics-light/40 pb-2">
                      Account Administration
                    </h2>
                    <div className="space-y-3">
                      <InfoRow
                        icon={<Mail size={16} />}
                        label="Email Address"
                        value={doctorAccount?.email}
                      />
                      <InfoRow
                        icon={<Phone size={16} />}
                        label="Contact Number"
                        value={doctorAccount?.phone ?? "N/A"}
                      />
                      <InfoRow
                        icon={<Wallet size={16} />}
                        label="Platform Balance"
                        value={`$${doctorAccount?.wallet_balance ?? "0.00"}`}
                      />
                      <InfoRow
                        icon={<BadgeCheck size={16} />}
                        label="User Status"
                        value={doctorAccount?.user_status ?? "Active"}
                      />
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
            <h3 className="text-lg font-black text-medics-dark">
              Upload {isXRay ? "X-ray" : "Medical Test"} File
            </h3>
            <p className="mt-2 text-sm text-medics-accent">
              Select an image file from your device to save to the selected
              patient profile history.
            </p>

            <div className="mt-4">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="w-full rounded-xl border border-medics-light/60 bg-medics-bg/40 px-4 py-3 text-sm text-medics-dark file:mr-4 file:rounded-xl file:border-0 file:bg-medics-primary/20 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-medics-dark file:cursor-pointer"
              />
            </div>

            {uploadingImage && (
              <div className="mt-3 rounded-xl border border-medics-primary/40 bg-medics-primary/10 px-4 py-2">
                <p className="text-xs font-medium text-medics-dark truncate">
                  Ready to send: {uploadingImage.name}
                </p>
              </div>
            )}

            <div className="mt-6 flex gap-3">
              <button
                onClick={() => {
                  setShowUploadModal(false);
                  setUploadingImage(null);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
                className="flex-1 rounded-xl border border-medics-light/60 bg-medics-bg/40 px-4 py-2 text-sm font-semibold text-medics-dark transition-all hover:border-medics-secondary"
              >
                Cancel
              </button>
              <button
                onClick={handleUpload}
                disabled={
                  !uploadingImage ||
                  uploadXrayMutation.isPending ||
                  uploadMedicalTestMutation.isPending
                }
                className="flex-1 rounded-xl border border-medics-primary/40 bg-medics-primary/20 px-4 py-2 text-sm font-bold text-medics-dark transition-all hover:border-medics-secondary disabled:opacity-50"
              >
                {uploadXrayMutation.isPending ||
                uploadMedicalTestMutation.isPending ? (
                  <span className="inline-flex items-center gap-2 justify-center">
                    <LoaderCircle size={14} className="animate-spin" />{" "}
                    Processing...
                  </span>
                ) : (
                  "Upload"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function InfoRow({ icon, label, value }) {
  return (
    <div className="rounded-xl border border-medics-light/60 bg-medics-bg/30 px-4 py-3">
      <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-medics-secondary">
        {icon}
        {label}
      </p>
      <p className="mt-1 text-sm font-semibold text-medics-dark">
        {value ?? "N/A"}
      </p>
    </div>
  );
}

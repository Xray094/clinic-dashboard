import { useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, HeartPulse, LoaderCircle, Ruler, UserRound } from "lucide-react";
import PatientProfileCard from "../components/PatientProfileCard";
import { usePatientByIdQuery } from "../repos/patientRepo";
import { formatDateOnly, getPatientIdentity } from "../utils/patientUtils";
import PatientMediaGalleries from "../components/PatientMediaGalleries";

export default function DoctorPatientProfilePage() {
  const navigate = useNavigate();
  const { patientId } = useParams();
  const { data: patient, isLoading, isError, error } = usePatientByIdQuery(patientId);

  const patientIdentity = useMemo(() => getPatientIdentity(patient), [patient]);
  const { name, user } = patientIdentity;

  const attrs = patient?.attributes || {};
  const medical = attrs?.medical_details || {};
  const habits = attrs?.habits || {};
  const physical = attrs?.physical_stats || {};

  return (
    <main className="min-h-screen w-full bg-linear-to-br from-medics-bg to-[#13292b] p-4 sm:p-6">
      <div className="mx-auto max-w-6xl space-y-4">
        <header className="flex items-center justify-between rounded-2xl border border-medics-light/60 bg-medics-bg/60 p-4 backdrop-blur-sm">
          <button
            onClick={() => navigate("/doctors/dashboard", { state: { openChat: true } })}
            className="inline-flex items-center gap-2 rounded-xl border border-medics-light/60 bg-medics-bg/40 px-3 py-2 text-sm font-semibold text-medics-dark transition-all hover:border-medics-secondary"
          >
            <ArrowLeft size={16} />
            Back
          </button>
        </header>

        {isLoading ? (
          <section className="grid min-h-80 place-items-center rounded-2xl border border-medics-light/60 bg-medics-bg/60 p-6 text-medics-accent">
            <div className="inline-flex items-center gap-2 text-sm font-semibold">
              <LoaderCircle size={18} className="animate-spin" />
              Loading patient profile...
            </div>
          </section>
        ) : isError ? (
          <section className="rounded-2xl border border-red-400/40 bg-red-500/10 p-5 text-sm font-semibold text-red-200">
            {error?.response?.data?.message || "Could not load patient details."}
          </section>
        ) : (
          <>
            <PatientProfileCard
              name={name}
              patientId={patient?.id || "N/A"}
              topPills={[
                { label: "Gender", value: attrs?.gender },
                { label: "Blood Type", value: attrs?.blood_type },
              ]}
              sections={[
                {
                  icon: UserRound,
                  title: "Account & Contact",
                  items: [
                    { label: "Date of Birth", value: formatDateOnly(attrs?.date_of_birth) },
                    { label: "Email", value: user?.email },
                    { label: "Phone", value: user?.phone },
                    { label: "Status", value: user?.user_status },
                    { label: "Emergency Contact", value: attrs?.emergency_contact_name },
                    { label: "Emergency Phone", value: attrs?.emergency_contact_phone },
                  ],
                },
                [
                  {
                    icon: HeartPulse,
                    title: "Medical Details",
                    items: [
                      { label: "Allergies", value: medical?.allergies },
                      { label: "Chronic Diseases", value: medical?.chronic_diseases },
                      { label: "Smoker", value: habits?.is_smoker ? "Yes" : "No" },
                      { label: "Drinks Alcohol", value: habits?.drinks_alcohol ? "Yes" : "No" },
                    ],
                  },
                  {
                    icon: Ruler,
                    title: "Physical Stats",
                    items: [
                      { label: "Weight (kg)", value: physical?.weight },
                      { label: "Height (cm)", value: physical?.height },
                    ],
                  },
                ],
              ]}
            />
            {/* <PatientMediaGalleries attributes={attrs} /> */}
          </>
        )}
      </div>
    </main>
  );
}
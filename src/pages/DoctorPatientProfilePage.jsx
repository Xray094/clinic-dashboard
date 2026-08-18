import { useMemo } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, HeartPulse, LoaderCircle, Ruler, UserRound } from "lucide-react";
import PatientProfileCard from "../components/PatientProfileCard";
import { usePatientByIdQuery } from "../repos/patientRepo";
import { formatDateOnly, getPatientIdentity } from "../utils/patientUtils";

export default function DoctorPatientProfilePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { patientId } = useParams();

  const handleBack = () => {
    if (location.state?.backTo) {
      navigate(location.state.backTo, {
        replace: true,
        state: {
          openSummary: Boolean(location.state.openSummary || location.state.fromMahbri),
          openChat: location.state.openChat,
        },
      });
    } else if (location.state?.openSummary || location.state?.fromSummary || location.state?.fromMahbri) {
      navigate("/doctors/dashboard", { replace: true, state: { openSummary: true } });
    } else if (location.state?.openChat || location.state?.fromChat) {
      navigate("/doctors/dashboard", { replace: true, state: { openChat: true } });
    } else {
      if (window.history.length > 2) {
        navigate(-1);
      } else {
        navigate("/doctors/dashboard");
      }
    }
  };

  const { data: patient, isLoading, isError, error } = usePatientByIdQuery(patientId);
  const patientIdentity = useMemo(() => getPatientIdentity(patient), [patient]);
  const { name, user } = patientIdentity;
  const attrs = patient?.attributes || {};
  const personal = attrs.personal_data || {};
  const emergency = attrs.emergency_contact || {};
  const health = attrs.health_assessment || {};
  const lifestyle = attrs.life_style || {};
  return (
    <main className="min-h-screen w-full bg-medics-bg p-4 sm:p-6">
      <div className="mx-auto max-w-6xl space-y-4">
        <header className="flex items-center justify-between rounded-2xl border border-medics-light/60 bg-medics-bg/60 p-4 backdrop-blur-sm">
          <button
            onClick={handleBack}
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
                    // Using the descriptive text strings with a "Not specified" fallback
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
        )}
      </div>
    </main>
  );
}

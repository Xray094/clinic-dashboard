import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Download, Gift, HeartPulse, LoaderCircle, Package, Ruler, UserRound } from "lucide-react";
import { useSecretaryBuyPackageMutation, useSecretaryPackagesQuery, useSecretaryPatientByIdQuery } from "../../repos/secretaryRepo";
import PackageSelectionModal from "../../components/PackageSelectionModal";
import PatientProfileCard from "../../components/PatientProfileCard";
import { downloadApiFile } from "../../services/api";
import { formatDateOnly, getPatientIdentity } from "../../utils/patientUtils";

export default function SecretaryPatientProfilePage() {
  const navigate = useNavigate();
  const { patientId } = useParams();
  const { data: patient, isLoading, isError, error } = useSecretaryPatientByIdQuery(patientId);
  const { data: packagesData } = useSecretaryPackagesQuery();
  const buyPatientPackageMutation = useSecretaryBuyPackageMutation();
  const [isPackageModalOpen, setIsPackageModalOpen] = useState(false);
  const [recentInvoice, setRecentInvoice] = useState(null);

  const patientIdentity = useMemo(() => getPatientIdentity(patient), [patient]);
  const { name, user } = patientIdentity;

  const attrs = patient?.attributes || {};
  const medical = attrs?.medical_details || {};
  const habits = attrs?.habits || {};
  const physical = attrs?.physical_stats || {};
  const packages = packagesData?.data ?? [];

  const handleBuyPackage = async (selectedPackage) => {
    const response = await buyPatientPackageMutation.mutateAsync({
      patientId,
      packageId: selectedPackage.id,
    });

    if (response?.data?.invoice_id) {
      setRecentInvoice({
        invoiceId: response.data.invoice_id,
        invoiceNumber: response.data.invoice_number,
      });
    }

    setIsPackageModalOpen(false);
  };

  const handleDownloadInvoice = async (invoiceId, invoiceNumber) => {
    await downloadApiFile(`/invoices/${invoiceId}/download`, `invoice_${invoiceNumber}.pdf`);
  };

  return (
    <main className="min-h-screen w-full bg-linear-to-br from-medics-bg to-[#13292b] p-4 sm:p-6">
      <div className="mx-auto max-w-6xl space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-medics-light/60 bg-medics-bg/60 p-4 backdrop-blur-sm">
          <button
            onClick={() => navigate("/secretary/patients")}
            className="inline-flex items-center gap-2 rounded-xl border border-medics-light/60 bg-medics-bg/40 px-3 py-2 text-sm font-semibold text-medics-dark transition-all hover:border-medics-secondary"
          >
            <ArrowLeft size={16} />
            Back
          </button>

          <button
            onClick={() => setIsPackageModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-medics-secondary/40 bg-medics-secondary/10 px-4 py-2 text-sm font-bold text-medics-dark transition-all hover:border-medics-secondary"
          >
            <Gift size={16} />
            Buy package
          </button>
        </header>

        <PackageSelectionModal
          isOpen={isPackageModalOpen}
          packages={packages}
          patientName={name}
          actionLabel="buy"
          title="Buy package"
          description="Choose a package to add wallet credits for this patient."
          confirmQuestion={`Are you sure you want to buy a package for ${name}?`}
          onClose={() => setIsPackageModalOpen(false)}
          onConfirm={handleBuyPackage}
        />

        {recentInvoice ? (
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-medics-secondary/20 bg-medics-secondary/10 p-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">Purchase complete</p>
              <p className="mt-1 text-sm font-semibold text-medics-dark">Invoice #{recentInvoice.invoiceNumber}</p>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => handleDownloadInvoice(recentInvoice.invoiceId, recentInvoice.invoiceNumber)} className="inline-flex items-center gap-2 rounded-2xl bg-linear-to-r from-medics-primary to-medics-secondary px-4 py-2 text-sm font-bold text-white">
                <Download size={16} />
                Download invoice
              </button>
              <button type="button" onClick={() => setRecentInvoice(null)} className="rounded-2xl border border-medics-light/60 px-3 py-2 text-sm font-bold text-medics-dark">
                Dismiss
              </button>
            </div>
          </section>
        ) : null}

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
            badge="Secretary patient profile"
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
                  { label: "Emergency Contact", value: attrs?.emergency_contact_name },
                  { label: "Emergency Phone", value: attrs?.emergency_contact_phone },
                  { label: "Appointments", value: attrs?.appointments_count ?? 0 },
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
              {
                icon: Package,
                title: "Secretary Summary",
                items: [
                  { label: "Wallet", value: `$${user?.wallet_balance ?? attrs?.wallet_balance ?? "0.00"}` },
                  { label: "Status", value: user?.user_status || attrs?.status },
                ],
                columnClassName: "sm:grid-cols-2",
              },
            ]}
          />
        )}
      </div>
    </main>
  );
}

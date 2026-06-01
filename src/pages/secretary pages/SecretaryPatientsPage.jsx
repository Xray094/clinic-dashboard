import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarDays, Download, ReceiptText, ShoppingCart, Plus, Search, UserRound } from "lucide-react";
import { useSecretaryBuyPackageMutation, useSecretaryPackagesQuery, useSecretaryPatientsQuery, useSaveSecretaryPatientMutation } from "../../repos/secretaryRepo";
import PackageSelectionModal from "../../components/PackageSelectionModal";
import { downloadApiFile } from "../../services/api";

const emptyForm = {
  user: {
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    password: "",
  },
  emergency_contact_name: "",
  emergency_contact_phone: "",
  allergies: "",
  chronic_diseases: "",
  weight: "",
  height: "",
  gender: "male",
  blood_type: "A+",
  date_of_birth: "",
};

const bloodTypes = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];

export default function SecretaryPatientsPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [buyTargetPatient, setBuyTargetPatient] = useState(null);
  const [recentInvoice, setRecentInvoice] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const { data, isLoading } = useSecretaryPatientsQuery({ page, search });
  const { data: packagesData } = useSecretaryPackagesQuery();
  const savePatientMutation = useSaveSecretaryPatientMutation();
  const buyPatientPackageMutation = useSecretaryBuyPackageMutation();
  const patients = data?.data ?? [];
  const packages = packagesData?.data ?? [];
  const meta = data?.meta ?? { page: 1, totalPages: 1, total: 0 };

  const startCreate = () => {
    setSelectedPatient(null);
    setForm(emptyForm);
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setSelectedPatient(null);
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

    savePatientMutation.mutate(
      {
        id: selectedPatient?.id,
        user: form.user,
        emergency_contact_name: form.emergency_contact_name,
        emergency_contact_phone: form.emergency_contact_phone,
        allergies: form.allergies,
        chronic_diseases: form.chronic_diseases,
        weight: form.weight,
        height: form.height,
        gender: form.gender,
        blood_type: form.blood_type,
        date_of_birth: form.date_of_birth,
      },
      { onSuccess: () => closeForm() },
    );
  };

  return (
    <>
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-medics-dark/70 p-4 backdrop-blur-sm" onClick={closeForm}>
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-[1.75rem] border border-medics-light/60 bg-medics-bg p-5 shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">Secretary desk</p>
                <h2 className="mt-1 text-xl font-black text-medics-dark">Create patient account</h2>
              </div>
              <button type="button" onClick={closeForm} className="rounded-2xl border border-medics-light/60 px-3 py-2 text-sm font-bold text-medics-dark">Close</button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <Field label="First name"><input value={form.user.first_name} onChange={(event) => setForm((current) => ({ ...current, user: { ...current.user, first_name: event.target.value } }))} className="input" /></Field>
              <Field label="Last name"><input value={form.user.last_name} onChange={(event) => setForm((current) => ({ ...current, user: { ...current.user, last_name: event.target.value } }))} className="input" /></Field>
              <Field label="Email"><input type="email" value={form.user.email} onChange={(event) => setForm((current) => ({ ...current, user: { ...current.user, email: event.target.value } }))} className="input" /></Field>
              <Field label="Phone"><input value={form.user.phone} onChange={(event) => setForm((current) => ({ ...current, user: { ...current.user, phone: event.target.value } }))} className="input" /></Field>
              <Field label="Password"><input value={form.user.password} onChange={(event) => setForm((current) => ({ ...current, user: { ...current.user, password: event.target.value } }))} placeholder="Required for login" className="input" /></Field>
              <Field label="Emergency contact name"><input value={form.emergency_contact_name} onChange={(event) => setForm((current) => ({ ...current, emergency_contact_name: event.target.value }))} className="input" /></Field>
              <Field label="Emergency contact phone"><input value={form.emergency_contact_phone} onChange={(event) => setForm((current) => ({ ...current, emergency_contact_phone: event.target.value }))} className="input" /></Field>
              <Field label="Allergies"><input value={form.allergies} onChange={(event) => setForm((current) => ({ ...current, allergies: event.target.value }))} className="input" /></Field>
              <Field label="Chronic diseases"><input value={form.chronic_diseases} onChange={(event) => setForm((current) => ({ ...current, chronic_diseases: event.target.value }))} className="input" /></Field>
              <Field label="Weight"><input value={form.weight} onChange={(event) => setForm((current) => ({ ...current, weight: event.target.value }))} className="input" /></Field>
              <Field label="Height"><input value={form.height} onChange={(event) => setForm((current) => ({ ...current, height: event.target.value }))} className="input" /></Field>
              <Field label="Gender"><select value={form.gender} onChange={(event) => setForm((current) => ({ ...current, gender: event.target.value }))} className="input"><option value="male">male</option><option value="female">female</option></select></Field>
              <Field label="Blood type"><select value={form.blood_type} onChange={(event) => setForm((current) => ({ ...current, blood_type: event.target.value }))} className="input">{bloodTypes.map((option) => <option key={option} value={option}>{option}</option>)}</select></Field>
              <Field label="Date of birth"><input type="date" value={form.date_of_birth} onChange={(event) => setForm((current) => ({ ...current, date_of_birth: event.target.value }))} className="input" /></Field>
              <button type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-medics-secondary to-medics-primary px-4 py-3 text-sm font-bold text-white shadow-lg shadow-medics-primary/20"><Plus size={16} />{selectedPatient ? "Update patient" : "Save patient"}</button>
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
              <button type="button" onClick={() => handleDownloadInvoice(recentInvoice.invoiceId, recentInvoice.invoiceNumber)} className="inline-flex items-center gap-2 rounded-2xl bg-linear-to-r from-medics-primary to-medics-secondary px-4 py-2 text-sm font-bold text-white">
                <Download size={16} />
                Download invoice
              </button>
              <button type="button" onClick={() => setRecentInvoice(null)} className="rounded-2xl border border-medics-light/60 px-3 py-2 text-sm font-bold text-medics-dark">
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
              <button onClick={startCreate} className="inline-flex items-center gap-2 rounded-2xl bg-linear-to-r from-medics-secondary to-medics-primary px-4 py-3 text-sm font-bold text-white shadow-lg shadow-medics-primary/20"><Plus size={16} />New patient</button>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <div className="flex min-w-72 flex-1 items-center rounded-2xl border border-medics-light/60 bg-medics-bg/35">
                <Search size={16} className="ml-4 text-medics-accent" />
                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search patients by name or email..." className="w-full bg-transparent px-3 py-3 text-sm outline-none text-medics-dark" />
              </div>
              <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/35 px-4 py-3 text-sm font-semibold text-medics-dark">Total: {meta.total}</div>
            </div>
          </div>

          <div className="overflow-hidden rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
            <table className="min-w-full divide-y divide-medics-light/50">
              <thead className="bg-medics-bg/55"><tr className="text-left text-xs font-bold uppercase tracking-[0.16em] text-medics-secondary"><th className="px-4 py-3">Patient</th><th className="px-4 py-3">Account</th><th className="px-4 py-3">Wallet</th><th className="px-4 py-3">Actions</th></tr></thead>
              <tbody className="divide-y divide-medics-light/40 bg-medics-bg/20">
                {isLoading ? (
                  <tr><td colSpan="4" className="px-4 py-8 text-center text-sm font-semibold text-medics-accent">Loading patients...</td></tr>
                ) : patients.length ? patients.map((patient) => {
                  const patientUser = patient.relationships?.user ?? {};
                  const attrs = patient.attributes ?? {};

                  return (
                    <tr key={patient.id} onClick={() => navigate(`/secretary/patients/${patient.id}`)} className="cursor-pointer text-sm text-medics-dark transition-colors hover:bg-medics-primary/8">
                      <td className="px-4 py-4"><p className="font-bold">{patientUser.first_name} {patientUser.last_name}</p><p className="text-xs text-medics-accent">{patientUser.email}</p></td>
                      <td className="px-4 py-4"><p className="font-semibold">{patientUser.user_status ?? "-"}</p><p className="text-xs text-medics-accent">Appointments: {attrs.appointments_count ?? 0}</p></td>
                      <td className="px-4 py-4 font-semibold">${attrs.wallet_balance ?? patientUser.wallet_balance ?? "0.00"}</td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap gap-2">
                          <button onClick={(event) => { event.stopPropagation(); openBuyModal(patient); }} className="inline-flex items-center gap-1 rounded-xl border border-medics-secondary/40 bg-medics-secondary/10 px-3 py-2 text-xs font-bold text-medics-dark"><ShoppingCart size={14} />Buy</button>
                          <button onClick={(event) => { event.stopPropagation(); navigate(`/secretary/patients/${patient.id}/appointments`); }} className="inline-flex items-center gap-1 rounded-xl border border-medics-secondary/40 bg-medics-secondary/10 px-3 py-2 text-xs font-bold text-medics-dark"><CalendarDays size={14} />Appointments</button>
                          <button onClick={(event) => { event.stopPropagation(); navigate(`/secretary/patients/${patient.id}/invoices`); }} className="inline-flex items-center gap-1 rounded-xl border border-medics-secondary/40 bg-medics-secondary/10 px-3 py-2 text-xs font-bold text-medics-dark"><ReceiptText size={14} />Invoice</button>
                        </div>
                      </td>
                    </tr>
                  );
                }) : (
                  <tr><td colSpan="4" className="px-4 py-8 text-center text-sm font-semibold text-medics-accent">No patients found.</td></tr>
                )}
              </tbody>
            </table>
            <div className="mt-4 flex items-center justify-between"><button disabled={meta.page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="rounded-xl border border-medics-light/60 px-3 py-2 text-sm font-semibold text-medics-dark disabled:opacity-40">Previous</button><button disabled={meta.page >= meta.totalPages} onClick={() => setPage((current) => current + 1)} className="rounded-xl border border-medics-light/60 px-3 py-2 text-sm font-semibold text-medics-dark disabled:opacity-40">Next</button></div>
          </div>
        </section>
      </div>
    </>
  );
}

function Field({ label, children }) {
  return <label className="block space-y-1.5"><span className="ml-1 text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">{label}</span>{children}</label>;
}
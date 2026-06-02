import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, LoaderCircle, Plus, Upload } from "lucide-react";
import { usePatientMedicalTestsQuery, useUploadMedicalTestsMutation } from "../../repos/patientMediaRepo";

export default function DoctorMedicalTestPatientsPage() {
  const navigate = useNavigate();
  const [patientId, setPatientId] = useState("");
  const [image, setImage] = useState(null);

  const { data: medicalTestsResponse, isLoading } = usePatientMedicalTestsQuery(patientId);
  const medicalTests = useMemo(() => medicalTestsResponse ?? [], [medicalTestsResponse]);

  const uploadMutation = useUploadMedicalTestsMutation();

  const handleUpload = async () => {
    if (!patientId || !image) return;
    await uploadMutation.mutateAsync({ patientId: Number(patientId), image });
    setImage(null);
  };

  return (
    <main className="min-h-screen w-full bg-linear-to-br from-medics-bg to-[#13292b] p-4 sm:p-6">
      <div className="mx-auto max-w-6xl space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-medics-light/60 bg-medics-bg/60 p-4 backdrop-blur-sm">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 rounded-xl border border-medics-light/60 bg-medics-bg/40 px-3 py-2 text-sm font-semibold text-medics-dark transition-all hover:border-medics-secondary"
          >
            <ArrowLeft size={16} />
            Back
          </button>
          <div className="inline-flex items-center gap-2 rounded-full border border-medics-secondary/30 bg-medics-secondary/10 px-4 py-2 text-sm font-bold text-medics-dark">
            <Upload size={16} />
            Medical Tests
          </div>
        </header>

        <section className="rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
          <h2 className="text-lg font-black text-medics-dark">Upload a medical test image</h2>
          <p className="mt-1 text-sm text-medics-accent">Select a patient id and upload an image to append to that patient’s pathologist_images gallery.</p>

          <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
            <label className="space-y-1.5">
              <span className="block text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">Patient ID</span>
              <input
                value={patientId}
                onChange={(e) => setPatientId(e.target.value)}
                type="number"
                min="1"
                className="input"
                placeholder="e.g. 15"
              />
            </label>

            <label className="space-y-1.5">
              <span className="block text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">Image</span>
              <input type="file" accept="image/*" className="input" onChange={(e) => setImage(e.target.files?.[0] ?? null)} />
            </label>
          </div>

          <button
            type="button"
            disabled={!patientId || !image || uploadMutation.isPending}
            onClick={handleUpload}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-medics-primary to-medics-secondary px-4 py-3 text-sm font-bold text-white shadow-lg shadow-medics-primary/20 disabled:opacity-60"
          >
            {uploadMutation.isPending ? <LoaderCircle size={18} className="animate-spin" /> : <Plus size={16} />}
            Upload Medical Test
          </button>
        </section>

        <section className="rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
          <h2 className="text-lg font-black text-medics-dark">Medical Tests gallery</h2>

          {isLoading ? (
            <div className="mt-4 flex items-center gap-2 rounded-2xl border border-medics-light/60 bg-medics-bg/35 px-4 py-3 text-sm font-semibold text-medics-accent">
              <LoaderCircle size={18} className="animate-spin" />
              Loading…
            </div>
          ) : medicalTests.length ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {medicalTests.map((m) => (
                <figure key={m.id} className="overflow-hidden rounded-2xl border border-medics-light/60 bg-medics-bg/35">
                  <img src={m.url} alt={m.name || "Medical Test"} className="h-52 w-full object-cover" />
                  <figcaption className="truncate px-3 py-2 text-xs font-semibold text-medics-accent">{m.file_name || m.name || "image"}</figcaption>
                </figure>
              ))}
            </div>
          ) : (
            <div className="mt-4 rounded-2xl border border-dashed border-medics-light/60 bg-medics-bg/20 px-4 py-8 text-center text-sm font-semibold text-medics-accent">
              No medical test images found.
            </div>
          )}
        </section>
      </div>
    </main>
  );
}


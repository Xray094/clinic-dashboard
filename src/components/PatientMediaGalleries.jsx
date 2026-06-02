import { useMemo } from "react";
import { HeartPulse, LoaderCircle, Ruler, Upload } from "lucide-react";
import { formatDateOnly } from "../utils/patientUtils";
import {
  usePatientXraysQuery,
  usePatientMedicalTestsQuery,
  useUploadMedicalTestsMutation,
  useUploadXrayMutation,
} from "../repos/patientMediaRepo";

const normalizeMediaItems = (items) => {
  if (!Array.isArray(items)) return [];

  return items
    .map((item, index) => {
      const url = item?.original_url || item?.url || item?.link;

      return {
        id: item?.id ?? item?.media_id ?? `media-${index}`,
        url: url || null,
        created_at: item?.created_at || item?.createdAt || null,
        file_name: item?.file_name || item?.fileName || item?.name || null,
      };
    })
    .filter((x) => Boolean(x.url));
};

function MediaSection({
  title,
  subtitle,
  icon: Icon,
  items,
  onUpload,
  uploadMutation,
  emptyMessage,
}) {
  return (
    <article className="rounded-2xl border border-medics-light/60 bg-medics-bg/60 p-6 shadow-xl backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 rounded-xl bg-medics-primary/12 px-3 py-2 text-sm font-black text-medics-dark">
          <Icon size={16} />
          <h2>{title}</h2>
        </div>

        <div className="text-xs font-bold uppercase tracking-[0.16em] text-medics-accent">{subtitle}</div>
      </div>

      {uploadMutation?.isPending ? (
        <div className="mt-4 flex items-center gap-2 rounded-2xl border border-medics-light/60 bg-medics-bg/35 px-4 py-3 text-sm font-semibold text-medics-accent">
          <LoaderCircle size={18} className="animate-spin" />
          Uploading...
        </div>
      ) : (
        <div className="mt-4">
          <label className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-medics-light/60 bg-medics-bg/35 px-4 py-3 text-sm font-bold text-medics-dark hover:border-medics-secondary">
            <Upload size={16} />
            Upload image
            <input type="file" accept="image/*" className="hidden" onChange={onUpload} />
          </label>
        </div>
      )}

      <div className="mt-4">
        {items.length ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((m) => (
              <figure key={m.id} className="overflow-hidden rounded-2xl border border-medics-light/60 bg-medics-bg/35">
                <img src={m.url} alt={m.file_name || title} className="h-52 w-full object-cover" />
                <figcaption className="truncate px-3 py-2 text-xs font-semibold text-medics-accent">
                  {m.file_name || "image"}
                  {m.created_at ? ` · ${formatDateOnly(m.created_at)}` : ""}
                </figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-medics-light/60 bg-medics-bg/20 px-4 py-8 text-center text-sm font-semibold text-medics-accent">
            {emptyMessage}
          </div>
        )}
      </div>
    </article>
  );
}

export default function PatientMediaGalleries({ attributes }) {
  const patientId = attributes?.patient_id || attributes?.id || null;

  const { data: xraysData, isLoading: isLoadingX } = usePatientXraysQuery(patientId);
  const { data: medicalTestsData, isLoading: isLoadingM } = usePatientMedicalTestsQuery(patientId);

  const uploadXrayMutation = useUploadXrayMutation();
  const uploadMedicalTestsMutation = useUploadMedicalTestsMutation();

  const xrays = useMemo(
    () => normalizeMediaItems(attributes?.xrays ?? xraysData?.media ?? xraysData),
    [attributes, xraysData],
  );

  const medicalTests = useMemo(
    () =>
      normalizeMediaItems(
        attributes?.medicalTests ??
          attributes?.medical_test_images ??
          medicalTestsData?.media ??
          medicalTestsData,
      ),
    [attributes, medicalTestsData],
  );

  const handleUploadXray = async (event) => {
    const image = event.target.files?.[0] ?? null;
    if (!image || !patientId) return;

    await uploadXrayMutation.mutateAsync({ patientId, image });
    event.target.value = "";
  };

  const handleUploadMedical = async (event) => {
    const image = event.target.files?.[0] ?? null;
    if (!image || !patientId) return;

    await uploadMedicalTestsMutation.mutateAsync({ patientId, image });
    event.target.value = "";
  };

  return (
    <section className="grid gap-4">
      <MediaSection
        title="X-rays"
        subtitle="xray_images"
        icon={Ruler}
        items={xrays}
        uploadMutation={uploadXrayMutation}
        onUpload={handleUploadXray}
        emptyMessage={isLoadingX ? "Loading X-rays..." : "No X-rays found."}
      />

      <MediaSection
        title="Medical Tests"
        subtitle="pathologist_images"
        icon={HeartPulse}
        items={medicalTests}
        uploadMutation={uploadMedicalTestsMutation}
        onUpload={handleUploadMedical}
        emptyMessage={isLoadingM ? "Loading Medical Tests..." : "No medical test images found."}
      />
    </section>
  );
}


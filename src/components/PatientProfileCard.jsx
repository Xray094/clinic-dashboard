import { ImageIcon, UserCircle2 } from "lucide-react";
import { useState } from "react";
import { usePatientMedicalTestsQuery, usePatientXraysQuery } from "../repos/patientMediaRepo";

export default function PatientProfileCard({
  badge,
  name,
  patientId,
  topPills = [],
  sections = [],
  avatarIcon: AvatarIcon = UserCircle2,
}) {
  const { data: xrays = [] } = usePatientXraysQuery(patientId);

  const { data: medicalTests = [] } =
    usePatientMedicalTestsQuery(patientId);

  const [selectedImage, setSelectedImage] = useState(null);

  return (
    <>
      <section className="grid gap-4">
        <article className="rounded-2xl border border-medics-light/60 bg-medics-bg/60 p-6 shadow-xl backdrop-blur-sm">
          <div className="grid gap-4 md:grid-cols-[auto_1fr_auto] md:items-center">
            <div className="grid h-16 w-16 place-items-center rounded-2xl bg-medics-primary/20 text-medics-dark">
              <AvatarIcon size={32} />
            </div>

            <div>
              {badge ? (
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">
                  {badge}
                </p>
              ) : null}

              <h1 className="text-2xl font-black text-medics-dark">
                {name}
              </h1>

              <p className="mt-1 text-sm font-semibold text-medics-secondary">
                Patient ID: {patientId || "N/A"}
              </p>
            </div>

            {topPills.length ? (
              <div className="grid grid-cols-2 gap-2 md:grid-cols-2">
                {topPills.map((pill) => (
                  <StatPill
                    key={pill.label}
                    label={pill.label}
                    value={pill.value}
                  />
                ))}
              </div>
            ) : null}
          </div>
        </article>

        {sections.map((section) => {
          if (Array.isArray(section)) {
            return (
              <div
                key={section.map((item) => item.title).join("|")}
                className="grid gap-4 lg:grid-cols-2"
              >
                {section.map((group) => renderSection(group))}
              </div>
            );
          }

          return renderSection(section);
        })}

        <div className="grid gap-6 lg:grid-cols-2">
          {/* X-RAYS */}
          <article className="rounded-2xl border border-medics-light/60 bg-medics-bg/60 p-6 shadow-xl backdrop-blur-sm">
            <div className="mb-4">
              <div className="inline-flex items-center gap-2 rounded-xl bg-medics-primary/12 px-3 py-2 text-sm font-black text-medics-dark">
                <ImageIcon size={16} />
                <h2>X-Rays ({xrays?.length || 0})</h2>
              </div>
            </div>

            {xrays?.length > 0 ? ( 
              <div className="grid gap-4 sm:grid-cols-2">
                {
                xrays.map((item, index) => (
                  <div
                    key={index}
                    onClick={() =>
                      setSelectedImage(item.url || item.image_url)
                    }
                    className="group cursor-pointer overflow-hidden rounded-xl border border-medics-light/60 bg-medics-bg/30 shadow-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl"
                  >
                    <img
                      src={item.url || item.image_url}
                      alt={`X-Ray ${index + 1}`}
                      className="h-56 w-full object-cover transition duration-300 group-hover:scale-110"
                    />

                    <div className="p-3">
                      <p className="text-xs font-medium text-medics-accent">
                        {item.created_at || `X-Ray ${index + 1}`}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-medics-light/40 bg-medics-bg/20 py-12">
                <ImageIcon size={48} className="text-medics-accent/50" />
                <p className="text-sm font-semibold text-medics-accent">
                  No x-rays uploaded yet
                </p>
              </div>
            )}
          </article>

          {/* MEDICAL TESTS */}
          <article className="rounded-2xl border border-medics-light/60 bg-medics-bg/60 p-6 shadow-xl backdrop-blur-sm">
            <div className="mb-4">
              <div className="inline-flex items-center gap-2 rounded-xl bg-medics-primary/12 px-3 py-2 text-sm font-black text-medics-dark">
                <ImageIcon size={16} />
                <h2>Medical Tests ({medicalTests?.length || 0})</h2>
              </div>
            </div>

            {medicalTests?.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {medicalTests.map((item, index) => (
                  <div
                    key={index}
                    onClick={() =>
                      setSelectedImage(item.url || item.image_url)
                    }
                    className="group cursor-pointer overflow-hidden rounded-xl border border-medics-light/60 bg-medics-bg/30 shadow-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl"
                  >
                    <img
                      src={item.url || item.image_url}
                      alt={`Medical Test ${index + 1}`}
                      className="h-56 w-full object-cover transition duration-300 group-hover:scale-110"
                    />

                    <div className="p-3">
                      <p className="text-xs font-medium text-medics-accent">
                        {item.created_at || `Medical Test ${index + 1}`}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-medics-light/40 bg-medics-bg/20 py-12">
                <ImageIcon size={48} className="text-medics-accent/50" />
                <p className="text-sm font-semibold text-medics-accent">
                  No medical tests uploaded yet
                </p>
              </div>
            )}
          </article>
        </div>
      </section>

      {/* FULLSCREEN IMAGE VIEWER */}
      {selectedImage && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/95 backdrop-blur-sm"
          onClick={() => setSelectedImage(null)}
        >
          <button
            onClick={() => setSelectedImage(null)}
            className="absolute right-6 top-6 z-[10000] flex h-16 w-16 items-center justify-center rounded-full bg-white text-4xl font-bold text-black shadow-2xl transition-all duration-200 hover:scale-110"
          >
            ✕
          </button>

          <img
            src={selectedImage}
            alt="Preview"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[95vh] max-w-[95vw] object-contain"
          />
        </div>
      )}
    </>
  );
}

function renderSection(section) {
  const SectionIcon = section.icon;

  return (
    <article
      key={section.title}
      className="rounded-2xl border border-medics-light/60 bg-medics-bg/60 p-6 shadow-xl backdrop-blur-sm"
    >
      <SectionHeader
        icon={SectionIcon ? <SectionIcon size={16} /> : null}
        title={section.title}
      />
      <div
        className={`mt-4 grid gap-3 ${section.columnClassName || "sm:grid-cols-2"}`}
      >
        {section.items.map((item) => (
          <InfoRow key={item.label} label={item.label} value={item.value} />
        ))}
      </div>
    </article>
  );
}

function SectionHeader({ icon, title }) {
  return (
    <div className="inline-flex items-center gap-2 rounded-xl bg-medics-primary/12 px-3 py-2 text-sm font-black text-medics-dark">
      {icon}
      <h2>{title}</h2>
    </div>
  );
}

function StatPill({ label, value }) {
  return (
    <div className="flex min-h-24 aspect-square flex-col justify-between rounded-2xl border border-medics-light/60 bg-medics-bg/30 p-4 text-right md:text-left">
      <p className="text-[10px] font-bold uppercase tracking-wide text-medics-secondary">
        {label}
      </p>
      <p className="text-sm font-bold text-medics-dark">{value || "N/A"}</p>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="rounded-xl border border-medics-light/60 bg-medics-bg/30 px-4 py-3">
      <p className="text-xs font-bold uppercase tracking-wide text-medics-secondary">
        {label}
      </p>
      <p className="mt-1 text-sm font-semibold text-medics-dark">
        {value || "N/A"}
      </p>
    </div>
  );
}

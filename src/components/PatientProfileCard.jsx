import { UserCircle2 } from "lucide-react";

export default function PatientProfileCard({
  badge,
  name,
  patientId,
  topPills = [],
  sections = [],
  avatarIcon: AvatarIcon = UserCircle2,
}) {
  return (
    <section className="grid gap-4">
      <article className="rounded-2xl border border-medics-light/60 bg-medics-bg/60 p-6 shadow-xl backdrop-blur-sm">
        <div className="grid gap-4 md:grid-cols-[auto_1fr_auto] md:items-center">
          <div className="grid h-16 w-16 place-items-center rounded-2xl bg-medics-primary/20 text-medics-dark">
            <AvatarIcon size={32} />
          </div>

          <div>
            {badge ? <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">{badge}</p> : null}
            <h1 className="text-2xl font-black text-medics-dark">{name}</h1>
            <p className="mt-1 text-sm font-semibold text-medics-secondary">Patient ID: {patientId || "N/A"}</p>
          </div>

          {topPills.length ? (
            <div className="grid grid-cols-2 gap-2 md:grid-cols-2">
              {topPills.map((pill) => (
                <StatPill key={pill.label} label={pill.label} value={pill.value} />
              ))}
            </div>
          ) : null}
        </div>
      </article>

      {sections.map((section) => {
        if (Array.isArray(section)) {
          return (
            <div key={section.map((item) => item.title).join("|")} className="grid gap-4 lg:grid-cols-2">
              {section.map((group) => renderSection(group))}
            </div>
          );
        }

        return renderSection(section);
      })}
    </section>
  );
}

function renderSection(section) {
  const SectionIcon = section.icon;

  return (
    <article key={section.title} className="rounded-2xl border border-medics-light/60 bg-medics-bg/60 p-6 shadow-xl backdrop-blur-sm">
      <SectionHeader icon={SectionIcon ? <SectionIcon size={16} /> : null} title={section.title} />
      <div className={`mt-4 grid gap-3 ${section.columnClassName || "sm:grid-cols-2"}`}>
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
      <p className="text-[10px] font-bold uppercase tracking-wide text-medics-secondary">{label}</p>
      <p className="text-sm font-bold text-medics-dark">{value || "N/A"}</p>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="rounded-xl border border-medics-light/60 bg-medics-bg/30 px-4 py-3">
      <p className="text-xs font-bold uppercase tracking-wide text-medics-secondary">{label}</p>
      <p className="mt-1 text-sm font-semibold text-medics-dark">{value || "N/A"}</p>
    </div>
  );
}
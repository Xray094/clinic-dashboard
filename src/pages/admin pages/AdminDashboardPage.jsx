import { useMemo } from "react";
import { ArrowUpRight, BadgeCheck, BadgeDollarSign, Box, HeartPulse, LoaderCircle, Stethoscope } from "lucide-react";
import { useAdminOverview } from "../../repos/adminRepo";

const formatMoney = (value) => Number(value ?? 0).toFixed(2);

const statCards = [
  { key: "doctors", label: "Doctors", icon: Stethoscope },
  { key: "patients", label: "Patients", icon: HeartPulse },
  { key: "packages", label: "Packages", icon: Box },
  { key: "revenue", label: "Revenue", icon: BadgeDollarSign },
];

const formatName = (person) => `${person?.relationships?.user?.first_name ?? "Unknown"} ${person?.relationships?.user?.last_name ?? ""}`.trim();

export default function AdminDashboardPage() {
  const { data, isLoading, isError } = useAdminOverview();

  const cards = useMemo(() => {
    if (!data) {
      return [];
    }

    return statCards.map((card) => ({
      ...card,
      value: card.key === "revenue" ? formatMoney(data.revenue) : data.totals[card.key] ?? 0,
    }));
  }, [data]);

  return isLoading ? (
    <div className="grid min-h-[50vh] place-items-center rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/40">
      <div className="inline-flex items-center gap-2 text-sm font-semibold text-medics-accent">
        <LoaderCircle size={18} className="animate-spin" />
        Loading admin overview...
      </div>
    </div>
  ) : isError ? (
    <div className="rounded-[1.75rem] border border-red-400/40 bg-red-500/10 p-5 text-sm font-semibold text-red-200">Could not load admin overview.</div>
  ) : (
    <div className="space-y-6">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <article key={card.key} className="rounded-[1.75rem] border border-medics-light/60 bg-linear-to-b from-medics-bg/35 to-medics-bg/15 p-5 shadow-lg">
              <div className="flex items-center justify-between gap-3">
                <div className="inline-flex rounded-2xl bg-medics-primary/15 p-3 text-medics-accent">
                  <Icon size={20} />
                </div>
              </div>
              <p className="mt-4 text-sm font-bold uppercase tracking-[0.18em] text-medics-secondary">{card.label}</p>
              <p className="mt-1 text-4xl font-black text-medics-dark">{card.value}</p>
            </article>
          );
        })}
      </section>

      <section className="grid gap-4">
        <article className="rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">Overview</p>
              <h2 className="mt-1 text-xl font-black text-medics-dark">Admin snapshot</h2>
            </div>
            <ArrowUpRight size={20} className="text-medics-accent" />
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <InfoChip label="Top patient appointments" value={data.focus.top_patient_appointments} />
            <InfoChip label="Highest doctor rating" value={data.focus.highest_doctor_rating} />
          </div>
        </article>
      </section>

      <section className="grid gap-4 xl:grid-cols-3">
        <OverviewList
          title="Recent doctors"
          items={data.recent_doctors}
          emptyLabel="No doctors yet"
          renderItem={(doctor) => {
            const spec = doctor.attributes?.specialization?.toLowerCase() ?? "";
            const isExcludedSpec = spec === "pathologist" || spec === "radiologist";
            const rating = Number(doctor.attributes?.rating_average ?? 0).toFixed(1);

            return (
              <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/30 px-4 py-3">
                <p className="font-bold text-medics-dark">{formatName(doctor)}</p>
                <p className="text-sm text-medics-accent">
                  {doctor.attributes?.specialization}
                  {!isExcludedSpec && ` · Rating ${rating}`}
                </p>
              </div>
            );
          }}
        />
        <OverviewList title="Top patients" items={data.top_patients} emptyLabel="No patients yet" renderItem={(patient) => (
          <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/30 px-4 py-3">
            <p className="font-bold text-medics-dark">{formatName(patient)}</p>
            <p className="text-sm text-medics-accent">Appointments: {patient.attributes?.appointments_count ?? 0}</p>
          </div>
        )} />
        <OverviewList title="Packages" items={data.packages} emptyLabel="No packages yet" renderItem={(pkg) => (
          <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/30 px-4 py-3">
            <p className="font-bold text-medics-dark">{pkg.attributes?.name}</p>
            <p className="text-sm text-medics-accent">Balance {pkg.attributes?.balance_amount}</p>
          </div>
        )} />
      </section>
    </div>
  );
}

function InfoChip({ label, value }) {
  return (
    <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/30 px-4 py-3">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-medics-secondary">{label}</p>
      <p className="mt-1 text-2xl font-black text-medics-dark">{value}</p>
    </div>
  );
}

function OverviewList({ title, items, emptyLabel, renderItem }) {
  return (
    <article className="rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">{title}</p>
      <div className="mt-4 space-y-3">{items.length ? items.map((item) => <div key={item.id}>{renderItem(item)}</div>) : <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/30 px-4 py-3 text-sm font-medium text-medics-accent">{emptyLabel}</div>}</div>
    </article>
  );
}
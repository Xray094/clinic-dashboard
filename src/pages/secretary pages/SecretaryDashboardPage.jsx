import { useMemo } from "react";
import { LoaderCircle, Package, Users, CalendarDays } from "lucide-react";
import { useSecretaryPackagesQuery, useSecretaryPatientsQuery, useSecretaryAppointmentsTodayQuery } from "../../repos/secretaryRepo";

export default function SecretaryDashboardPage() {
  const { data: patientsData, isLoading: patientsLoading } = useSecretaryPatientsQuery({ page: 1 });
  const { data: packagesData, isLoading: packagesLoading } = useSecretaryPackagesQuery();
  const { data: appointmentsTodayData, isLoading: appointmentsLoading } = useSecretaryAppointmentsTodayQuery();

  const cards = useMemo(() => {
    return [
      { key: "patients", label: "Patients", value: patientsData?.meta?.total ?? 0, icon: Users },
      { key: "packages", label: "Packages", value: packagesData?.meta?.total ?? 0, icon: Package },
      { key: "appointments", label: "Appointments today", value: appointmentsTodayData?.count ?? 0, icon: CalendarDays },
    ];
  }, [packagesData?.meta?.total, patientsData?.meta?.total, appointmentsTodayData?.count]);

  if (patientsLoading || packagesLoading || appointmentsLoading) {
    return (
      <div className="grid min-h-[50vh] place-items-center rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/40">
        <div className="inline-flex items-center gap-2 text-sm font-semibold text-medics-accent">
          <LoaderCircle size={18} className="animate-spin" />
          Loading secretary overview...
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <article key={card.key} className="rounded-[1.75rem] border border-medics-light/60 bg-linear-to-b from-medics-bg/35 to-medics-bg/15 p-5 shadow-lg">
              <div className="flex items-center justify-between gap-3">
                <div className="inline-flex rounded-2xl bg-medics-secondary/15 p-3 text-medics-accent">
                  <Icon size={20} />
                </div>
              </div>
              <p className="mt-4 text-sm font-bold uppercase tracking-[0.18em] text-medics-secondary">{card.label}</p>
              <p className="mt-1 text-4xl font-black text-medics-dark">{card.value}</p>
         
            </article>
          );
        })}
      </section>
    </div>
  );
}



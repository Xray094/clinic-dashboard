import { useNavigate, useParams } from "react-router-dom";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  UserRound,
  ArrowLeft,
  PencilLine,
} from "lucide-react";
import { useAdminDoctorAgenda, useDoctorsQuery } from "../../repos/adminRepo";
import { useMemo, useState } from "react";

const appointmentLabelClass = {
  pending: "medics-status-pending",
  completed: "medics-status-completed",
  cancelled: "medics-status-canceled",
  no_show: "medics-status-noshow",
};

export default function AdminDoctorSchedulePage() {
  const navigate = useNavigate();
  const { doctorId } = useParams();
  const numericDoctorId = Number(doctorId);

  const { data: agendaData, isLoading } = useAdminDoctorAgenda(numericDoctorId);
  const agenda = agendaData?.data?.attributes?.agenda ?? [];

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-4 rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
        <button
          onClick={() => navigate("/admin/doctors")}
          className="inline-flex items-center gap-2 rounded-2xl border border-medics-light/60 bg-medics-bg/40 px-4 py-3 text-sm font-semibold text-medics-dark transition-all hover:border-medics-secondary"
        >
          <ArrowLeft size={16} />
          Back to doctors
        </button>

        <button
          onClick={() => navigate(`/admin/doctors/${doctorId}/schedule`)}
          className="ml-auto inline-flex items-center gap-2 rounded-2xl border border-medics-light/60 bg-medics-bg/40 px-4 py-3 text-sm font-semibold text-medics-dark transition-all hover:border-medics-secondary"
        >
          <PencilLine size={16} />
          Edit scheduale
        </button>
      </div>

      <DoctorAgendaPanelll
        title="Working agenda"
        subtitle="7-day schedule view"
        agenda={agenda}
        emptyMessage={
          isLoading
            ? "Loading agenda..."
            : "No working days or appointments found for this doctor."
        }
      />
    </section>
  );
}
  function DoctorAgendaPanelll({
  title,
  subtitle,
  agenda = [],
  emptyMessage = "No agenda available.",
  onSelectAppointment,
}) {
  const [selectedDate, setSelectedDate] = useState(agenda[0]?.full_date ?? null);

  const selectedDay = useMemo(() => {
    const dayToPick = selectedDate ?? agenda[0]?.full_date ?? null;
    return agenda.find((day) => day.full_date === dayToPick) ?? agenda[0] ?? null;
  }, [agenda, selectedDate]);

  const selectedDayAppointments = selectedDay?.booked_appointments ?? selectedDay?.appointments ?? [];

  return (
    <section className="rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">{title}</p>
          <h2 className="mt-1 text-xl font-black text-medics-dark">{subtitle} ejfoijgegiergjo</h2>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-medics-light/60 bg-medics-bg/35 px-3 py-2 text-xs font-bold text-medics-accent">
          <CalendarDays size={14} />
          7 day agenda
        </div>
      </div>

      {agenda.length ? (
        <>
          <div className="mt-4 grid gap-2 md:grid-cols-2 xl:grid-cols-7">
            {agenda.map((day) => {
              const isSelected = selectedDate === day.full_date;

              return (
                <button
                  key={day.full_date}
                  type="button"
                  onClick={() => setSelectedDate(day.full_date)}
                  className={`rounded-2xl border p-3 text-left transition-all ${
                    isSelected
                      ? "border-medics-primary/50 bg-medics-primary/12 shadow-lg shadow-medics-primary/10"
                      : "border-medics-light/60 bg-medics-bg/30 hover:border-medics-secondary/70"
                  }`}
                >
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">{day.day_name}</p>
                  <p className="mt-1 text-2xl font-black text-medics-dark">{day.day_number}</p>
                  <p className="text-xs font-semibold text-medics-accent">{day.month_name}</p>
                  <p className="mt-2 text-[11px] font-semibold text-medics-accent">
                    {(day.booked_appointments ?? day.appointments ?? []).length} appointments
                  </p>
                </button>
              );
            })}
          </div>

          <div className="mt-5 rounded-3xl border border-medics-light/60 bg-medics-bg/30 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">Selected day</p>
                <h3 className="mt-1 text-lg font-black text-medics-dark">
                  {selectedDay?.day_name} {selectedDay?.day_number} {selectedDay?.month_name}
                </h3>
              </div>
              <div className="flex items-center gap-2 text-xs font-bold text-medics-accent">
                <ChevronLeft size={14} />
                <ChevronRight size={14} />
                Tap another day
              </div>
            </div>

            <div className="mt-4 space-y-3">
              {selectedDayAppointments.length ? (
                selectedDayAppointments.map((appointmentItem) => (
                  <button
                    key={appointmentItem.appointment_id}
                    type="button"
                    onClick={() => onSelectAppointment?.(appointmentItem.appointment_id)}
                    className="w-full rounded-2xl border border-medics-light/60 bg-medics-bg/35 p-4 text-left transition-all "
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="inline-flex items-center gap-2 text-sm font-bold text-medics-dark">
                          <UserRound size={14} className="text-medics-accent" />
                          {appointmentItem.patient_name}
                        </p>
                        <p className="mt-1 text-sm text-medics-accent">{appointmentItem.reason}</p>
                      </div>
                      <span
                        className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] ${
                          appointmentLabelClass[appointmentItem.status] ??
                          "border-medics-light/60 bg-medics-bg/40 text-medics-dark"
                        }`}
                      >
                        {appointmentItem.status}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-3 text-sm font-semibold text-medics-dark">
                      <span className="inline-flex items-center gap-1 rounded-full border border-medics-light/60 bg-medics-bg/30 px-3 py-1 text-xs font-semibold text-medics-accent">
                        <Clock3 size={12} />
                        {appointmentItem.start_time} - {appointmentItem.end_time}
                      </span>
                      <span className="text-xs text-medics-accent">
                        Appointment #{appointmentItem.appointment_id}
                      </span>
                    </div>
                  </button>
                ))
              ) : (
                <div className="rounded-2xl border border-dashed border-medics-light/60 bg-medics-bg/25 px-4 py-6 text-sm font-semibold text-medics-accent">
                  No appointments on this working day.
                </div>
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="mt-4 rounded-2xl border border-dashed border-medics-light/60 bg-medics-bg/30 px-4 py-6 text-sm font-semibold text-medics-accent">
          {emptyMessage}
        </div>
      )}
    </section>
  );
}
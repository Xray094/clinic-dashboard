import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowDownUp,
  ArrowRight,
  ArrowUp,
  CalendarDays,
  Check,
  ChevronDown,
  ClipboardList,
  Clock3,
  Download,
  HeartPulse,
  LoaderCircle,
  LogOut,
  Package,
  Ruler,
  Search,
  Stethoscope,
  Sun,
  Moon,
  UserCircle2,
  UserRound,
  Wallet,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { usePackageQuery } from "../../repos/adminRepo";
import api, { downloadApiFile } from "../../services/api";
import { reschedulePatientAppointment } from "../../services/patientService";
import { useAuthStore } from "../../store/useAuthStore";
import PatientProfileCard from "../../components/PatientProfileCard";
import { formatDateOnly } from "../../utils/patientUtils";

const specializationOptions = [
  "General Practitioner",
  "Cardiologist",
  "Pulmonologist",
  "Gastroenterologist",
  "Otolaryngologist",
  "Dentist",
  "Ophthalmologist",
  "Urologist",
  "Hepatologist",
  "Traumatologist",
  "Gynecologist",
  "Neurologist",
  "Geneticist",
];

const secretarySessionKey = "medics-secretary-session";

const mapMeta = (meta) => ({
  page: meta?.current_page ?? 1,
  totalPages: meta?.last_page ?? 1,
  total: meta?.total ?? 0,
});

const getAttributes = (resource) => resource?.attributes ?? resource ?? {};

const getUser = (resource) => resource?.relationships?.user?.[0] ?? resource?.relationships?.user ?? null;

//for profile
const rootUser = (resource) => resource?.relationships?.user;
const userAttrs = rootUser?.attributes || {};

const patientRel = rootUser?.relationships?.patient;
const patientAttrs = patientRel?.attributes || {};

const personal = patientAttrs.personal_data || {};
const emergency = patientAttrs.emergency_contact || {};
const health = patientAttrs.health_assessment || {};
const lifestyle = patientAttrs.life_style || {};
const user = userAttrs;
const name = `${userAttrs.first_name || personal.first_name || ""} ${userAttrs.last_name || personal.last_name || ""}`.trim();
//end of profiel

const formatMoney = (value) => {
  const numericValue = Number(value ?? 0);

  if (Number.isNaN(numericValue)) {
    return "0.00";
  }

  return numericValue.toFixed(2);
};

const parseAppointmentDateTime = (appointmentDate, startTime) => {
  if (!appointmentDate || !startTime) {
    return null;
  }

  const dateMatch = String(appointmentDate).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  const timeMatch = String(startTime).trim().match(/^(\d{2}):(\d{2})(?::(\d{2}))?/);

  if (dateMatch && timeMatch) {
    const [, year, month, day] = dateMatch;
    const [, hours, minutes, seconds = "0"] = timeMatch;
    const appointmentDateTime = new Date(Number(year), Number(month) - 1, Number(day), Number(hours), Number(minutes), Number(seconds));

    return Number.isNaN(appointmentDateTime.getTime()) ? null : appointmentDateTime;
  }

  const fallbackDateTime = new Date(`${String(appointmentDate).trim()}T${String(startTime).trim()}`);

  return Number.isNaN(fallbackDateTime.getTime()) ? null : fallbackDateTime;
};

const fetchDoctors = async (params = {}) => {
  const response = await api.get("/doctors", {
    params: {
      page: params.page,
      search: params.search || undefined,
      specialization: params.specialization || undefined,
      gender: params.gender || undefined,
    },
  });

  return {
    data: response.data?.data ?? [],
    meta: mapMeta(response.data?.meta),
  };
};

const fetchAvailableDays = async (doctorId) => {
  const response = await api.get(`/doctors/${doctorId}/available-days`);
  return response.data?.data?.attributes?.days ?? [];
};

const fetchAvailableSlots = async ({ doctorId, date }) => {
  const response = await api.get("/appointments/available-slots", {
    params: {
      doctor_id: doctorId,
      date,
    },
  });

  return response.data?.data?.attributes?.slots ?? [];
};

const fetchPatientAppointments = async (params = {}) => {
  const response = await api.get("/patient/appointments", {
    params: {
      page: params.page,
      search: params.search || undefined,
      specialization: params.specialization || undefined,
      status: params.status || undefined,
      day: params.day || undefined,
    },
  });

  return {
    data: response.data?.data ?? [],
    meta: mapMeta(response.data?.meta),
  };
};

const cancelAppointment = async (appointmentId) => {
  const response = await api.patch(`/appointments/${appointmentId}/update`);
  return response.data;
};

const bookAppointment = async ({ doctorId, date, time, reason }) => {
  const response = await api.post("/appointments/storeAppointment", {
    doctor_id: doctorId,
    date,
    time,
    reason,
  });

  return response.data;
};

const normalizeTime = (time) => String(time ?? "").slice(0, 5);

const isPastSlotInDamascus = (date, time) => {
  if (!date || !time) {
    return false;
  }

  const nowParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Damascus",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date()).reduce((parts, part) => {
    parts[part.type] = part.value;
    return parts;
  }, {});
  const today = `${nowParts.year}-${nowParts.month}-${nowParts.day}`;

  if (String(date) !== today) {
    return false;
  }

  const [slotHours, slotMinutes] = normalizeTime(time).split(":").map(Number);
  const slotTotalMinutes = slotHours * 60 + slotMinutes;
  const currentTotalMinutes = Number(nowParts.hour) * 60 + Number(nowParts.minute);

  return Number.isFinite(slotTotalMinutes) && slotTotalMinutes < currentTotalMinutes;
};

const getDamascusNowParts = () => new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Damascus",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
}).formatToParts(new Date()).reduce((parts, part) => {
  parts[part.type] = part.value;
  return parts;
}, {});

const isAtLeastHoursFromNowInDamascus = (date, time, hours) => {
  const dateMatch = String(date ?? "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  const timeMatch = String(time ?? "").match(/^(\d{2}):(\d{2})(?::(\d{2}))?/);

  if (!dateMatch || !timeMatch) {
    return false;
  }

  const [, year, month, day] = dateMatch;
  const [, hour, minute, second = "0"] = timeMatch;
  const nowParts = getDamascusNowParts();
  const appointmentWallClock = Date.UTC(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute), Number(second));
  const currentWallClock = Date.UTC(
    Number(nowParts.year),
    Number(nowParts.month) - 1,
    Number(nowParts.day),
    Number(nowParts.hour),
    Number(nowParts.minute),
    Number(nowParts.second),
  );

  return appointmentWallClock - currentWallClock >= hours * 60 * 60 * 1000;
};

const getVisibleSlots = (date, slots = []) => slots.filter((slot) => {
  const slotValue = typeof slot === "string" ? slot : slot.time ?? slot.start_time ?? slot.value ?? slot.label;
  return !isPastSlotInDamascus(date, slotValue);
});

const rechargeWallet = async ({ packageId }) => {
  const response = await api.post("/invoices/wallet/charge", {
    package_id: packageId,
  });

  return response.data;
};

const fetchInvoices = async (params = {}) => {
  const response = await api.get("/invoices", {
    params: {
      page: params.page,
      limit: params.limit ?? 8,
    },
  });

  return {
    invoices: response.data?.data?.invoices ?? [],
    meta: mapMeta(response.data?.data?.meta),
  };
};

const mergeWalletBalance = (user, nextBalance) => {
  const numericBalance = Number(nextBalance);

  if (Number.isNaN(numericBalance)) {
    return user;
  }

  return {
    ...user,
    wallet_balance: numericBalance,
    attributes: {
      ...(user?.attributes ?? {}),
      wallet_balance: numericBalance,
    },
  };
};

export default function PatientDeskWorkspace() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, token, logout, setAuth } = useAuthStore();
  const [activeTab, setActiveTab] = useState("booking");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [selectedSpecializations, setSelectedSpecializations] = useState([]);
  const [genderFilter, setGenderFilter] = useState("");
  const [sessionPriceSort, setSessionPriceSort] = useState("none");
  const [specializationOpen, setSpecializationOpen] = useState(false);
  const [genderOpen, setGenderOpen] = useState(false);
  const [selectedDoctorId, setSelectedDoctorId] = useState(null);
  const [selectedDayDate, setSelectedDayDate] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [reason, setReason] = useState("Follow-up visit");
  const [buyingPackageId, setBuyingPackageId] = useState(null);
  const [selectedPackageToBuy, setSelectedPackageToBuy] = useState(null);
  const [recentInvoice, setRecentInvoice] = useState(null);
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState(null);
  const [invoicePage, setInvoicePage] = useState(1);
  const [cancellingAppointmentId, setCancellingAppointmentId] = useState(null);
  const [appointmentToReschedule, setAppointmentToReschedule] = useState(null);
  const [appointmentPage, setAppointmentPage] = useState(1);
  const [appointmentSearch, setAppointmentSearch] = useState("");
  const [appointmentSpecialization, setAppointmentSpecialization] = useState("");
  const [appointmentStatus, setAppointmentStatus] = useState("");
  const [appointmentDay, setAppointmentDay] = useState("");
  const [theme, setTheme] = useState("dark");

  const accountAttributes = user?.attributes ?? {};
  const patientProfile = user?.relationships?.patient ?? null;
  const patientProfileAttributes = patientProfile?.attributes ?? {};
  const patientProfileUser = getUser(patientProfile);
  const patientName = `${accountAttributes.first_name ?? patientProfileUser?.first_name ?? "Patient"} ${accountAttributes.last_name ?? patientProfileUser?.last_name ?? ""}`.trim();
  const walletBalance = Number(
    accountAttributes.wallet_balance ??
      patientProfileAttributes.wallet_balance ??
      user?.wallet_balance ??
      0,
  );

  const doctorsParams = {
    page,
    search,
    specialization: selectedSpecializations.length ? selectedSpecializations.join(",") : undefined,
    gender: genderFilter || undefined,
  };

  const { data: doctorsData, isLoading: doctorsLoading } = useQuery({
    queryKey: ["patient-desk", "doctors", doctorsParams],
    queryFn: () => fetchDoctors(doctorsParams),
  });

  const { data: packagesData } = usePackageQuery();
  const appointmentParams = {
    page: appointmentPage,
    search: appointmentSearch,
    specialization: appointmentSpecialization,
    status: appointmentStatus,
    day: appointmentDay,
  };
  const { data: appointmentsData, isLoading: appointmentsLoading } = useQuery({
    queryKey: ["patient-desk", "appointments", appointmentParams],
    queryFn: () => fetchPatientAppointments(appointmentParams),
    enabled: Boolean(user),
  });
  const invoiceParams = {
    page: invoicePage,
    limit: 8,
  };
  const { data: invoiceData } = useQuery({
    queryKey: ["patient-desk", "invoices", invoiceParams],
    queryFn: () => fetchInvoices(invoiceParams),
    enabled: Boolean(user),
  });

  const doctors = useMemo(() => {
    const nextDoctors = doctorsData?.data ?? [];

    if (sessionPriceSort === "none") {
      return nextDoctors;
    }

    return [...nextDoctors].sort((leftDoctor, rightDoctor) => {
      const leftPrice = Number(leftDoctor?.attributes?.session_price ?? leftDoctor?.session_price ?? 0);
      const rightPrice = Number(rightDoctor?.attributes?.session_price ?? rightDoctor?.session_price ?? 0);

      return sessionPriceSort === "asc" ? leftPrice - rightPrice : rightPrice - leftPrice;
    });
  }, [doctorsData?.data, sessionPriceSort]);

  const packages = packagesData?.data ?? [];
  const appointments = appointmentsData?.data ?? [];
  const appointmentMeta = appointmentsData?.meta ?? { page: 1, totalPages: 1, total: 0 };
  const meta = doctorsData?.meta ?? { page: 1, totalPages: 1, total: 0 };
  const invoices = invoiceData?.invoices ?? [];
  const invoiceMeta = invoiceData?.meta ?? { page: 1, totalPages: 1, total: 0 };

  const selectedDoctor = useMemo(
    () => doctors.find((doctor) => String(doctor.id) === String(selectedDoctorId)) ?? null,
    [doctors, selectedDoctorId],
  );
  const selectedDoctorUser = getUser(selectedDoctor);
  const selectedDoctorAttributes = getAttributes(selectedDoctor);

  const availableDaysQuery = useQuery({
    queryKey: ["patient-desk", "days", selectedDoctorId],
    queryFn: () => fetchAvailableDays(selectedDoctorId),
    enabled: Boolean(selectedDoctorId),
  });

  const availableDays = useMemo(() => (availableDaysQuery.data ?? []).slice(0, 7), [availableDaysQuery.data]);
  const selectedDay = availableDays.find((day) => (day.full_date ?? day.date) === selectedDayDate) ?? null;

  const availableSlotsQuery = useQuery({
    queryKey: ["patient-desk", "slots", selectedDoctorId, selectedDayDate],
    queryFn: () => fetchAvailableSlots({ doctorId: selectedDoctorId, date: selectedDayDate }),
    enabled: Boolean(selectedDoctorId && selectedDayDate),
  });

  const canBook = walletBalance >= Number(selectedDoctorAttributes?.session_price ?? 0);

  const bookMutation = useMutation({
    mutationFn: bookAppointment,
    onSuccess: (response) => {
      const nextBalance = response?.data?.current_balance;

      if (typeof nextBalance !== "undefined") {
        setAuth(mergeWalletBalance(useAuthStore.getState().user, nextBalance), token);
      }

      if (response?.data?.invoice_id) {
        setRecentInvoice({
          invoiceId: response.data.invoice_id,
          invoiceNumber: response.data.invoice_number,
          title: "Appointment invoice",
        });
      }

      queryClient.invalidateQueries({ queryKey: ["patient-desk", "appointments"] });
      queryClient.invalidateQueries({ queryKey: ["patient-desk", "slots"] });
      queryClient.invalidateQueries({ queryKey: ["patient-desk", "days"] });
      queryClient.invalidateQueries({ queryKey: ["patient-desk", "invoices"] });
    },
  });

  const rechargeMutation = useMutation({
    mutationFn: rechargeWallet,
    onSuccess: (response) => {
      const nextBalance = response?.data?.current_balance;

      if (typeof nextBalance !== "undefined") {
        setAuth(mergeWalletBalance(useAuthStore.getState().user, nextBalance), token);
      }

      if (response?.data?.invoice_id) {
        setRecentInvoice({
          invoiceId: response.data.invoice_id,
          invoiceNumber: response.data.invoice_number,
          title: "Wallet recharge invoice",
        });
      }

      queryClient.invalidateQueries({ queryKey: ["patient-desk", "invoices"] });
    },
  });

  const cancelAppointmentMutation = useMutation({
    mutationFn: cancelAppointment,
    onMutate: (appointmentId) => {
      setCancellingAppointmentId(appointmentId);
    },
    onSuccess: (response) => {
      const nextBalance = response?.data?.current_balance;

      if (typeof nextBalance !== "undefined") {
        setAuth(mergeWalletBalance(useAuthStore.getState().user, nextBalance), token);
      }

      if (response?.data?.refund_invoice_id) {
        setRecentInvoice({
          invoiceId: response.data.refund_invoice_id,
          invoiceNumber: response.data.refund_invoice_number,
          title: "Appointment cancellation refund invoice",
        });
      }

      queryClient.invalidateQueries({ queryKey: ["patient-desk", "appointments"] });
      queryClient.invalidateQueries({ queryKey: ["patient-desk", "invoices"] });
    },
    onSettled: () => {
      setCancellingAppointmentId(null);
    },
  });

  const rescheduleMutation = useMutation({
    mutationFn: reschedulePatientAppointment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["patient-desk", "appointments"] });
      queryClient.invalidateQueries({ queryKey: ["patient-desk", "slots"] });
      queryClient.invalidateQueries({ queryKey: ["patient-desk", "days"] });
      setAppointmentToReschedule(null);
    },
  });

  useEffect(() => {
    setSelectedDayDate(null);
    setSelectedSlot(null);
  }, [selectedDoctorId]);

  useEffect(() => {
    setSelectedSlot(null);
  }, [selectedDayDate]);

  useEffect(() => {
    if (selectedDoctorId && !doctors.some((doctor) => String(doctor.id) === String(selectedDoctorId))) {
      setSelectedDoctorId(null);
      setSelectedDayDate(null);
      setSelectedSlot(null);
    }
  }, [doctors, selectedDoctorId]);

  useEffect(() => {
    if (selectedDayDate && availableDays.length && !availableDays.some((day) => (day.full_date ?? day.date) === selectedDayDate)) {
      setSelectedDayDate(null);
    }
  }, [availableDays, selectedDayDate]);

  const handleSignOut = () => {
    const secretarySnapshot = sessionStorage.getItem(secretarySessionKey);

    logout();

    if (secretarySnapshot) {
      try {
        const parsed = JSON.parse(secretarySnapshot);
        setAuth(parsed.user, parsed.token);
      } catch {
        // Ignore malformed snapshots and fall back to login.
      }

      sessionStorage.removeItem(secretarySessionKey);
      navigate("/secretary/dashboard", { replace: true });
      return;
    }

    navigate("/secretary/login", { replace: true });
  };

  const clearFilters = () => {
    setPage(1);
    setSearch("");
    setSelectedSpecializations([]);
    setGenderFilter("");
    setSessionPriceSort("none");
    setSpecializationOpen(false);
    setGenderOpen(false);
  };

  const toggleSpecialization = (specialization) => {
    setSelectedSpecializations((current) =>
      current.includes(specialization)
        ? current.filter((item) => item !== specialization)
        : [...current, specialization],
    );
    setPage(1);
  };
  const toggleTheme = () => {
    setTheme((currentTheme) => {
      const nextTheme = currentTheme === "dark" ? "light" : "dark";
      localStorage.setItem("medics-theme", nextTheme);
      if (nextTheme === "light") {
        document.documentElement.setAttribute("data-theme", "light");
      } else {
        document.documentElement.removeAttribute("data-theme");
      }
      return nextTheme;
    });
  };

  const cycleSessionPriceSort = () => {
    setSessionPriceSort((current) => (current === "none" ? "desc" : current === "desc" ? "asc" : "none"));
  };

  const handleBookNow = async () => {
    if (!selectedDoctorId || !selectedDayDate || !selectedSlot) {
      return;
    }

    await bookMutation.mutateAsync({
      doctorId: selectedDoctorId,
      date: selectedDayDate,
      time: typeof selectedSlot === "string" ? selectedSlot : selectedSlot?.time ?? selectedSlot?.start_time ?? selectedSlot?.value,
      reason,
    });

    setSelectedDoctorId(null);
    setSelectedDayDate(null);
    setSelectedSlot(null);
  };

  const handleBuyPackage = async (selectedPackage) => {
    setBuyingPackageId(selectedPackage.id);

    try {
      await rechargeMutation.mutateAsync({ packageId: selectedPackage.id });
    } finally {
      setBuyingPackageId(null);
      setSelectedPackageToBuy(null);
    }
  };

  const openDoctorBooking = (doctorId) => {
    setSelectedDoctorId(doctorId);
    setSelectedDayDate(null);
    setSelectedSlot(null);
  };

  const closeDoctorBooking = () => {
    setSelectedDoctorId(null);
    setSelectedDayDate(null);
    setSelectedSlot(null);
  };

  const handleDownloadInvoice = async (invoiceId, invoiceNumber) => {
    setDownloadingInvoiceId(invoiceId);

    try {
      await downloadApiFile(`/invoices/${invoiceId}/download`, `invoice_${invoiceNumber}.pdf`);
    } finally {
      setDownloadingInvoiceId(null);
    }
  };

  const handleCancelAppointment = async (appointmentId) => {
    await cancelAppointmentMutation.mutateAsync(appointmentId);
  };

  const handleRescheduleAppointment = async ({ appointmentId, date, time }) => {
    await rescheduleMutation.mutateAsync({ appointmentId, date, time });
  };

  return (
    <main className="h-screen w-full overflow-hidden bg-medics-bg p-4 lg:p-6">
      <RescheduleAppointmentModal
        key={appointmentToReschedule?.id ?? "reschedule-closed"}
        appointment={appointmentToReschedule}
        onClose={() => setAppointmentToReschedule(null)}
        onConfirm={handleRescheduleAppointment}
        isPending={rescheduleMutation.isPending}
      />
      <PackagePurchaseConfirmModal
        isOpen={Boolean(selectedPackageToBuy)}
        selectedPackage={selectedPackageToBuy}
        patientName={patientName}
        onClose={() => setSelectedPackageToBuy(null)}
        onConfirm={handleBuyPackage}
      />

      <div className="grid h-full min-h-0 gap-4 lg:grid-cols-[280px_1fr]">
        <aside className="flex h-full min-h-0 flex-col rounded-4xl border border-medics-light/70 bg-medics-bg/70 p-4 shadow-2xl backdrop-blur-sm">
          <div className="flex items-center gap-3 border-b border-medics-light/40 pb-4">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-linear-to-br from-medics-secondary to-medics-primary text-white shadow-lg shadow-medics-primary/40">
              <UserCircle2 size={22} />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-accent">Patient desk</p>
              <p className="text-lg font-black text-medics-dark">{patientName}</p>
            </div>
            <button
                onClick={toggleTheme}
                className="p-2 rounded-xl border border-medics-light/60 bg-medics-bg/40 text-medics-dark hover:border-medics-secondary transition-all ml-5"
                title={theme === "light" ? "Switch to Dark" : "Switch to Light"}
              >
                {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
              </button>
          </div>

          <div className="mt-4 space-y-2 rounded-3xl border border-medics-light/60 bg-medics-bg/35 p-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-medics-secondary">Wallet balance</p>
            <p className="text-xl font-black text-medics-dark">${formatMoney(walletBalance)}</p>
            <p className="text-xs font-medium text-medics-accent">{accountAttributes.email || patientProfileUser?.email || "Patient account"}</p>
          </div>

          <nav className="mt-4 space-y-2">
            <SidebarTabButton active={activeTab === "booking"} icon={CalendarDays} label="Booking" onClick={() => setActiveTab("booking")} />
            <SidebarTabButton active={activeTab === "profile"} icon={UserRound} label="Profile" onClick={() => setActiveTab("profile")} />
            <SidebarTabButton active={activeTab === "appointments"} icon={ClipboardList} label="Appointments" onClick={() => setActiveTab("appointments")} />
            <SidebarTabButton active={activeTab === "packages"} icon={Package} label="Buy package" onClick={() => setActiveTab("packages")} />
            <SidebarTabButton active={activeTab === "invoices"} icon={Download} label="Invoices" onClick={() => setActiveTab("invoices")} />
          </nav>

          <button
            type="button"
            onClick={handleSignOut}
            className="mt-auto inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-medics-light/60 bg-medics-bg/40 px-4 py-3 text-sm font-bold text-medics-dark transition-all hover:border-medics-secondary"
          >
            <LogOut size={16} />
            Sign out
          </button>
        </aside>

        <section className="flex h-full min-h-0 flex-col overflow-hidden rounded-4xl border border-medics-light/70 bg-medics-bg/60 shadow-2xl backdrop-blur-sm">
          <div className="min-h-0 flex-1 overflow-y-auto">
            {recentInvoice ? (
              <div className="border-b border-medics-light/40 bg-medics-secondary/10 px-4 py-3 sm:px-6">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-medics-secondary/20 bg-medics-bg/70 px-4 py-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">{recentInvoice.title}</p>
                    <p className="mt-1 text-sm font-semibold text-medics-dark">Invoice #{recentInvoice.invoiceNumber}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleDownloadInvoice(recentInvoice.invoiceId, recentInvoice.invoiceNumber)}
                      disabled={downloadingInvoiceId === recentInvoice.invoiceId}
                      className="inline-flex items-center gap-2 rounded-2xl bg-linear-to-r from-medics-primary to-medics-secondary px-4 py-2 text-sm font-bold text-white shadow-lg shadow-medics-primary/20"
                    >
                      {downloadingInvoiceId === recentInvoice.invoiceId ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" /> : <Download size={16} />}
                      Download invoice
                    </button>
                    <button type="button" onClick={() => setRecentInvoice(null)} className="rounded-2xl border border-medics-light/60 px-3 py-2 text-sm font-bold text-medics-dark">
                      Dismiss
                    </button>
                  </div>
                </div>
              </div>
            ) : null}

            {activeTab === "booking" ? (
              <BookingTab
                walletBalance={walletBalance}
                doctors={doctors}
                doctorsLoading={doctorsLoading}
                doctorsMeta={meta}
                search={search}
                setSearch={setSearch}
                selectedSpecializations={selectedSpecializations}
                specializationOpen={specializationOpen}
                setSpecializationOpen={setSpecializationOpen}
                genderFilter={genderFilter}
                genderOpen={genderOpen}
                setGenderOpen={setGenderOpen}
                sessionPriceSort={sessionPriceSort}
                setPage={setPage}
                clearFilters={clearFilters}
                toggleSpecialization={toggleSpecialization}
                cycleSessionPriceSort={cycleSessionPriceSort}
                selectedDoctorId={selectedDoctorId}
                selectedDoctor={selectedDoctor}
                selectedDoctorUser={selectedDoctorUser}
                selectedDay={selectedDay}
                selectedDayDate={selectedDayDate}
                selectedSlot={selectedSlot}
                selectedDoctorAttributes={selectedDoctorAttributes}
                availableDays={availableDays}
                availableDaysQuery={availableDaysQuery}
                availableSlotsQuery={availableSlotsQuery}
                reason={reason}
                setReason={setReason}
                setSelectedDayDate={setSelectedDayDate}
                setSelectedSlot={setSelectedSlot}
                canBook={canBook}
                onOpenDoctor={openDoctorBooking}
                onCloseDoctor={closeDoctorBooking}
                onBookNow={handleBookNow}
                bookingPending={bookMutation.isPending}
              />
            ) : null}

            {activeTab === "profile" ? (
              <ProfileTab
                patientName={patientName}
                patientProfile={patientProfile}
                patientProfileAttributes={patientProfileAttributes}
                accountAttributes={accountAttributes}
                walletBalance={walletBalance}
              />
            ) : null}

            {activeTab === "appointments" ? (
              <AppointmentsTab
                appointments={appointments}
                appointmentMeta={appointmentMeta}
                isLoading={appointmentsLoading}
                onOpenAppointment={(appointmentId) => navigate(`/patient-desk/appointments/${appointmentId}`)}
                search={appointmentSearch}
                setSearch={(value) => {
                  setAppointmentPage(1);
                  setAppointmentSearch(value);
                }}
                specialization={appointmentSpecialization}
                setSpecialization={(value) => {
                  setAppointmentPage(1);
                  setAppointmentSpecialization(value);
                }}
                status={appointmentStatus}
                setStatus={(value) => {
                  setAppointmentPage(1);
                  setAppointmentStatus(value);
                }}
                day={appointmentDay}
                setDay={(value) => {
                  setAppointmentPage(1);
                  setAppointmentDay(value);
                }}
                onPageChange={setAppointmentPage}
                onDownloadInvoice={handleDownloadInvoice}
                onCancelAppointment={handleCancelAppointment}
                cancellingAppointmentId={cancellingAppointmentId}
                onRescheduleAppointment={setAppointmentToReschedule}
              />
            ) : null}

            {activeTab === "packages" ? (
              <PackagesTab
                patientName={patientName}
                packages={packages}
                buyingPackageId={buyingPackageId}
                onOpenPackage={setSelectedPackageToBuy}
                rechargePending={rechargeMutation.isPending}
              />
            ) : null}

            {activeTab === "invoices" ? <InvoicesTab invoices={invoices} invoiceMeta={invoiceMeta} onPageChange={setInvoicePage} onDownloadInvoice={handleDownloadInvoice} /> : null}
          </div>
        </section>
      </div>
    </main>
  );
}

function SidebarTabButton({ active, icon: Icon, label, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left text-sm font-bold transition-all ${
        active
          ? "border-medics-primary/40 bg-medics-primary/12 text-medics-dark shadow-lg shadow-medics-primary/10"
          : "border-medics-light/60 bg-medics-bg/35 text-medics-dark hover:border-medics-secondary"
      }`}
    >
      <span className={`grid h-9 w-9 place-items-center rounded-xl ${active ? "bg-medics-primary text-white" : "bg-medics-primary/10 text-medics-accent"}`}>
        <Icon size={16} />
      </span>
      <span>{label}</span>
    </button>
  );
}

function BookingTab({
  walletBalance,
  doctors,
  doctorsLoading,
  doctorsMeta,
  search,
  setSearch,
  selectedSpecializations,
  specializationOpen,
  setSpecializationOpen,
  genderFilter,
  genderOpen,
  setGenderOpen,
  sessionPriceSort,
  setPage,
  clearFilters,
  toggleSpecialization,
  cycleSessionPriceSort,
  selectedDoctorId,
  selectedDoctor,
  selectedDoctorUser,
  selectedDay,
  selectedDayDate,
  selectedSlot,
  selectedDoctorAttributes,
  availableDays,
  availableDaysQuery,
  availableSlotsQuery,
  reason,
  setReason,
  setSelectedDayDate,
  setSelectedSlot,
  canBook,
  onOpenDoctor,
  onCloseDoctor,
  onBookNow,
  bookingPending,
}) {
  const showDoctorDetail = Boolean(selectedDoctor);

  return (
    <div className="p-4 sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-medics-light/40 pb-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-medics-secondary">Booking workspace</p>
          <h1 className="mt-1 text-2xl font-black text-medics-dark sm:text-3xl">Find a doctor and book a slot</h1>
          <p className="mt-1 text-sm font-medium text-medics-accent">Search doctors, narrow by filters, then open a doctor detail page to choose a day and time.</p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-2xl border border-medics-light/60 bg-medics-bg/40 px-4 py-3 text-sm font-semibold text-medics-dark">
          <Wallet size={16} className="text-medics-accent" />
          Wallet balance ${formatMoney(walletBalance)}
        </div>
      </header>

      {!showDoctorDetail ? (
        <article className="mt-5 rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">Doctor filters</p>
              <h2 className="mt-1 text-xl font-black text-medics-dark">Search and narrow the doctor list</h2>
            </div>
            <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/35 px-4 py-3 text-sm font-semibold text-medics-dark">Total: {doctorsMeta.total}</div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <div className="flex min-w-72 flex-1 items-center rounded-2xl border border-medics-light/60 bg-medics-bg/55">
              <Search size={16} className="ml-4 text-medics-secondary" />
              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search doctors by name or specialization..."
                maxLength={255}
                className="w-full bg-transparent px-3 py-3 text-sm outline-none text-medics-dark placeholder:text-medics-accent/70"
              />
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setGenderOpen(false);
                  setSpecializationOpen((current) => !current);
                }}
                className="inline-flex min-w-72 items-center justify-between gap-3 rounded-2xl border border-medics-light/60 bg-medics-bg/55 px-4 py-3 text-sm font-semibold text-medics-dark transition-all hover:border-medics-secondary/80"
              >
                <span className="truncate text-left">{selectedSpecializations.length ? `${selectedSpecializations.length} specialization${selectedSpecializations.length === 1 ? "" : "s"} selected` : "Specialization"}</span>
                <ChevronDown size={16} className={`shrink-0 transition-transform ${specializationOpen ? "rotate-180" : ""}`} />
              </button>

              {specializationOpen ? (
                <div className="absolute left-0 z-20 mt-2 w-88 rounded-3xl border border-medics-light/70 bg-medics-bg/95 p-3 shadow-2xl backdrop-blur-sm">
                  <p className="px-2 pb-2 text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">Pick specializations</p>
                  <div className="max-h-64 overflow-auto pr-1">
                    {specializationOptions.map((option) => {
                      const checked = selectedSpecializations.includes(option);

                      return (
                        <label key={option} className="flex cursor-pointer items-center justify-between rounded-2xl px-3 py-2 text-sm font-semibold text-medics-dark transition-colors hover:bg-medics-primary/8">
                          <span>{option}</span>
                          <span className={`grid h-5 w-5 place-items-center rounded-full border ${checked ? "border-medics-primary bg-medics-primary text-white" : "border-medics-light/70 bg-medics-bg/70 text-transparent"}`}>
                            <Check size={12} />
                          </span>
                          <input type="checkbox" checked={checked} onChange={() => toggleSpecialization(option)} className="sr-only" />
                        </label>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setSpecializationOpen(false);
                  setGenderOpen((current) => !current);
                }}
                className="inline-flex min-w-48 items-center justify-between gap-3 rounded-2xl border border-medics-light/60 bg-medics-bg/55 px-4 py-3 text-sm font-semibold text-medics-dark transition-all hover:border-medics-secondary/80"
              >
                <span>{genderFilter ? genderFilter[0].toUpperCase() + genderFilter.slice(1) : "Any gender"}</span>
                <ChevronDown size={16} className={`shrink-0 transition-transform ${genderOpen ? "rotate-180" : ""}`} />
              </button>

              {genderOpen ? (
                <div className="absolute left-0 z-20 mt-2 w-48 rounded-3xl border border-medics-light/70 bg-medics-bg/95 p-2 shadow-2xl backdrop-blur-sm">
                  {[
                    { value: "", label: "Any gender" },
                    { value: "male", label: "Male" },
                    { value: "female", label: "Female" },
                  ].map((option) => (
                    <button
                      key={option.label}
                      type="button"
                      onClick={() => {
                        setGenderFilter(option.value);
                        setGenderOpen(false);
                        setPage(1);
                      }}
                      className={`flex w-full items-center justify-between rounded-2xl px-3 py-2 text-left text-sm font-semibold transition-colors hover:bg-medics-primary/8 ${genderFilter === option.value ? "text-medics-primary" : "text-medics-dark"}`}
                    >
                      <span>{option.label}</span>
                      {genderFilter === option.value ? <Check size={14} /> : null}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <button
              type="button"
              onClick={cycleSessionPriceSort}
              className="inline-flex items-center gap-2 rounded-2xl border border-medics-light/60 bg-medics-bg/55 px-4 py-3 text-sm font-semibold text-medics-dark transition-all hover:border-medics-secondary/80"
            >
              <span>Session price</span>
              {sessionPriceSort === "none" ? <ArrowDownUp size={16} /> : sessionPriceSort === "desc" ? <ArrowDown size={16} /> : <ArrowUp size={16} />}
            </button>

            <button type="button" onClick={clearFilters} className="rounded-2xl border border-medics-light/60 bg-medics-bg/55 px-4 py-3 text-sm font-bold text-medics-dark transition-all hover:border-medics-secondary/80">
              Clear
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm font-semibold text-medics-accent">
            <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/35 px-4 py-3">Page {doctorsMeta.page} / {doctorsMeta.totalPages}</div>
            <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/35 px-4 py-3">Showing {doctors.length} doctor{doctors.length === 1 ? "" : "s"}</div>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={doctorsMeta.page <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className="rounded-xl border border-medics-light/60 px-4 py-2 text-sm font-semibold text-medics-dark transition-all disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={doctorsMeta.page >= doctorsMeta.totalPages}
              onClick={() => setPage((current) => current + 1)}
              className="rounded-xl border border-medics-light/60 px-4 py-2 text-sm font-semibold text-medics-dark transition-all disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>

          {doctorsLoading ? (
            <div className="mt-5 grid min-h-72 place-items-center rounded-3xl border border-dashed border-medics-light/60 bg-medics-bg/25 text-sm font-semibold text-medics-accent">
              <div className="inline-flex items-center gap-2">
                <LoaderCircle size={18} className="animate-spin" />
                Loading doctors...
              </div>
            </div>
          ) : doctors.length ? (
            <div className="mt-5 grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
              {doctors.map((doctor) => {
                const doctorUser = getUser(doctor);
                const doctorAttributes = getAttributes(doctor);
                const isSelected = String(doctor.id) === String(selectedDoctorId);
                const isOnLeave = Boolean(doctorAttributes?.on_leave);
                const imageUrl = doctorAttributes?.photo_url ?? null;

                return (
                  <div
                    key={doctor.id}
                    className={`rounded-3xl border p-4 text-left transition-all ${isSelected ? "border-medics-primary/50 bg-medics-primary/12 shadow-lg shadow-medics-primary/10" : "border-medics-light/60 bg-medics-bg/30"} ${isOnLeave ? "opacity-70 cursor-not-allowed" : "hover:-translate-y-0.5 hover:shadow-xl hover:border-medics-secondary"}`}
                    onClick={() => {
                      if (!isOnLeave) onOpenDoctor(doctor.id);
                    }}
                    role={isOnLeave ? "presentation" : "button"}
                    tabIndex={isOnLeave ? -1 : 0}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-medics-light/80 bg-medics-primary/12 flex items-center justify-center shadow-inner">
                          {imageUrl ? (
                            <img
                              src={imageUrl}
                              alt={`${doctorUser?.first_name} ${doctorUser?.last_name}`}
                              className="h-full w-full object-cover object-center"
                            />
                          ) : (
                            <UserCircle2 size={28} className="text-medics-dark/60" />
                          )}
                        </div>
                        <div>
                          <p className="text-lg font-black text-medics-dark">
                            {doctorUser?.first_name} {doctorUser?.last_name}
                          </p>
                          {/* Fixed layout section: Moved 'On leave' badge under the name block on a clean single line */}
                          {isOnLeave ? (
                            <div className="mt-0.5">
                              <span className="inline-flex whitespace-nowrap rounded-md bg-amber-500/15 px-2 py-0.5 text-xs font-bold text-amber-500">
                                On leave
                              </span>
                            </div>
                          ) : null}
                          <p className="mt-0.5 text-sm font-semibold text-medics-accent">{doctorAttributes.specialization}</p>
                        </div>
                      </div>
                      <span className="rounded-full bg-medics-secondary/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-medics-secondary">${formatMoney(doctorAttributes.session_price)}</span>
                    </div>

                    <div className="mt-4 grid gap-2 text-sm font-semibold text-medics-dark">
                      <MiniInfoCard label="Experience" value={`${doctorAttributes.years_of_experience ?? 0} years`} />
                      <MiniInfoCard label="Gender" value={doctorAttributes.gender ?? "N/A"} />
                    </div>

                    <div className="mt-4 inline-flex items-center gap-1 text-xs font-bold uppercase tracking-[0.16em] text-medics-secondary">
                      {isOnLeave ? "On leave" : "Select to book"}
                      {!isOnLeave ? <ArrowRight size={12} /> : null}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="mt-5 rounded-3xl border border-dashed border-medics-light/60 bg-medics-bg/25 px-4 py-8 text-center text-sm font-semibold text-medics-accent">No doctors found.</div>
          )}
        </article>
      ) : (
        <article className="mt-5 rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-medics-light/40 pb-4">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-medics-light/80 bg-medics-primary/12 flex items-center justify-center shadow-inner">
                {selectedDoctorAttributes?.photo_url ? (
                  <img
                    src={selectedDoctorAttributes.photo_url}
                    alt={`${selectedDoctorUser?.first_name} ${selectedDoctorUser?.last_name}`}
                    className="h-full w-full object-cover object-center"
                  />
                ) : (
                  <UserCircle2 size={32} className="text-medics-dark/60" />
                )}
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">Booking details</p>
                <h3 className="mt-1 text-2xl font-black text-medics-dark">{selectedDoctorUser?.first_name} {selectedDoctorUser?.last_name}</h3>
                <p className="mt-1 text-sm font-medium text-medics-accent">{selectedDoctorAttributes.specialization} · Session ${formatMoney(selectedDoctorAttributes.session_price)}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-medics-light/60 bg-medics-bg/35 px-3 py-1 text-xs font-bold text-medics-accent">
                <Stethoscope size={14} />
                Selected doctor
              </div>

              <button
                type="button"
                onClick={onCloseDoctor}
                className="inline-flex items-center gap-2 rounded-2xl border border-medics-light/60 bg-medics-bg/40 px-3 py-2 text-sm font-bold text-medics-dark transition-all hover:border-medics-secondary"
              >
                <ArrowRight size={16} className="rotate-180" />
                Back to doctors
              </button>
            </div>
          </div>

          <div className="mt-4 rounded-3xl border border-medics-light/60 bg-medics-bg/35 p-4">
            <p className="text-sm font-bold text-medics-dark">Doctor overview</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <MiniInfoCard label="Experience" value={`${selectedDoctorAttributes.years_of_experience ?? 0} years`} />
              <MiniInfoCard label="Gender" value={selectedDoctorAttributes.gender ?? "N/A"} />
              <MiniInfoCard label="Status" value={selectedDoctorAttributes.status ?? selectedDoctorUser?.user_status ?? "N/A"} />
              <MiniInfoCard label="Wallet" value={`$${formatMoney(walletBalance)}`} />
            </div>
          </div>

          {selectedDoctorAttributes?.on_leave ? (
            <div className="mt-4 rounded-2xl border border-yellow-200 bg-yellow-50 p-4 text-sm font-semibold text-yellow-800">
              This doctor is currently on leave and cannot accept new bookings. Please select another doctor or try again later.
            </div>
          ) : null}

          <div className="mt-5 grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
            <div>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">Working days</p>
                  <h4 className="mt-1 text-xl font-black text-medics-dark">Choose a day</h4>
                </div>
                <div className="inline-flex items-center gap-2 rounded-full border border-medics-light/60 bg-medics-bg/35 px-3 py-1 text-xs font-bold text-medics-accent">
                  <CalendarDays size={14} />
                  {availableDays.length || 0} days
                </div>
              </div>

              {availableDaysQuery.isLoading ? (
                <div className="mt-3 rounded-3xl border border-dashed border-medics-light/60 bg-medics-bg/25 px-4 py-6 text-sm font-semibold text-medics-accent">Loading working days...</div>
              ) : availableDays.length ? (
                <div className="mt-3 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
                  {availableDays.map((day) => {
                    const dayDate = day.full_date ?? day.date;
                    const isSelected = selectedDayDate === dayDate;

                    return (
                      <button
                        key={dayDate}
                        type="button"
                        onClick={() => setSelectedDayDate(dayDate)}
                        disabled={Boolean(selectedDoctorAttributes?.on_leave)}
                        className={`rounded-2xl border p-3 text-left transition-all ${isSelected ? "border-medics-primary/50 bg-medics-primary/12 shadow-lg shadow-medics-primary/10" : "border-medics-light/60 bg-medics-bg/30 hover:border-medics-secondary"} ${selectedDoctorAttributes?.on_leave ? "cursor-not-allowed opacity-60" : ""}`}
                      >
                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">{day.day_name}</p>
                        <p className="mt-1 text-2xl font-black text-medics-dark">{day.day_number}</p>
                        <p className="text-xs font-semibold text-medics-accent">{day.month_name}</p>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-3 rounded-3xl border border-dashed border-medics-light/60 bg-medics-bg/25 px-4 py-6 text-sm font-semibold text-medics-accent">No working days available for this doctor.</div>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">Available time slots</p>
                  <h4 className="mt-1 text-xl font-black text-medics-dark">Select a slot</h4>
                </div>
                <div className="inline-flex items-center gap-2 rounded-full border border-medics-light/60 bg-medics-bg/35 px-3 py-1 text-xs font-bold text-medics-accent">
                  <Clock3 size={14} />
                  Session ${formatMoney(selectedDoctorAttributes.session_price)}
                </div>
              </div>

              <div className="mt-4 rounded-3xl border border-medics-light/60 bg-medics-bg/35 p-4">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">Selected day</p>
                <h4 className="mt-1 text-lg font-black text-medics-dark">{selectedDay?.day_name} {selectedDay?.day_number} {selectedDay?.month_name}</h4>
              </div>

              {selectedDayDate ? (
                availableSlotsQuery.isLoading ? (
                  <div className="mt-3 rounded-3xl border border-dashed border-medics-light/60 bg-medics-bg/25 px-4 py-6 text-sm font-semibold text-medics-accent">Loading time slots...</div>
                ) : getVisibleSlots(selectedDayDate, availableSlotsQuery.data).length ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {getVisibleSlots(selectedDayDate, availableSlotsQuery.data).map((slot) => {
                      const slotValue = typeof slot === "string" ? slot : slot.time ?? slot.start_time ?? slot.value ?? slot.label;
                      const isSelected = selectedSlot === slot || selectedSlot === slotValue;

                      return (
                        <button
                          key={slotValue}
                          type="button"
                          onClick={() => setSelectedSlot(slotValue)}
                          disabled={Boolean(selectedDoctorAttributes?.on_leave)}
                          className={`rounded-full border px-4 py-2 text-sm font-bold transition-all ${isSelected ? "border-medics-primary/50 bg-medics-primary/12 text-medics-dark" : "border-medics-light/60 bg-medics-bg/30 text-medics-dark hover:border-medics-secondary"} ${selectedDoctorAttributes?.on_leave ? "cursor-not-allowed opacity-60" : ""}`}
                        >
                          {slotValue}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="mt-3 rounded-3xl border border-dashed border-medics-light/60 bg-medics-bg/25 px-4 py-6 text-sm font-semibold text-medics-accent">No slots available on the selected day.</div>
                )
              ) : (
                <div className="mt-3 rounded-3xl border border-dashed border-medics-light/60 bg-medics-bg/25 px-4 py-6 text-sm font-semibold text-medics-accent">Pick a working day to load slots.</div>
              )}

              <label className="mt-4 block space-y-1.5">
                <span className="ml-1 text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">Reason</span>
                <textarea
                  rows="4"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  className="input"
                  placeholder="Tell the doctor why you are booking this visit"
                />
              </label>

              <div className="mt-4 rounded-3xl border border-medics-light/60 bg-medics-bg/30 p-4 text-sm font-semibold text-medics-accent">
                {canBook ? <span>You have enough balance to book this appointment.</span> : <span>You need more balance before booking this appointment. Use the buy package tab to recharge first.</span>}
              </div>

              <button
                type="button"
                onClick={onBookNow}
                disabled={!selectedDayDate || !selectedSlot || !canBook || bookingPending || Boolean(selectedDoctorAttributes?.on_leave)}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-medics-primary to-medics-secondary px-4 py-4 text-sm font-extrabold text-white shadow-lg shadow-medics-primary/20 transition-all disabled:cursor-not-allowed disabled:opacity-70"
              >
                {bookingPending ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" /> : <ArrowRight size={18} />}
                Book now
              </button>
            </div>
          </div>
        </article>
      )}
    </div>
  );
}

function PackagePurchaseConfirmModal({ isOpen, selectedPackage, patientName, onClose, onConfirm }) {
  const [isConfirming, setIsConfirming] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen) {
      setIsConfirming(false);
      setError("");
    }
  }, [isOpen, selectedPackage]);

  if (!isOpen || !selectedPackage) {
    return null;
  }

  const packageAttributes = selectedPackage.attributes ?? selectedPackage ?? {};

  const handleConfirm = async () => {
    setIsConfirming(true);
    setError("");

    try {
      await onConfirm(selectedPackage);
      onClose();
    } catch (confirmError) {
      setError(confirmError?.response?.data?.message || confirmError?.message || "Could not complete this action.");
    } finally {
      setIsConfirming(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-4xl border border-medics-light/70 bg-medics-bg shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-medics-light/50 px-5 py-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-medics-secondary">Buy package</p>
            <h2 className="mt-1 text-2xl font-black text-medics-dark">Confirm package purchase</h2>
            <p className="mt-1 text-sm font-medium text-medics-accent">Review this package before it is charged to {patientName}.</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 rounded-2xl border border-medics-light/60 bg-medics-bg/40 px-3 py-2 text-sm font-bold text-medics-dark transition-all hover:border-medics-secondary"
          >
            <X size={16} />
            Close
          </button>
        </div>

        <div className="p-5">
          <div className="rounded-[1.75rem] border border-medics-light/60 bg-linear-to-br from-medics-bg/45 to-medics-bg/20 p-5 shadow-lg">
            <div className="inline-flex items-center gap-2 rounded-full bg-medics-secondary/12 px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-medics-secondary">
              <Package size={12} />
              Package summary
            </div>

            <h3 className="mt-4 text-2xl font-black text-medics-dark">{packageAttributes.name}</h3>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <InfoTile label="Credits added" value={formatMoney(packageAttributes.balance_amount)} />
              <InfoTile label="Patient" value={patientName} />
              <InfoTile label="Created" value={packageAttributes.created_at ? new Date(packageAttributes.created_at).toLocaleDateString() : "N/A"} />
            </div>

            {error ? <div className="mt-4 rounded-2xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-200">{error}</div> : null}

            <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-2xl border border-medics-light/60 px-4 py-3 text-sm font-bold text-medics-dark transition-all hover:border-medics-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={isConfirming}
                className="inline-flex items-center gap-2 rounded-2xl bg-linear-to-r from-medics-primary to-medics-secondary px-4 py-3 text-sm font-bold text-white shadow-lg shadow-medics-primary/20 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isConfirming ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" /> : <ArrowRight size={16} />}
                Yes, buy package
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function RescheduleAppointmentModal({ appointment, onClose, onConfirm, isPending }) {
  const [selectedDate, setSelectedDate] = useState(appointment?.attributes?.appointment_date ?? null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [error, setError] = useState("");
  const appointmentAttributes = getAttributes(appointment);
  const doctor = appointment?.relationships?.doctor;
  const doctorAttributes = getAttributes(doctor);
  const doctorUser = getUser(doctor);
  const doctorId = doctor?.id ?? appointmentAttributes.doctor_id;
  const currentDate = appointmentAttributes.appointment_date;
  const currentTime = normalizeTime(appointmentAttributes.start_time);

  const availableDaysQuery = useQuery({
    queryKey: ["patient-desk", "reschedule-days", doctorId],
    queryFn: () => fetchAvailableDays(doctorId),
    enabled: Boolean(appointment),
  });
  const availableSlotsQuery = useQuery({
    queryKey: ["patient-desk", "reschedule-slots", doctorId, selectedDate],
    queryFn: () => fetchAvailableSlots({ doctorId, date: selectedDate }),
    enabled: Boolean(appointment && doctorId && selectedDate),
  });
  const availableDays = (availableDaysQuery.data ?? []).slice(0, 7);
  const isCurrentSlot = (date, time) => date === currentDate && normalizeTime(time) === currentTime;

  if (!appointment) {
    return null;
  }

  const handleConfirm = async () => {
    if (!selectedDate || !selectedSlot || isCurrentSlot(selectedDate, selectedSlot)) {
      return;
    }

    setError("");

    try {
      await onConfirm({ appointmentId: appointment.id, date: selectedDate, time: normalizeTime(selectedSlot) });
    } catch (confirmError) {
      setError(confirmError?.response?.data?.message || confirmError?.message || "Could not reschedule this appointment.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-4xl border border-medics-light/70 bg-medics-bg shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-medics-light/50 px-5 py-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-medics-secondary">Reschedule appointment</p>
            <h2 className="mt-1 text-2xl font-black text-medics-dark">Choose a new day and time</h2>
            <p className="mt-1 text-sm font-medium text-medics-accent">{doctorUser?.first_name} {doctorUser?.last_name} · {doctorAttributes.specialization}</p>
          </div>
          <button type="button" onClick={onClose} className="inline-flex items-center gap-2 rounded-2xl border border-medics-light/60 bg-medics-bg/40 px-3 py-2 text-sm font-bold text-medics-dark transition-all hover:border-medics-secondary">
            <X size={16} />
            Close
          </button>
        </div>

        <div className="grid gap-5 p-5 md:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">Working days</p>
            <p className="mt-1 text-sm font-semibold text-medics-accent">Current appointment: {formatDateOnly(currentDate)} at {currentTime}</p>
            {availableDaysQuery.isLoading ? (
              <div className="mt-3 rounded-3xl border border-dashed border-medics-light/60 px-4 py-6 text-sm font-semibold text-medics-accent">Loading working days...</div>
            ) : availableDays.length ? (
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {availableDays.map((day) => {
                  const dayDate = day.full_date ?? day.date;
                  const isSelected = selectedDate === dayDate;

                  return (
                    <button key={dayDate} type="button" onClick={() => { setSelectedDate(dayDate); setSelectedSlot(null); }} className={`rounded-2xl border p-3 text-left transition-all ${isSelected ? "border-medics-primary/50 bg-medics-primary/12" : "border-medics-light/60 bg-medics-bg/30 hover:border-medics-secondary"}`}>
                      <p className="text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">{day.day_name}</p>
                      <p className="mt-1 text-2xl font-black text-medics-dark">{day.day_number}</p>
                      <p className="text-xs font-semibold text-medics-accent">{day.month_name}</p>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="mt-3 rounded-3xl border border-dashed border-medics-light/60 px-4 py-6 text-sm font-semibold text-medics-accent">No working days available.</div>
            )}
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">Available time slots</p>
            <p className="mt-1 text-sm font-semibold text-medics-accent">Select an available time for the selected day.</p>
            {availableSlotsQuery.isLoading ? (
              <div className="mt-3 rounded-3xl border border-dashed border-medics-light/60 px-4 py-6 text-sm font-semibold text-medics-accent">Loading time slots...</div>
            ) : getVisibleSlots(selectedDate, availableSlotsQuery.data).length ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {getVisibleSlots(selectedDate, availableSlotsQuery.data).map((slot) => {
                  const slotValue = typeof slot === "string" ? slot : slot.time ?? slot.start_time ?? slot.value ?? slot.label;
                  const disabled = isCurrentSlot(selectedDate, slotValue);
                  const isSelected = selectedSlot === slotValue;

                  return (
                    <button key={slotValue} type="button" onClick={() => setSelectedSlot(slotValue)} disabled={disabled} className={`rounded-full border px-4 py-2 text-sm font-bold transition-all ${disabled ? "cursor-not-allowed border-medics-light/40 bg-medics-bg/20 text-medics-accent/45 line-through" : isSelected ? "border-medics-primary/50 bg-medics-primary/12 text-medics-dark" : "border-medics-light/60 bg-medics-bg/30 text-medics-dark hover:border-medics-secondary"}`}>
                      {slotValue}{disabled ? " (current)" : ""}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="mt-3 rounded-3xl border border-dashed border-medics-light/60 px-4 py-6 text-sm font-semibold text-medics-accent">No slots available on this day.</div>
            )}
          </div>
        </div>

        {error ? <div className="mx-5 mb-4 rounded-2xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-200">{error}</div> : null}
        <div className="flex justify-end gap-3 border-t border-medics-light/50 px-5 py-4">
          <button type="button" onClick={onClose} className="rounded-2xl border border-medics-light/60 px-4 py-3 text-sm font-bold text-medics-dark transition-all hover:border-medics-secondary">Cancel</button>
          <button type="button" onClick={handleConfirm} disabled={!selectedDate || !selectedSlot || isCurrentSlot(selectedDate, selectedSlot) || isPending} className="inline-flex items-center gap-2 rounded-2xl bg-linear-to-r from-medics-primary to-medics-secondary px-4 py-3 text-sm font-bold text-white shadow-lg shadow-medics-primary/20 disabled:cursor-not-allowed disabled:opacity-70">
            {isPending ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" /> : <CalendarDays size={16} />}
            Confirm reschedule
          </button>
        </div>
      </div>
    </div>
  );
}

export function ProfileTab({ patientName, patientProfile, patientProfileAttributes, accountAttributes, walletBalance }) {
  // Extract data structures to match the updated nested API payload blocks
  const personal = patientProfileAttributes?.personal_data || {};
  const emergency = patientProfileAttributes?.emergency_contact || {};
  const health = patientProfileAttributes?.health_assessment || {};
  const lifestyle = patientProfileAttributes?.life_style || {};

  return (
    <div className="p-4 sm:p-6">
      <header className="border-b border-medics-light/40 pb-4">
        <p className="text-xs font-bold uppercase tracking-[0.24em] text-medics-secondary">Profile workspace</p>
        <h1 className="mt-1 text-2xl font-black text-medics-dark sm:text-3xl">Patient information</h1>
        <p className="mt-1 text-sm font-medium text-medics-accent">Review the authenticated patient details that were loaded into the desk session.</p>
      </header>

      <div className="mt-5">
        <PatientProfileCard
          badge="Patient profile"
          name={patientName}
          patientId={patientProfile?.id ?? "Not specified"}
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
                  { label: "Email", value: accountAttributes.email },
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
          notesTitle="Desk Notes"
          notes={[
            "This tab uses the authenticated patient payload from the backend.",
            "Wallet balance comes from the user payload so it stays in sync after top-ups.",
          ]}
        />
      </div>
    </div>
  );
}

function AppointmentsTab({
  appointments,
  appointmentMeta,
  isLoading,
  onOpenAppointment,
  search,
  setSearch,
  specialization,
  setSpecialization,
  status,
  setStatus,
  day,
  setDay,
  onPageChange,
  onDownloadInvoice,
  onCancelAppointment,
  cancellingAppointmentId,
  onRescheduleAppointment,
}) {
  const appointmentStatusOptions = ["", "pending", "completed", "cancelled", "no_show"];

  return (
    <div className="p-4 sm:p-6">
      <header className="border-b border-medics-light/40 pb-4">
        <p className="text-xs font-bold uppercase tracking-[0.24em] text-medics-secondary">Appointments workspace</p>
        <h1 className="mt-1 text-2xl font-black text-medics-dark sm:text-3xl">Patient appointments</h1>
        <p className="mt-1 text-sm font-medium text-medics-accent">All booked appointments for the current patient appear here.</p>
      </header>

      <div className="mt-4 rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-4">
        <div className="flex flex-wrap items-end gap-3">
          <AppointmentFilterField label="Search doctor">
            <div className="flex items-center rounded-2xl border border-medics-light/60 bg-medics-bg/35">
              <Search size={16} className="ml-4 text-medics-accent" />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by doctor name" className="w-full bg-transparent px-3 py-3 text-sm outline-none text-medics-dark" />
            </div>
          </AppointmentFilterField>

          <AppointmentFilterField label="Specialization">
            <select value={specialization} onChange={(event) => setSpecialization(event.target.value)} className="input">
              <option value="">All specializations</option>
              {specializationOptions.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </AppointmentFilterField>

          <AppointmentFilterField label="Status">
            <select value={status} onChange={(event) => setStatus(event.target.value)} className="input">
              <option value="">All statuses</option>
              {appointmentStatusOptions.filter(Boolean).map((option) => <option key={option} value={option}>{option.replaceAll("_", " ")}</option>)}
            </select>
          </AppointmentFilterField>

          <AppointmentFilterField label="Day">
            <div className="flex items-center rounded-2xl border border-medics-light/60 bg-medics-bg/35">
              <CalendarDays size={16} className="ml-4 text-medics-accent" />
              <input type="date" value={day} onChange={(event) => setDay(event.target.value)} className="w-full bg-transparent px-3 py-3 text-sm outline-none text-medics-dark" />
            </div>
          </AppointmentFilterField>

          <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/35 px-4 py-3 text-sm font-semibold text-medics-dark">Total: {appointmentMeta.total}</div>
        </div>
      </div>

      {isLoading ? (
        <div className="mt-5 grid min-h-72 place-items-center rounded-3xl border border-dashed border-medics-light/60 bg-medics-bg/25 text-sm font-semibold text-medics-accent">
          <div className="inline-flex items-center gap-2">
            <LoaderCircle size={18} className="animate-spin" />
            Loading appointments...
          </div>
        </div>
      ) : appointments.length ? (
        <div className="mt-5 grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {appointments.map((appointment) => {
            const appointmentAttributes = getAttributes(appointment);
            const doctorUser = getUser(appointment?.relationships?.doctor);
            const doctorAttributes = getAttributes(appointment?.relationships?.doctor);
            const appointmentInvoices = appointment?.financial?.invoices ?? [];
            const refundInvoice = appointmentInvoices.find((invoice) => invoice.entry_type === "cancellation_refund") ?? null;
            const paymentInvoice = appointmentInvoices.find((invoice) => invoice.entry_type === "appointment_payment") ?? null;
            const canCancelAppointment =
              String(appointmentAttributes.status ?? "").toLowerCase() === "pending" &&
              isAtLeastHoursFromNowInDamascus(appointmentAttributes.appointment_date, appointmentAttributes.start_time, 2);
            const isRescheduled = [true, 1, "1", "true"].includes(appointmentAttributes.rescheduled);

            return (
              <article
                key={appointment.id}
                onClick={() => onOpenAppointment(appointment.id)}
                className="cursor-pointer rounded-3xl border border-medics-light/60 bg-medics-bg/30 p-5 shadow-lg transition-all hover:-translate-y-0.5 hover:border-medics-secondary hover:shadow-xl"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">Appointment</p>
                    <h3 className="mt-1 text-lg font-black text-medics-dark">{doctorUser?.first_name} {doctorUser?.last_name}</h3>
                    <p className="mt-1 text-sm font-semibold text-medics-accent">{doctorAttributes.specialization}</p>
                  </div>
                  <StatusBadge status={appointmentAttributes.status} />
                </div>

                <div className="mt-4 grid gap-2">
                  <MiniInfoCard label="Date" value={formatDateOnly(appointmentAttributes.appointment_date)} />
                  <MiniInfoCard label="Time" value={`${appointmentAttributes.start_time ?? "-"}${appointmentAttributes.end_time ? ` - ${appointmentAttributes.end_time}` : ""}`} />
                  <MiniInfoCard label="Reason" value={appointmentAttributes.reason ?? "N/A"} />
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {paymentInvoice ? (
                    <button
                      type="button"
                      onClick={(event) => { event.stopPropagation(); onDownloadInvoice(paymentInvoice.id, paymentInvoice.invoice_number); }}
                      className="inline-flex items-center gap-2 rounded-full border border-medics-light/60 bg-medics-bg/35 px-3 py-2 text-xs font-bold text-medics-dark transition-all hover:border-medics-secondary"
                    >
                      <Download size={12} />
                      Download invoice
                    </button>
                  ) : null}

                  {appointmentAttributes.status === "cancelled" && refundInvoice ? (
                    <button
                      type="button"
                      onClick={(event) => { event.stopPropagation(); onDownloadInvoice(refundInvoice.id, refundInvoice.invoice_number); }}
                      className="inline-flex items-center gap-2 rounded-full border border-medics-secondary/40 bg-medics-secondary/10 px-3 py-2 text-xs font-bold text-medics-dark transition-all hover:border-medics-secondary"
                    >
                      <Download size={12} />
                      Download refund invoice
                    </button>
                  ) : null}

                  {canCancelAppointment ? (
                    <button
                      type="button"
                      onClick={(event) => { event.stopPropagation(); onCancelAppointment(appointment.id); }}
                      disabled={cancellingAppointmentId === appointment.id}
                      className="inline-flex items-center gap-2 rounded-full border border-red-400/40 bg-red-500/10 px-3 py-2 text-xs font-bold text-red-700 transition-all hover:border-red-500 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {cancellingAppointmentId === appointment.id ? <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-red-400/30 border-t-red-700" /> : null}
                      Cancel appointment
                    </button>
                  ) : null}

                  {String(appointmentAttributes.status ?? "").toLowerCase() === "pending" ? (
                    <button
                      type="button"
                      onClick={(event) => { event.stopPropagation(); onRescheduleAppointment(appointment); }}
                      disabled={isRescheduled}
                      className="medics-action-reschedule inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-bold transition-all hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <CalendarDays size={12} />
                      {isRescheduled ? "Rescheduled" : "Reschedule"}
                    </button>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="mt-5 rounded-3xl border border-dashed border-medics-light/60 bg-medics-bg/25 px-4 py-8 text-center text-sm font-semibold text-medics-accent">
          No appointments found for this patient.
        </div>
      )}

      <div className="mt-5 flex items-center justify-between gap-3">
        <button
          type="button"
          disabled={appointmentMeta.page <= 1}
          onClick={() => onPageChange((current) => Math.max(1, current - 1))}
          className="rounded-xl border border-medics-light/60 px-4 py-2 text-sm font-semibold text-medics-dark transition-all disabled:cursor-not-allowed disabled:opacity-40"
        >
          Previous
        </button>
        <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/35 px-4 py-2 text-sm font-semibold text-medics-accent">
          Page {appointmentMeta.page} / {appointmentMeta.totalPages}
        </div>
        <button
          type="button"
          disabled={appointmentMeta.page >= appointmentMeta.totalPages}
          onClick={() => onPageChange((current) => current + 1)}
          className="rounded-xl border border-medics-light/60 px-4 py-2 text-sm font-semibold text-medics-dark transition-all disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}

function AppointmentFilterField({ label, children }) {
  return (
    <label className="flex min-w-56 flex-1 flex-col gap-1.5">
      <span className="ml-1 text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">{label}</span>
      {children}
    </label>
  );
}

function InvoicesTab({ invoices, invoiceMeta, onPageChange, onDownloadInvoice }) {
  return (
    <div className="p-4 sm:p-6">
      <header className="border-b border-medics-light/40 pb-4">
        <p className="text-xs font-bold uppercase tracking-[0.24em] text-medics-secondary">Invoices workspace</p>
        <h1 className="mt-1 text-2xl font-black text-medics-dark sm:text-3xl">Recent invoices</h1>
        <p className="mt-1 text-sm font-medium text-medics-accent">Download the latest booking, recharge, refund, and payout records.</p>
      </header>

      {invoices.length ? (
        <div className="mt-5 grid gap-3">
          {invoices.map((invoice) => (
            <article key={invoice.id} className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-medics-light/60 bg-medics-bg/30 p-4 shadow-lg transition-all hover:-translate-y-0.5 hover:shadow-xl">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-medics-secondary">{invoice.entry_type?.replaceAll("_", " ") ?? "invoice"}</p>
                <h3 className="mt-1 text-lg font-black text-medics-dark">Invoice #{invoice.invoice_number}</h3>
                <p className="mt-1 text-sm font-semibold text-medics-accent">
                  Amount ${formatMoney(invoice.amount)} · {invoice.status ?? "paid"}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onDownloadInvoice(invoice.id, invoice.invoice_number)}
                className="inline-flex items-center gap-2 rounded-2xl bg-linear-to-r from-medics-primary to-medics-secondary px-4 py-2 text-sm font-bold text-white shadow-lg shadow-medics-primary/20"
              >
                <Download size={16} />
                Download
              </button>
            </article>
          ))}

          <div className="mt-2 flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={invoiceMeta.page <= 1}
              onClick={() => onPageChange((current) => Math.max(1, current - 1))}
              className="rounded-xl border border-medics-light/60 px-4 py-2 text-sm font-semibold text-medics-dark transition-all disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>
            <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/35 px-4 py-2 text-sm font-semibold text-medics-accent">
              Page {invoiceMeta.page} / {invoiceMeta.totalPages}
            </div>
            <button
              type="button"
              disabled={invoiceMeta.page >= invoiceMeta.totalPages}
              onClick={() => onPageChange((current) => current + 1)}
              className="rounded-xl border border-medics-light/60 px-4 py-2 text-sm font-semibold text-medics-dark transition-all disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-5 rounded-3xl border border-dashed border-medics-light/60 bg-medics-bg/25 px-4 py-8 text-center text-sm font-semibold text-medics-accent">
          No invoices found yet.
        </div>
      )}
    </div>
  );
}

function PackagesTab({ patientName, packages, buyingPackageId, onOpenPackage, rechargePending }) {
  return (
    <div className="p-4 sm:p-6">
      <header className="border-b border-medics-light/40 pb-4">
        <p className="text-xs font-bold uppercase tracking-[0.24em] text-medics-secondary">Packages workspace</p>
        <h1 className="mt-1 text-2xl font-black text-medics-dark sm:text-3xl">Buy a package</h1>
        <p className="mt-1 text-sm font-medium text-medics-accent">Choose any package to add wallet credits for {patientName}.</p>
      </header>

      <div className="mt-5 rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">Available packages</p>
            <h2 className="mt-1 text-xl font-black text-medics-dark">Select a package card</h2>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-medics-light/60 bg-medics-bg/35 px-3 py-1 text-xs font-bold text-medics-accent">
            <Package size={14} />
            {packages.length} packages
          </div>
        </div>

        {packages.length ? (
          <div className="mt-5 grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {packages.map((pkg) => {
              const packageAttributes = getAttributes(pkg);
              const hasPaidPrice = Number(packageAttributes.price ?? 0) > 0;
              const isBuying = rechargePending && buyingPackageId === pkg.id;

              return (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => onOpenPackage(pkg)}
                  disabled={rechargePending}
                  className="group rounded-3xl border border-medics-light/60 bg-medics-bg/30 p-4 text-left transition-all hover:-translate-y-0.5 hover:border-medics-secondary hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-70"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="inline-flex rounded-2xl bg-medics-primary/12 p-3 text-medics-accent">
                      <Package size={18} />
                    </div>
                    <span className="rounded-full border border-medics-light/60 bg-medics-bg/40 px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-medics-secondary">
                      Credits
                    </span>
                  </div>

                  <h3 className="mt-4 text-lg font-black text-medics-dark">{packageAttributes.name}</h3>
                  <div className="mt-3 space-y-2 text-sm font-semibold text-medics-accent">
                    <Line label="Balance" value={formatMoney(packageAttributes.balance_amount)} icon={<Wallet size={12} />} />
                    {hasPaidPrice ? <Line label="Price" value={`$${formatMoney(packageAttributes.price)}`} /> : null}
                    <Line label="Created" value={packageAttributes.created_at ? new Date(packageAttributes.created_at).toLocaleDateString() : "N/A"} />
                  </div>

                  <div className="mt-4 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-medics-secondary transition-colors group-hover:text-medics-dark">
                    {isBuying ? (
                      <span className="inline-flex items-center gap-2">
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-medics-secondary/30 border-t-medics-secondary" />
                        Buying...
                      </span>
                    ) : (
                      <>
                        Confirm buy
                        <ArrowRight size={12} />
                      </>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="mt-5 rounded-3xl border border-dashed border-medics-light/60 bg-medics-bg/25 px-4 py-8 text-center text-sm font-semibold text-medics-accent">No packages found.</div>
        )}
      </div>
    </div>
  );
}

function MiniInfoCard({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-medics-light/50 bg-medics-bg/40 px-3 py-2">
      <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-medics-secondary">{label}</span>
      <span className="text-right text-sm font-bold text-medics-dark">{value}</span>
    </div>
  );
}

function Line({ label, value, icon }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-medics-light/50 bg-medics-bg/40 px-3 py-2">
      <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.16em] text-medics-secondary">
        {icon}
        {label}
      </span>
      <span className="text-right text-sm font-bold text-medics-dark">{value}</span>
    </div>
  );
}

function StatusBadge({ status }) {
  const normalizedStatus = String(status ?? "unknown").toLowerCase();

  const statusMap = {
    pending: "medics-status-pending",
    completed: "medics-status-completed",
    cancelled: "medics-status-canceled",
    no_show: "medics-status-noshow",
  };

  const statusClass =
    statusMap[normalizedStatus] ||
    "border-medics-light/60 bg-medics-bg/35 text-medics-accent";

  return (
    <span
      className={`rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] ${statusClass}`}
    >
      {normalizedStatus.replaceAll("_", " ")}
    </span>
  );
}

function InfoTile({ label, value }) {
  return (
    <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/30 px-4 py-3">
      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-medics-secondary">{label}</p>
      <p className="mt-1 text-sm font-semibold text-medics-dark">{value}</p>
    </div>
  );
}

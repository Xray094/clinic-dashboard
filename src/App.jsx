import { Navigate, Route, Routes } from "react-router-dom";
import "./App.css";
import LoginPage from "./pages/loginPage";
import ProtectedRoute from "./components/ProtectedRoute";
import HomePage from "./pages/homePage";
import ProfilePage from "./pages/profilePage";
import DoctorPatientProfilePage from "./pages/DoctorPatientProfilePage";
import DoctorAppointmentPage from "./pages/DoctorAppointmentPage";
import DoctorPatientAppointmentsPage from "./pages/DoctorPatientAppointmentsPage";
import { useAuthStore } from "./store/useAuthStore";
import AdminLayout from "./pages/admin pages/AdminLayout";
import AdminLoginPage from "./pages/admin pages/AdminLoginPage";
import AdminDashboardPage from "./pages/admin pages/AdminDashboardPage";
import AdminDoctorsPage from "./pages/admin pages/AdminDoctorsPage";
import AdminPatientsPage from "./pages/admin pages/AdminPatientsPage";
import AdminPatientProfilePage from "./pages/admin pages/AdminPatientProfilePage";
import AdminSecretariesPage from "./pages/admin pages/AdminSecretariesPage";
import AdminSecretaryProfilePage from "./pages/admin pages/AdminSecretaryProfilePage";
import AdminAppointmentsPage from "./pages/admin pages/AdminAppointmentsPage";
import AdminAppointmentDetailsPage from "./pages/admin pages/AdminAppointmentDetailsPage";
import AdminSchedulesPage from "./pages/admin pages/AdminSchedulesPage";
import AdminVacationsPage from "./pages/admin pages/AdminVacationsPage";
import AdminPackagesPage from "./pages/admin pages/AdminPackagesPage";
import AdminInvoicesPage from "./pages/admin pages/AdminInvoicesPage";
import AdminDoctorDashboardPage from "./pages/admin pages/AdminDoctorDashboardPage";
import AdminDoctorReviewsPage from "./pages/admin pages/AdminDoctorReviewsPage";
import AdminDoctorSchedulePage from "./pages/admin pages/AdminDoctorSchedulePage";
import AdminDoctorScheduleEditorPage from "./pages/admin pages/AdminDoctorScheduleEditorPage";
import DoctorConsultationPage from "./pages/DoctorConsultationPage";
import SecretaryLayout from "./pages/secretary pages/SecretaryLayout";
import SecretaryLoginPage from "./pages/secretary pages/SecretaryLoginPage";
import SecretaryDashboardPage from "./pages/secretary pages/SecretaryDashboardPage";
import SecretaryPatientsPage from "./pages/secretary pages/SecretaryPatientsPage";
import SecretaryPatientProfilePage from "./pages/secretary pages/SecretaryPatientProfilePage";
import SecretaryPatientAppointmentsPage from "./pages/secretary pages/SecretaryPatientAppointmentsPage";
import SecretaryPatientInvoicesPage from "./pages/secretary pages/SecretaryPatientInvoicesPage";
import SecretaryPatientLoginPage from "./pages/secretary pages/SecretaryPatientLoginPage";
import PatientDeskPage from "./pages/secretary pages/PatientDeskPage";

function App() {
  const { isAuthenticated } = useAuthStore();
  const user = useAuthStore((state) => state.user);
  const currentRole =
    user?.role ??
    user?.attributes?.role ??
    user?.roles?.[0] ??
    user?.attributes?.roles?.[0] ??
    user?.attributes?.type;

  return (
    <Routes>
      <Route
        path="/"
        element={
          isAuthenticated ? (
            <Navigate to={currentRole === "admin" ? "/admin/dashboard" : currentRole === "secretary" ? "/secretary/dashboard" : currentRole === "patient" ? "/patient-desk" : "/doctors/dashboard"} replace />
          ) : (
            <LoginPage />
          )
        }
      />
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route path="/secretary/login" element={<SecretaryLoginPage />} />
      <Route
        path="/secretary/patient-login"
        element={
          <ProtectedRoute allowedRoles={["secretary"]}>
            <SecretaryPatientLoginPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboardPage />} />
        <Route path="doctors" element={<AdminDoctorsPage />} />
        <Route path="doctors/:doctorId/profile" element={<ProfilePage />} />
        <Route path="doctors/:doctorId/dashboard" element={<AdminDoctorDashboardPage />} />
        <Route path="doctors/:doctorId/reviews" element={<AdminDoctorReviewsPage />} />
        <Route path="doctors/:doctorId/schedule" element={<AdminDoctorScheduleEditorPage />} />
        <Route path="patients" element={<AdminPatientsPage />} />
        <Route path="patients/:patientId" element={<AdminPatientProfilePage />} />
        <Route path="invoices" element={<AdminInvoicesPage />} />
        <Route path="secretaries" element={<AdminSecretariesPage />} />
        <Route path="secretaries/:secretaryId" element={<AdminSecretaryProfilePage />} />
        <Route path="appointments" element={<AdminAppointmentsPage />} />
        <Route path="appointments/:appointmentId" element={<AdminAppointmentDetailsPage />} />
        <Route path="schedules" element={<AdminSchedulesPage />} />
        <Route path="schedules/:doctorId" element={<AdminDoctorSchedulePage />} />
        <Route path="vacations" element={<AdminVacationsPage />} />
        <Route path="packages" element={<AdminPackagesPage />} />
      </Route>
      <Route
        path="/secretary"
        element={
          <ProtectedRoute allowedRoles={["secretary"]}>
            <SecretaryLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<SecretaryDashboardPage />} />
        <Route path="patients" element={<SecretaryPatientsPage />} />
        <Route path="patients/:patientId" element={<SecretaryPatientProfilePage />} />
        <Route path="patients/:patientId/appointments" element={<SecretaryPatientAppointmentsPage />} />
        <Route path="patients/:patientId/invoices" element={<SecretaryPatientInvoicesPage />} />
      </Route>
      <Route
        path="/patient-desk"
        element={
          <ProtectedRoute allowedRoles={["patient"]}>
            <PatientDeskPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/doctors/dashboard"
        element={
          <ProtectedRoute>
            <HomePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/doctors/profile"
        element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/patients/:patientId"
        element={
          <ProtectedRoute>
            <DoctorPatientProfilePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/doctors/appointments/:appointmentId"
        element={
          <ProtectedRoute>
            <DoctorAppointmentPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/doctors/appointments/:appointmentId/consultation"
        element={
          <ProtectedRoute>
            <DoctorConsultationPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/doctors/summary/patients/:patientId/appointments"
        element={
          <ProtectedRoute>
            <DoctorPatientAppointmentsPage />
          </ProtectedRoute>
        }
      />
      <Route path="/home" element={<Navigate to="/doctors/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;

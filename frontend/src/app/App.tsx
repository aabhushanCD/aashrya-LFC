import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";

import ProtectedRoute from "./ProtectedRoute";
import NotFoundPage from "./NotFoundPage";
import AppLayout from "@/shared/components/layout/AppLayout";

import LandingPage from "@/features/landing/pages/LandingPage";
import SignInPage from "@/features/auth/pages/SignInPage";
import SignUpPage from "@/features/auth/pages/SignUpPage";
import VerifyEmailPage from "@/features/auth/pages/VerifyEmailPage";
import CheckEmailPage from "@/features/auth/pages/CheckEmailPage";
import ForgotPasswordPage from "@/features/auth/pages/ForgotPasswordPage";
import ResetPasswordPage from "@/features/auth/pages/ResetPasswordPage";
import AccountPage from "@/features/account/pages/AccountPage";

import CareSeekerDashboardPage from "@/features/careseeker/pages/CareSeekerDashboardPage";
import CreateVacancyPage from "@/features/careseeker/pages/CreateVacancyPage";
import ManageVacanciesPage from "@/features/careseeker/pages/ManageVacanciesPage";
import CareseekerVacancyDetailPage from "@/features/careseeker/pages/VacancyDetailPage";
import EditVacancyPage from "@/features/careseeker/pages/EditVacancyPage";
import ApplicantsPage from "@/features/careseeker/pages/ApplicantsPage";
import FindCaretakersPage from "@/features/careseeker/pages/FindCaretakersPage";

import CaretakerDashboardPage from "@/features/caretaker/pages/CaretakerDashboardPage";
import FindJobsPage from "@/features/caretaker/pages/FindJobsPage";
import MyApplicationsPage from "@/features/caretaker/pages/MyApplicationsPage";
import CaretakerProfilePage from "@/features/caretaker/pages/CaretakerProfilePage";
import EarningsPage from "@/features/caretaker/pages/EarningsPage";
import VacancyDetailPage from "@/features/caretaker/pages/VacancyDetailPage";
import UserProfilePage from "@/features/profile/pages/UserProfilePage";
import DisputesPage from "@/features/disputes/pages/DisputesPage";
import DisputeDetailPage from "@/features/disputes/pages/DisputeDetailPage";
import AgreementsPage from "@/features/agreements/pages/AgreementsPage";
import AgreementDetailPage from "@/features/agreements/pages/AgreementDetailPage";
import NotificationsPage from "@/features/notifications/pages/NotificationsPage";
import PaymentResultPage from "@/features/payments/pages/PaymentResultPage";

import AdminDashboardPage from "@/features/admin/pages/AdminDashboardPage";
import ManageUsersPage from "@/features/admin/pages/ManageUsersPage";
import UserDetailPage from "@/features/admin/pages/UserDetailPage";
import DocumentReviewPage from "@/features/admin/pages/DocumentReviewPage";
import AgreementTemplatesPage from "@/features/admin/pages/AgreementTemplatesPage";
import AdminPaymentsPage from "@/features/admin/pages/AdminPaymentsPage";
import AdminPayoutsPage from "@/features/admin/pages/AdminPayoutsPage";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

const App = () => {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/sign-in" element={<SignInPage />} />
        <Route path="/sign-up" element={<SignUpPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/check-email" element={<CheckEmailPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        <Route
          path="/careseeker"
          element={
            <ProtectedRoute requiredRole="careseeker">
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<CareSeekerDashboardPage />} />
          <Route path="post-create" element={<CreateVacancyPage />} />
          <Route path="vacancies" element={<ManageVacanciesPage />} />
          <Route path="vacancies/:id" element={<CareseekerVacancyDetailPage />} />
          <Route path="vacancies/:id/edit" element={<EditVacancyPage />} />
          <Route path="applicants" element={<ApplicantsPage />} />
          <Route path="caretakers" element={<FindCaretakersPage />} />
          <Route path="agreements" element={<AgreementsPage />} />
          <Route path="disputes" element={<DisputesPage />} />
          <Route path="profile" element={<AccountPage />} />
        </Route>

        <Route
          path="/caretaker"
          element={
            <ProtectedRoute requiredRole="caretaker">
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<CaretakerDashboardPage />} />
          <Route path="jobs" element={<FindJobsPage />} />
          <Route path="jobs/:id" element={<VacancyDetailPage />} />
          <Route path="applications" element={<MyApplicationsPage />} />
          <Route path="earnings" element={<EarningsPage />} />
          <Route path="agreements" element={<AgreementsPage />} />
          <Route path="disputes" element={<DisputesPage />} />
          <Route path="profile" element={<CaretakerProfilePage />} />
        </Route>

        <Route
          path="/users/:userId"
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<UserProfilePage />} />
        </Route>

        <Route
          path="/agreements/:agreementId"
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AgreementDetailPage />} />
        </Route>

        <Route
          path="/payments/result/:paymentId"
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<PaymentResultPage />} />
        </Route>

        <Route
          path="/notifications"
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<NotificationsPage />} />
        </Route>

        <Route
          path="/disputes/:disputeId"
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<DisputeDetailPage />} />
        </Route>

        <Route
          path="/admin"
          element={
            <ProtectedRoute requiredRole="admin">
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminDashboardPage />} />
          <Route path="manage-user" element={<ManageUsersPage />} />
          <Route path="view-user/:id" element={<UserDetailPage />} />
          <Route path="document-requests" element={<DocumentReviewPage />} />
          <Route path="payments" element={<AdminPaymentsPage />} />
          <Route path="payouts" element={<AdminPayoutsPage />} />
          <Route path="templates" element={<AgreementTemplatesPage />} />
          <Route path="disputes" element={<DisputesPage />} />
          <Route path="profile" element={<AccountPage />} />
        </Route>

        <Route path="/find-careseekers" element={<Navigate to="/caretaker" replace />} />
        <Route path="/careseeker-dashboard" element={<Navigate to="/careseeker" replace />} />
        <Route path="/login" element={<Navigate to="/sign-in" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;

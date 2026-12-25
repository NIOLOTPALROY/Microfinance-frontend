import { useEffect } from "react";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import "./notifications.css";
import DashboardPage from "../features/dashboard/pages/DashboardPage";
import LoginPage from "../features/auth/pages/LoginPage";
import ProtectedRoute from "../features/auth/components/ProtectedRoute";
import { AuthProvider } from "../features/auth/context/AuthContext";
import useAuth from "../features/auth/hooks/useAuth";
import type { AuthUser } from "../features/auth/types";

function getLastLoginAt(user: AuthUser): Date | null {
  if (!user.lastLoginAt) return null;
  const date = new Date(user.lastLoginAt);
  return Number.isNaN(date.getTime()) ? null : date;
}

function AppContent() {
  const {
    user,
    isAuthenticated,
    isRestoringSession,
    logout,
  } = useAuth();

  useEffect(() => {
    document.title = isRestoringSession
      ? "Loading | AM Door To Door Micro Foundation"
      : isAuthenticated
        ? "Dashboard | AM Door To Door Micro Foundation"
        : "Sign in | AM Door To Door Micro Foundation";
  }, [isAuthenticated, isRestoringSession]);

  return (
    <>
      <ProtectedRoute fallback={<LoginPage />}>
        {user && (
          <DashboardPage
            currentUser={user}
            lastLoginAt={getLastLoginAt(user)}
            onSignOut={() => {
              void logout();
            }}
          />
        )}
      </ProtectedRoute>
      <ToastContainer
        className="app-notification-container"
        toastClassName="app-notification"
        position="top-center"
        autoClose={3000}
        closeOnClick
        hideProgressBar
        newestOnTop
        pauseOnFocusLoss={false}
        pauseOnHover={false}
        draggable={false}
        limit={3}
      />
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;

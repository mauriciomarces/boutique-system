import { lazy, Suspense, useEffect, useState } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Marquee from "./components/Marquee";
import Benefits from "./components/Benefits";
import Collections from "./components/Collections";
import Services from "./components/Services";
import Process from "./components/Process";
import Testimonials from "./components/Testimonials";
import CTA from "./components/CTA";
import Footer from "./components/Footer";

import ErrorPage from "./components/ErrorPage";
import RequireAuth from "./auth/components/RequireAuth";
import RequirePermission from "./auth/components/RequirePermission";
import SessionMonitor from "./auth/components/SessionMonitor";

const LoginPage = lazy(() => import("./auth/pages/LoginPage"));
const RegisterPage = lazy(() => import("./auth/pages/RegisterPage"));
const VerifyEmailPage = lazy(() => import("./auth/pages/VerifyEmailPage"));
const ForgotPasswordPage = lazy(() => import("./auth/pages/ForgotPasswordPage"));
const ResetPasswordPage = lazy(() => import("./auth/pages/ResetPasswordPage"));
const AccountPage = lazy(() => import("./auth/pages/AccountPage"));
const AdminUsersPage = lazy(() => import("./admin/pages/AdminUsersPage"));
const AccountActivationPage = lazy(() => import("./auth/pages/AccountActivationPage"));
const PanelPage = lazy(() => import("./panel/pages/PanelPage"));
const ClientsPage = lazy(() => import("./clients/pages/ClientsPage"));
const ProductsPage = lazy(() => import("./products/pages/ProductsPage"));
const CategoriesPage = lazy(() => import("./products/pages/CategoriesPage"));
const SalesPage = lazy(() => import("./sales/pages/SalesPage"));
const InventoryPage = lazy(() => import("./inventory/pages/InventoryPage"));
const PurchasesPage = lazy(() => import("./inventory/pages/PurchasesPage"));
const NotificationsPage = lazy(() => import("./notifications/pages/NotificationsPage"));
const TrainingDashboardPage = lazy(() => import("./analysis/pages/TrainingDashboardPage"));
const TrainingDetailPage = lazy(() => import("./analysis/pages/TrainingDetailPage"));
const DetectionPage = lazy(() => import("./analysis/pages/DetectionPage"));
const ReportsPage = lazy(() => import("./reports/pages/ReportsPage"));

const reportAllowedRoles = ["ADMIN", "SUPERVISOR"];

function LandingPage({
  darkMode,
  setDarkMode,
}: {
  darkMode: boolean;
  setDarkMode: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  return (
    <div className="theme-bg min-h-screen transition-colors duration-500">
      <Navbar
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        />
      <main id="contenido-principal">
        <section id="inicio">
          <Hero />
        </section>

        <Marquee />

        <section id="experiencia">
          <Benefits />
        </section>

        <section id="coleccion">
          <Collections />
        </section>

        <Services />

        <Process />

        <Testimonials />

        <CTA />
      </main>

      <Footer />
    </div>
  );
}

function App() {
  const [darkMode, setDarkMode] = useState(() => {
    const savedTheme = localStorage.getItem("maison-theme");

    if (savedTheme) {
      return savedTheme === "dark";
    }

    return window.matchMedia(
      "(prefers-color-scheme: dark)",
    ).matches;
  });

  useEffect(() => {
    document.documentElement.classList.toggle(
      "dark",
      darkMode,
    );

    localStorage.setItem(
      "maison-theme",
      darkMode ? "dark" : "light",
    );
  }, [darkMode]);

  return (
    <BrowserRouter>
      <a
        href="#contenido-principal"
        className="skip-link"
      >
        Saltar al contenido principal
      </a>
      <SessionMonitor />
      <Suspense
        fallback={
          <div
            className="theme-bg flex min-h-screen items-center justify-center theme-text"
            role="status"
            aria-live="polite"
          >
            Cargando página...
          </div>
        }
      >
        <Routes>
        <Route
          path="/"
          element={
            <LandingPage
              darkMode={darkMode}
              setDarkMode={setDarkMode}
        />
          }
        />
        <Route
          path="/login"
          element={<LoginPage />}
        />
        <Route
          path="/registro"
          element={<RegisterPage />}
        />
        <Route
          path="/verificar-correo"
          element={<VerifyEmailPage />}
        />
        <Route
          path="/recuperar-contrasena"
          element={<ForgotPasswordPage />}
        />
        <Route
          path="/restablecer-contrasena"
          element={<ResetPasswordPage />}
        />
        <Route
          path="/activacion-cuenta"
          element={<AccountActivationPage />}
        />
        <Route
          path="/panel"
          element={<RequireAuth><PanelPage /></RequireAuth>}
        />
        <Route
          path="/cuenta"
          element={<RequireAuth><AccountPage /></RequireAuth>}
        />
        <Route
          path="/admin/usuarios"
          element={<Navigate to="/administracion/usuarios" replace />}
        />
        <Route
          path="/administracion"
          element={<Navigate to="/panel" replace />}
        />
        <Route
          path="/administracion/usuarios"
          element={<RequireAuth><RequirePermission permission="USUARIOS_LEER"><AdminUsersPage /></RequirePermission></RequireAuth>}
        />
        <Route
          path="/administracion/usuarios-inactivos"
          element={<RequireAuth><RequirePermission permission="USUARIOS_LEER"><AdminUsersPage /></RequirePermission></RequireAuth>}
        />
        <Route
          path="/administracion/roles"
          element={<RequireAuth><RequirePermission permission="ROLES_LEER"><AdminUsersPage /></RequirePermission></RequireAuth>}
        />
        <Route
          path="/administracion/permisos"
          element={<RequireAuth><RequirePermission permission="PERMISOS_LEER"><AdminUsersPage /></RequirePermission></RequireAuth>}
        />
        <Route
          path="/administracion/clientes"
          element={<RequireAuth><RequirePermission permission="CLIENTES_LEER"><ClientsPage /></RequirePermission></RequireAuth>}
        />
        <Route
          path="/administracion/productos"
          element={<RequireAuth><RequirePermission permission="PRODUCTOS_LEER"><ProductsPage /></RequirePermission></RequireAuth>}
        />
        <Route
          path="/administracion/categorias"
          element={<RequireAuth><RequirePermission permission="PRODUCTOS_LEER"><CategoriesPage /></RequirePermission></RequireAuth>}
        />
        <Route
          path="/administracion/ventas"
          element={<RequireAuth><RequirePermission permission="VENTAS_LEER"><SalesPage /></RequirePermission></RequireAuth>}
        />
        <Route
          path="/administracion/inventario"
          element={<RequireAuth><RequirePermission permission="INVENTARIO_LEER"><InventoryPage /></RequirePermission></RequireAuth>}
/>
        <Route
          path="/administracion/compras"
          element={<RequireAuth><RequirePermission permission="INVENTARIO_LEER"><PurchasesPage /></RequirePermission></RequireAuth>}
        />
        <Route
          path="/administracion/notificaciones"
          element={<RequireAuth><RequirePermission permission="NOTIFICACIONES_LEER"><NotificationsPage /></RequirePermission></RequireAuth>}
        />
        <Route
          path="/administracion/reportes"
          element={<RequireAuth><RequirePermission permission="VENTAS_LEER" allowedRoles={reportAllowedRoles}><ReportsPage /></RequirePermission></RequireAuth>}
        />
        <Route
          path="/analisis/entrenamiento"
          element={<RequireAuth><RequirePermission permission="USUARIOS_LEER"><TrainingDashboardPage /></RequirePermission></RequireAuth>}
        />
        <Route
          path="/analisis/entrenamiento/:id"
          element={<RequireAuth><RequirePermission permission="USUARIOS_LEER"><TrainingDetailPage /></RequirePermission></RequireAuth>}
        />
        <Route
          path="/analisis/deteccion"
          element={<RequireAuth><RequirePermission permission="USUARIOS_LEER"><DetectionPage /></RequirePermission></RequireAuth>}
        />
        <Route
          path="/error/400"
          element={<ErrorPage code={400} />}
        />
        <Route
          path="/error/401"
          element={<ErrorPage code={401} />}
        />
        <Route
          path="/error/403"
          element={<ErrorPage code={403} />}
        />
        <Route
          path="/error/404"
          element={<ErrorPage code={404} />}
        />
        <Route
          path="/error/500"
          element={<ErrorPage code={500} />}
        />
        <Route
          path="*"
          element={<ErrorPage code={404} />}
        />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;

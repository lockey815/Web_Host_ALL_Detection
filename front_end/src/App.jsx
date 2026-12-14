```jsx
import { useEffect } from "react";
import {
  Routes,
  Route,
  Navigate,
  Outlet,
  useLocation,
} from "react-router-dom";

import Layout from "./components/Layout.jsx";
import { useAuth } from "./context/AuthContext.jsx";

import Welcome from "./pages/Welcome.jsx";
import About from "./pages/About.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Verify from "./pages/Verify.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import PatientRegister from "./pages/PatientRegister.jsx";
import Assistant from "./pages/Assistant.jsx";
import ReportsManager from "./pages/ReportsManager.jsx";
import ReportPage from "./pages/ReportPage.jsx";
import Settings from "./pages/Settings.jsx";

function RequireAuth() {
  const { isAuthed } = useAuth();

  if (!isAuthed) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

function App() {
  const location = useLocation();

  useEffect(() => {
    document.title = "ALL-Screen | Blood Smear Screening Platform";
  }, [location.pathname]);

  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<Welcome />} />
      <Route path="/about" element={<About />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/verify/:token" element={<Verify />} />

      {/* Protected routes */}
      <Route element={<RequireAuth />}>
        <Route element={<Layout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/patients" element={<PatientRegister />} />
          <Route path="/assistant" element={<Assistant />} />
          <Route path="/reports" element={<ReportsManager />} />
          <Route path="/reports/:id" element={<ReportPage />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
      </Route>

      {/* Unknown routes */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
console.log("ALL-SCREEN FULL APP LOADED");
export default App;
```

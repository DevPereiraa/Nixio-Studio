import { lazy, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { NotFound } from './components/layout/NotFound';
import { usePreferences } from './contexts/PreferencesContext';
import Overview from './pages/Overview';

const MyTime = lazy(() => import('./pages/MyTime'));
const Team = lazy(() => import('./pages/Team'));
const EmployeeDetails = lazy(() => import('./pages/Team/EmployeeDetails'));
const Schedule = lazy(() => import('./pages/Schedule'));
const TimeTracking = lazy(() => import('./pages/TimeTracking'));
const Timesheets = lazy(() => import('./pages/Timesheets'));
const Projects = lazy(() => import('./pages/Projects'));
const ProjectDetails = lazy(() => import('./pages/Projects/ProjectDetails'));
const Reports = lazy(() => import('./pages/Reports'));
const Organization = lazy(() => import('./pages/Organization'));
const Settings = lazy(() => import('./pages/Settings'));

/** Opens the page chosen in Settings, only when the app is entered through its root address. */
function useStartPage(): string | null {
  const { prefs } = usePreferences();
  const { pathname, key } = useLocation();
  const [entry] = useState(() => (pathname === '/' && key === 'default' && prefs.startPage !== '/' ? { key, to: prefs.startPage } : null));
  return entry && entry.key === key && pathname === '/' ? entry.to : null;
}

export function App() {
  const startPage = useStartPage();
  if (startPage) return <Navigate to={startPage} replace />;
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Overview />} />
        <Route path="my-time" element={<MyTime />} />
        <Route path="team" element={<Team />} />
        <Route path="team/:id" element={<EmployeeDetails />} />
        <Route path="schedule" element={<Schedule />} />
        <Route path="time-tracking" element={<TimeTracking />} />
        <Route path="timesheets" element={<Timesheets />} />
        <Route path="projects" element={<Projects />} />
        <Route path="projects/:id" element={<ProjectDetails />} />
        <Route path="reports" element={<Reports />} />
        <Route path="organization" element={<Organization />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

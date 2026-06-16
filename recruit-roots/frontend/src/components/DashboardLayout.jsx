import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';

export default function DashboardLayout() {
  return (
    <div className="min-h-screen bg-brand-dark bg-grid-pattern bg-grid">
      <Sidebar />
      <main className="lg:pl-64 min-h-screen">
        <div className="p-4 pt-16 lg:pt-8 lg:p-8 max-w-7xl mx-auto animate-fade-in">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  CalendarCheck,
  Compass,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  MessageSquareText,
  UserRound,
  X,
} from 'lucide-react';

import { useAuth } from '../context/useAuth';
import './company-layout.css';

export default function CompanyLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const pageTitle = useMemo(() => {
    if (location.pathname.startsWith('/company/contact')) return 'Liên hệ từ Platform';
    if (location.pathname.startsWith('/company/tours')) return 'Quản lý tour';
    if (location.pathname.startsWith('/company/bookings')) return 'Quản lý booking';
    if (location.pathname.startsWith('/company/reviews')) return 'Đánh giá khách hàng';
    if (location.pathname.startsWith('/company/profile')) return 'Hồ sơ doanh nghiệp';
    return 'Tổng quan doanh nghiệp';
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  useEffect(() => {
    if (!sidebarOpen) {
      return undefined;
    }

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setSidebarOpen(false);
      }
    };

    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [sidebarOpen]);

  return (
    <div className="company-layout">
      <button
        type="button"
        className={`company-sidebar-backdrop${sidebarOpen ? ' visible' : ''}`}
        aria-label="Đóng menu quản trị"
        aria-hidden={!sidebarOpen}
        tabIndex={sidebarOpen ? 0 : -1}
        onClick={() => setSidebarOpen(false)}
      />

      <aside
        id="company-navigation"
        className={`company-sidebar${sidebarOpen ? ' open' : ''}`}
      >
        <div className="company-sidebar-brand">
          <span className="company-sidebar-brand-mark">
            <Compass size={22} />
          </span>
          <div>
            <strong>Smart Travel</strong>
            <span>Company Portal</span>
          </div>
          <button
            type="button"
            className="company-sidebar-close"
            aria-label="Đóng menu quản trị"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="company-sidebar-section">
          <span className="company-sidebar-label">
            QUẢN TRỊ
          </span>

          <nav className="company-sidebar-nav">
            <NavLink to="/company/contact" onClick={()=>setSidebarOpen(false)} className={({isActive})=>`company-nav-link${isActive?' active':''}`}><MessageSquareText size={18}/> Liên hệ Platform</NavLink>
            <NavLink
              to="/company"
              end
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `company-nav-link${isActive ? ' active' : ''}`
              }
            >
              <LayoutDashboard size={18} />
              Dashboard
            </NavLink>

            <NavLink
              to="/company/tours"
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `company-nav-link${isActive ? ' active' : ''}`
              }
            >
              <Map size={18} />
              Tour
            </NavLink>

            <NavLink
              to="/company/bookings"
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `company-nav-link${isActive ? ' active' : ''}`
              }
            >
              <CalendarCheck size={18} />
              Booking
            </NavLink>

            <NavLink
              to="/company/reviews"
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `company-nav-link${isActive ? ' active' : ''}`
              }
            >
              <MessageSquareText size={18} />
              Đánh giá
            </NavLink>

            <NavLink
              to="/company/profile"
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `company-nav-link${isActive ? ' active' : ''}`
              }
            >
              <Building2 size={18} />
              Công ty
            </NavLink>
          </nav>
        </div>

        <div className="company-sidebar-bottom">
          <div className="company-sidebar-user">
            <UserRound size={17} />
            <div>
              <strong>{user?.fullName || 'Company Admin'}</strong>
              <span>Company Admin</span>
            </div>
          </div>

          <button
            type="button"
            className="company-sidebar-action"
            onClick={() => navigate('/')}
          >
            <ArrowLeft size={17} />
            Trang khách hàng
          </button>

          <button
            type="button"
            className="company-sidebar-action danger"
            onClick={handleLogout}
          >
            <LogOut size={17} />
            Đăng xuất
          </button>
        </div>
      </aside>

      <main className="company-main">
        <header className="company-topbar">
          <button
            type="button"
            className="company-topbar-menu"
            aria-label="Mở menu quản trị"
            aria-controls="company-navigation"
            aria-expanded={sidebarOpen}
            onClick={() => setSidebarOpen(true)}
          >
            <Menu size={21} />
          </button>
          <div>
            <span className="company-topbar-eyebrow">
              COMPANY PORTAL
            </span>
            <strong>{pageTitle}</strong>
          </div>
          <div className="company-topbar-account" aria-label="Tài khoản hiện tại">
            <span>{(user?.fullName || 'CA').slice(0, 2).toUpperCase()}</span>
            <div>
              <strong>{user?.fullName || 'Company Admin'}</strong>
              <small>Company Admin</small>
            </div>
          </div>
        </header>

        <div className="company-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

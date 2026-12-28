import { useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Building2,
  Compass,
  LayoutDashboard,
  LogOut,
  Menu,
  MapPin,
  Settings,
  Tags,
  UserRound,
  X,
  Mail,
} from 'lucide-react';

import { useAuth } from '../context/useAuth';

import './platform-layout.css';

export default function PlatformLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const pageTitle = useMemo(() => {
    if (location.pathname.startsWith('/platform/partner-applications')) return 'Xét duyệt đối tác';
    if (location.pathname.startsWith('/platform/partner-contact')) return 'Liên hệ đối tác';
    if (location.pathname.startsWith('/platform/companies')) return 'Quản lý doanh nghiệp';
    if (location.pathname.startsWith('/platform/categories')) return 'Quản lý danh mục';
    if (location.pathname.startsWith('/platform/destinations')) return 'Quản lý điểm đến';
    if (location.pathname.startsWith('/platform/travel-styles')) return 'Phong cách du lịch';
    if (location.pathname.startsWith('/platform/analytics')) return 'Phân tích nền tảng';
    if (location.pathname.startsWith('/platform/settings')) return 'Cài đặt hệ thống';
    if (location.pathname.startsWith('/platform/email-notifications')) return 'Quản lý email';
    return 'Tổng quan nền tảng';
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
    <div className="platform-layout">
      <button type="button" className={`platform-sidebar-backdrop${sidebarOpen ? ' visible' : ''}`} aria-label="Đóng menu nền tảng" aria-hidden={!sidebarOpen} tabIndex={sidebarOpen ? 0 : -1} onClick={() => setSidebarOpen(false)} />
      <aside id="platform-navigation" className={`platform-sidebar${sidebarOpen ? ' open' : ''}`}>
        <div className="platform-sidebar-brand">
          <span className="platform-sidebar-brand-mark"><Compass size={22} /></span>

          <div>
            <strong>Smart Travel</strong>
            <span>Platform Administration</span>
          </div>
          <button type="button" className="platform-sidebar-close" aria-label="Đóng menu nền tảng" onClick={() => setSidebarOpen(false)}><X size={20} /></button>
        </div>

        <div className="platform-sidebar-section">
          <span className="platform-sidebar-label">
            QUẢN TRỊ NỀN TẢNG
          </span>

          <nav className="platform-sidebar-nav">
            <NavLink to="/platform/partner-applications" onClick={()=>setSidebarOpen(false)} className={({isActive})=>`platform-nav-link${isActive?' active':''}`}><Building2 size={18}/> Xét duyệt đối tác</NavLink>
            <NavLink to="/platform/partner-contact" onClick={()=>setSidebarOpen(false)} className={({isActive})=>`platform-nav-link${isActive?' active':''}`}><Mail size={18}/> Liên hệ đối tác</NavLink>
            <NavLink
              to="/platform"
              end
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `platform-nav-link${isActive ? ' active' : ''}`
              }
            >
              <LayoutDashboard size={18} />
              Dashboard
            </NavLink>

            <NavLink
              to="/platform/companies"
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `platform-nav-link${isActive ? ' active' : ''}`
              }
            >
              <Building2 size={18} />
              Công ty
            </NavLink>

            <NavLink
              to="/platform/categories"
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `platform-nav-link${isActive ? ' active' : ''}`
              }
            >
              <Tags size={18} />
              Danh mục
            </NavLink>

            <NavLink to="/platform/destinations" onClick={() => setSidebarOpen(false)} className={({ isActive }) => `platform-nav-link${isActive ? ' active' : ''}`}><MapPin size={18} /> Điểm đến</NavLink>
            <NavLink to="/platform/travel-styles" onClick={() => setSidebarOpen(false)} className={({ isActive }) => `platform-nav-link${isActive ? ' active' : ''}`}><Compass size={18} /> Phong cách du lịch</NavLink>

            <NavLink
              to="/platform/analytics"
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `platform-nav-link${isActive ? ' active' : ''}`
              }
            >
              <BarChart3 size={18} />
              Phân tích
            </NavLink>

            <NavLink
              to="/platform/settings"
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `platform-nav-link${isActive ? ' active' : ''}`
              }
            >
              <Settings size={18} />
              Cài đặt
            </NavLink>

            <NavLink
              to="/platform/email-notifications"
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => `platform-nav-link${isActive ? ' active' : ''}`}
            >
              <Mail size={18} />
              Quản lý email
            </NavLink>
          </nav>
        </div>

        <div className="platform-sidebar-bottom">
          <div className="platform-sidebar-user">
            <UserRound size={17} />

            <div>
              <strong>
                {user?.fullName || 'Platform Admin'}
              </strong>

              <span>Platform Admin</span>
            </div>
          </div>

          <button
            type="button"
            className="platform-sidebar-action"
            onClick={() => navigate('/')}
          >
            <Compass size={17} />
            Trang khách hàng
          </button>

          <button
            type="button"
            className="platform-sidebar-action danger"
            onClick={handleLogout}
          >
            <LogOut size={17} />
            Đăng xuất
          </button>
        </div>
      </aside>

      <main className="platform-main">
        <header className="platform-topbar">
          <button type="button" className="platform-topbar-menu" aria-label="Mở menu nền tảng" aria-controls="platform-navigation" aria-expanded={sidebarOpen} onClick={() => setSidebarOpen(true)}><Menu size={21} /></button>
          <div>
            <span className="platform-topbar-eyebrow">
              PLATFORM ADMIN
            </span>

            <strong>
              {pageTitle}
            </strong>
          </div>
          <div className="platform-topbar-account">
            <span>{(user?.fullName || 'PA').slice(0, 2).toUpperCase()}</span>
            <div><strong>{user?.fullName || 'Platform Admin'}</strong><small>Platform Administrator</small></div>
          </div>
        </header>

        <div className="platform-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

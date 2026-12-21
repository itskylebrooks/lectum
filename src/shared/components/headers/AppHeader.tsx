import DrawnOval from '@/shared/components/icons/DrawnOval';
import MobileTabBar from '@/shared/components/headers/MobileTabBar';
import SettingsModal from '@/shared/components/modals/SettingsModal';
import { useBookUiStore } from '@/shared/store/bookUi';
import {
  HomeIcon,
  LibraryIcon,
  PlusIcon,
  SettingsIcon,
  StatsIcon,
} from '@/shared/components/icons/DrawnIcons';
import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';

export default function AppHeader() {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const openCreate = useBookUiStore((state) => state.openCreate);
  const location = useLocation();
  const navigate = useNavigate();
  const navItems = [
    { to: '/library', label: 'Library', Icon: LibraryIcon, end: false },
    { to: '/', label: 'Home', Icon: HomeIcon, end: true },
    { to: '/stats', label: 'Stats', Icon: StatsIcon, end: false },
  ];
  const iconButton =
    'pencil-ring grid h-11 w-11 place-items-center rounded-full text-strong transition-colors duration-150 hover:text-accent';

  return (
    <>
      <header className="sticky top-0 z-40 flex items-center justify-between bg-app py-2.5 sm:py-3">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            aria-label="Go to home"
            className="brand-wordmark inline-flex h-10 items-center leading-none text-strong transition-colors hover:text-accent"
          >
            Lectum
          </Link>
        </div>

        <nav className="hidden sm:flex absolute left-1/2 -translate-x-1/2 z-10">
          <ul className="flex items-center gap-3">
            {navItems.map(({ to, label, Icon, end }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  className={({ isActive }: { isActive: boolean }) =>
                    `relative inline-flex h-11 items-center gap-2 px-4 text-[0.95rem] transition-colors duration-150 ${isActive ? 'font-semibold text-accent' : 'text-strong hover:text-accent'}`
                  }
                >
                  {({ isActive }: { isActive: boolean }) => (
                    <>
                      {isActive ? (
                        <DrawnOval className="inset-x-0 -inset-y-0.5 h-[calc(100%+4px)] w-full" />
                      ) : null}
                      <Icon className="h-[18px] w-[18px]" />
                      <span>{label}</span>
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              openCreate(location.pathname === '/' ? 'reading' : 'next');
            }}
            className={iconButton}
            aria-label="Add book"
            title="Add a book"
          >
            <PlusIcon className="h-[18px] w-[18px]" />
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className={iconButton}
            aria-label="Settings"
            title="Settings"
          >
            <SettingsIcon className="h-[18px] w-[18px]" />
          </button>
        </div>
      </header>

      <MobileTabBar />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onManageSync={() => {
          if (location.pathname !== '/sync') navigate('/sync');
        }}
      />
    </>
  );
}

/**
 * Left navigation as a floating dock.
 *
 * Two states, one morphing panel:
 *   dock — floating icon rail, inset from the viewport edges
 *   open — full sidebar with group labels
 *
 * motion springs drive width/offsets/radius so dock -> sidebar reads as one
 * fluid shape change rather than two layouts swapping. The icon set is the
 * same in every state; only labels and chrome appear on expand.
 *
 * The bottom popup holds account-level actions. Admin work has its own
 * role-gated nav group so it does not get buried in that menu.
 */
'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'motion/react';
import { Blobatar } from '@blobatar/react';
import 'blobatar/motion.css';
import { Icon, ChevronDownIcon, ChevronRightIcon } from '@/app/ui/icons';
import { Bell } from '@/app/ui/bell';
import { openPalette } from './palette';
import { GROUPS, isActive, groupHasActive, type NavGroup, type NavItem } from './nav';
import { UserMenu } from './user-menu';
import { MobileDock } from './mobile-dock';

export const SIDEBAR_TOGGLE_EVENT = 'machina:sidebar';
export const DOCK_SHOW_EVENT = 'machina:dock:show';

export function toggleSidebar() {
  window.dispatchEvent(new CustomEvent(SIDEBAR_TOGGLE_EVENT));
}

export function showDock() {
  window.dispatchEvent(new CustomEvent(DOCK_SHOW_EVENT));
}

export type DockMode = 'dock' | 'open';
const MODE_KEY = 'machina.dock';

function readMode(): DockMode {
  try {
    const saved = localStorage.getItem(MODE_KEY);
    if (saved === 'dock' || saved === 'open') return saved;
  } catch { /* private mode */ }
  // The revamp makes the full rail the default; `[` still collapses it.
  return 'open';
}

function writeMode(mode: DockMode) {
  try { localStorage.setItem(MODE_KEY, mode); } catch { /* ignore */ }
}

/** Dock-mode icon for a group: expands the sidebar on click. */
function DockIcon({ group, active, onExpand }: { group: NavGroup; active: boolean; onExpand: () => void }) {
  const first = group.items[0];
  return (
    <Link
      href={first.href}
      className={`dock-icon${active ? ' active' : ''}`}
      title={`${group.label} — expand`}
      aria-label={group.label}
      onClick={(event) => {
        // plain left click expands; the href still works for new-tab/middle-click
        if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
          event.preventDefault();
          onExpand();
        }
      }}
    >
      <Icon name={group.icon} size={17} />
    </Link>
  );
}

function NavLink({ item, active, count }: { item: NavItem; active: boolean; count?: number }) {
  return (
    <Link href={item.href} className={`snav-link${active ? ' active' : ''}`}>
      <span className="snav-icon"><Icon name={item.icon} size={15} /></span>
      <span className="snav-label">{item.label}</span>
      {count != null && count > 0 && <span className="rail-count">{count}</span>}
    </Link>
  );
}

function NavGroupBlock({ group, pathname, closed, onToggle, counts }: {
  group: NavGroup; pathname: string; closed: boolean; onToggle: (id: string) => void;
  counts: Record<string, number>;
}) {
  const expanded = !closed;
  const active = groupHasActive(pathname, group);
  return (
    <div className={`snav-group${active ? ' active' : ''}`}>
      <button className="snav-group-head" onClick={() => onToggle(group.id)} aria-expanded={expanded}>
        <span className="snav-icon"><Icon name={group.icon} size={16} /></span>
        <span className="snav-label">{group.label}</span>
        <span className="snav-chev"><ChevronDownIcon size={12} style={{ transform: expanded ? 'none' : 'rotate(-90deg)', transition: 'transform .18s ease' }} /></span>
      </button>
      {expanded && (
        <div className="snav-items">
          {group.items.map((item) => (
            <NavLink key={item.href} item={item} active={isActive(pathname, item.href)} count={counts[item.href]} />
          ))}
        </div>
      )}
    </div>
  );
}

const RAIL_LINKS: NavItem[] = [
  { href: '/account', label: 'account', icon: 'file-text' },
  { href: '/billing', label: 'billing', icon: 'database' },
  { href: '/keys', label: 'ssh keys', icon: 'key' },
  { href: '/tokens', label: 'api tokens', icon: 'key' },
  { href: '/notifications', label: 'notifications', icon: 'bell' },
];

function DockNav({ open, groups, pathname, closedGroups, onToggleGroup, onExpand, counts }: {
  open: boolean; groups: NavGroup[]; pathname: string;
  closedGroups: Record<string, boolean>;
  onToggleGroup: (id: string) => void; onExpand: () => void;
  counts: Record<string, number>;
}) {
  if (!open) {
    return (
      <div className="dock-icons">
        {groups.map((group) => (
          <DockIcon key={group.id} group={group} active={groupHasActive(pathname, group)} onExpand={onExpand} />
        ))}
      </div>
    );
  }
  return (
    <>
      <button className="rail-search" onClick={() => openPalette()} aria-label="search and commands">
        <Icon name="search" size={14} />
        <span>search</span>
        <kbd>/</kbd>
      </button>
      {groups.map((group) => (
        <NavGroupBlock
          key={group.id} group={group} pathname={pathname}
          closed={!!closedGroups[group.id]} onToggle={onToggleGroup}
          counts={counts}
        />
      ))}
      <div className="rail-section">account</div>
      {RAIL_LINKS.map((item) => (
        <NavLink key={item.href} item={item} active={isActive(pathname, item.href)} />
      ))}
    </>
  );
}

function DockFoot({ open, name, role, menuOpen, setMenuOpen }: {
  open: boolean; name: string; role: string;
  menuOpen: boolean; setMenuOpen: (value: boolean) => void;
}) {
  return (
    <div className="dock-foot">
      {open && (
        <div className="rail-host">
          <span className="rail-legend"><span className="rail-dot" />blade / prod</span>
          <span>v2.0</span>
        </div>
      )}
      <div className="dock-account-row">
        <div className="dock-user">
          <button
            className={`profilebtn dock-profile${open ? '' : ' dock-avatar'}`}
            onClick={() => setMenuOpen(!menuOpen)}
            aria-haspopup="true"
            aria-expanded={menuOpen}
            aria-label="account menu"
          >
            <Blobatar name={name} size={open ? 22 : 34} animate="hover" />
            {open && <span>{name}</span>}
            {open && <ChevronDownIcon size={12} />}
          </button>
        </div>
        {open && <div className="dock-bell"><Bell /></div>}
      </div>
      {menuOpen && <UserMenu name={name} role={role} onClose={() => setMenuOpen(false)} />}
    </div>
  );
}

/** Reserve the dock's gutter in the content column. The dock is position:fixed
 *  so it no longer pushes .main over; --dock-pad does that instead, and the
 *  CSS transition on .layout animates it alongside the spring. */
function useDockPad(mode: DockMode) {
  useEffect(() => {
    const pad = mode === 'open' ? 248 : 94;
    document.documentElement.style.setProperty('--dock-pad', `${pad}px`);
    return () => document.documentElement.style.setProperty('--dock-pad', '0px');
  }, [mode]);
}

/** Rail counts come from the same one-payload feed the overview uses. A
 *  failed fetch simply leaves the rail uncounted; it never blocks navigation. */
function useRailCounts() {
  const [counts, setCounts] = useState<Record<string, number>>({});
  useEffect(() => {
    let alive = true;
    fetch('/api/home/summary', { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : null))
      .then((summary) => {
        if (!alive || !summary) return;
        const next: Record<string, number> = {};
        if (Array.isArray(summary.instances) && summary.instances.length) next['/instances'] = summary.instances.length;
        if (summary.pendingRequests > 0) {
          next['/admin/requests'] = summary.pendingRequests;
          next['/instances'] = summary.pendingRequests;
        }
        setCounts(next);
      })
      .catch(() => { /* rail works without counts */ });
    return () => { alive = false; };
  }, []);
  return counts;
}

const SPRING = { type: 'spring', stiffness: 380, damping: 34, mass: 0.9 } as const;

/** Panel geometry per state — all numbers so springs interpolate cleanly. */
const GEOM = {
  dock: { left: 14, top: 14, bottom: 14, width: 68, radius: 18 },
  open: { left: 0, top: 0, bottom: 0, width: 236, radius: 0 },
} as const;

function DockBackdrop({ onClose }: { onClose: () => void }) {
  return <div className="dock-backdrop" onClick={onClose} aria-hidden />;
}

/** Click anywhere outside the dock closes the user popup (dock mode has no
 *  backdrop to catch it). */
function useMenuDismiss(menuOpen: boolean, setMenuOpen: (open: boolean) => void) {
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (event: MouseEvent) => {
      const aside = document.querySelector('.dock');
      if (aside && !aside.contains(event.target as Node)) setMenuOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen, setMenuOpen]);
}

/** The `[` key and palette "show sidebar" both reach the dock through window events. */
function useSidebarEvents(toggle: () => void, setDockMode: (mode: DockMode) => void) {
  useEffect(() => {
    const onToggle = () => toggle();
    const onShow = () => setDockMode('open');
    window.addEventListener(SIDEBAR_TOGGLE_EVENT, onToggle);
    window.addEventListener(DOCK_SHOW_EVENT, onShow);
    return () => {
      window.removeEventListener(SIDEBAR_TOGGLE_EVENT, onToggle);
      window.removeEventListener(DOCK_SHOW_EVENT, onShow);
    };
  }, [toggle, setDockMode]);
}

export function Sidebar({ name, role }: { name: string; role: string }) {
  const pathname = usePathname();
  const [mode, setMode] = useState<DockMode>('open');
  const [closedGroups, setClosedGroups] = useState<Record<string, boolean>>({});
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMode(readMode());
    try {
      const groups = localStorage.getItem('machina.sidebar.groups');
      if (groups) setClosedGroups(JSON.parse(groups));
    } catch { /* private mode */ }
  }, []);

  const setDockMode = useCallback((next: DockMode) => {
    setMode(next);
    writeMode(next);
  }, []);

  // `[` and shift+D both toggle dock <-> open; there is no hidden state.
  const toggle = useCallback(() => {
    setMode((was) => {
      const next: DockMode = was === 'open' ? 'dock' : 'open';
      writeMode(next);
      return next;
    });
  }, []);

  useMenuDismiss(menuOpen, setMenuOpen);
  useSidebarEvents(toggle, setDockMode);

  const toggleGroup = (id: string) => {
    setClosedGroups((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try { localStorage.setItem('machina.sidebar.groups', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  };

  const groups = GROUPS.filter((group) => !group.admin || role === 'admin');
  const counts = useRailCounts();
  const open = mode === 'open';
  const geom = GEOM[mode];

  useDockPad(mode);

  return (
    <>
      <MobileDock groups={groups} pathname={pathname} name={name} role={role} />
      <motion.aside
        className={`dock${open ? ' open' : ''}${menuOpen ? ' menu-open' : ''}`}
        initial={false}
        animate={{
          left: geom.left,
          top: geom.top,
          bottom: geom.bottom,
          width: geom.width,
          borderRadius: geom.radius,
        }}
        transition={SPRING}
      >
        <div className="dock-head">
          <Link href="/home" className="dock-brand" aria-label="machina home">machina</Link>
          {open && <span className="rail-env">v2</span>}
          <button
            className="dock-collapse"
            onClick={toggle}
            aria-label={open ? 'collapse to dock' : 'expand sidebar'}
            title={open ? 'collapse' : 'expand'}
          >
            <ChevronRightIcon size={14} style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .18s ease' }} />
          </button>
        </div>

        <nav className="dock-nav">
          <DockNav
            open={open} groups={groups} pathname={pathname}
            closedGroups={closedGroups} onToggleGroup={toggleGroup}
            onExpand={() => setDockMode('open')} counts={counts}
          />
        </nav>

        <DockFoot open={open} name={name} role={role} menuOpen={menuOpen} setMenuOpen={setMenuOpen} />
      </motion.aside>

      {open && <DockBackdrop onClose={() => { setMenuOpen(false); setDockMode('dock'); }} />}
    </>
  );
}

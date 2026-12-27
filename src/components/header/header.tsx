'use client';

import React, { useState } from 'react';
import KollaLogo from '@/components/brand/KollaLogo';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '../ui/button';
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuProvider,
  useDropdownMenu,
} from '../ui/dropdown-menu';
import { Check, Menu, LogOut, User, ChevronDown } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import CommunityMenu from './components/CommunityMenu';
import CreateMenu from './components/CreateMenu';
import HeaderSearch from './components/HeaderSearch';
import ThemeMenu, { themeOptions } from './components/ThemeMenu';
import { genres, community, createOptions, visitorLinks } from './data';
import styles from './styles/header.module.css';

import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/lib/theme-provider';

type AuthUser = NonNullable<ReturnType<typeof useAuth>['user']>;

interface MenuItem {
  title: string;
  href: string;
}

type MobileMenuProps = {
  isAuthenticated: boolean;
  onLogout: () => void;
};

// Vive fuera de Header para que abrir una sección no vuelva a montar el menú.
const MobileMenuContent: React.FC<MobileMenuProps> = ({ isAuthenticated, onLogout }) => {
  const { isOpen, setIsOpen } = useDropdownMenu();
  const [openSection, setOpenSection] = useState<string | null>(null);
  const { preference, setPreference } = useTheme();

  const links: MenuItem[] = isAuthenticated ? [{ title: 'Historias', href: '/biblioteca' }] : visitorLinks;

  const sections: { title: string; items: MenuItem[] }[] = isAuthenticated
    ? [
        { title: 'Explora', items: genres },
        { title: 'Comunidad', items: community },
        { title: 'Escribir', items: createOptions },
      ]
    : [];

  const accountLinks: MenuItem[] = isAuthenticated
    ? [{ title: 'Perfil', href: '/perfil' }]
    : [
        { title: 'Iniciar sesión', href: '/login' },
        { title: 'Regístrate', href: '/register' },
      ];

  return (
    <DropdownMenuContent floating className={styles.dropdownContent} inert={!isOpen}>
      {links.map((item) => (
        <DropdownMenuItem key={item.title} asChild className={styles.dropdownItem}>
          <Link href={item.href} onClick={() => setIsOpen(false)}>{item.title}</Link>
        </DropdownMenuItem>
      ))}
      {sections.map(({ title, items }) => {
        const expanded = openSection === title;
        return (
          <React.Fragment key={title}>
            <DropdownMenuItem
              onClick={() => setOpenSection(expanded ? null : title)}
              aria-expanded={expanded}
              className={styles.dropdownItem}
            >
              <span>{title}</span>
              <ChevronDown className={`${styles.chevronIcon} ${expanded ? styles.chevronIconOpen : ''}`} />
            </DropdownMenuItem>
            {expanded && items.map((item) => (
              <DropdownMenuItem key={item.title} asChild className={`${styles.dropdownItem} ${styles.dropdownItemIndented}`}>
                <Link href={item.href} onClick={() => setIsOpen(false)}>{item.title}</Link>
              </DropdownMenuItem>
            ))}
          </React.Fragment>
        );
      })}

      <DropdownMenuItem
        onClick={() => setOpenSection(openSection === 'Tema' ? null : 'Tema')}
        aria-expanded={openSection === 'Tema'}
        className={styles.dropdownItem}
      >
        <span>Tema</span>
        <ChevronDown className={`${styles.chevronIcon} ${openSection === 'Tema' ? styles.chevronIconOpen : ''}`} />
      </DropdownMenuItem>
      {openSection === 'Tema' && themeOptions.map(({ value, title }) => (
        <DropdownMenuItem
          key={value}
          onClick={() => setPreference(value)}
          aria-pressed={preference === value}
          className={`${styles.dropdownItem} ${styles.dropdownItemIndented}`}
        >
          <span>{title}</span>
          {preference === value && <Check className={styles.chevronIcon} />}
        </DropdownMenuItem>
      ))}

      <li className={styles.dropdownDivider} aria-hidden="true" />
      {accountLinks.map((item) => (
        <DropdownMenuItem key={item.title} asChild className={styles.dropdownItem}>
          <Link href={item.href} onClick={() => setIsOpen(false)}>{item.title}</Link>
        </DropdownMenuItem>
      ))}
      {isAuthenticated && (
        <DropdownMenuItem onClick={onLogout} className={styles.dropdownItem}>Cerrar sesión</DropdownMenuItem>
      )}
    </DropdownMenuContent>
  );
};

const ProfileMenuContent: React.FC<{ onLogout: () => void }> = ({ onLogout }) => {
  const { isOpen, setIsOpen } = useDropdownMenu();
  return (
    <DropdownMenuContent floating className={styles.profileContent} inert={!isOpen}>
      <DropdownMenuItem asChild className={styles.profileItem}>
        <Link href="/perfil" onClick={() => setIsOpen(false)}>
          <User className="h-4 w-4" />
          <span>Perfil</span>
        </Link>
      </DropdownMenuItem>
      <DropdownMenuItem onClick={onLogout} className={styles.profileItem}>
        <LogOut className="h-4 w-4" />
        <span>Cerrar sesión</span>
      </DropdownMenuItem>
    </DropdownMenuContent>
  );
};

const NavLink: React.FC<MenuItem> = ({ title, href }) => {
  const pathname = usePathname();
  return (
    <li>
      <Link href={href} className={styles.navLink} aria-current={pathname === href ? 'page' : undefined}>
        {title}
      </Link>
    </li>
  );
};

/** Encabezado para visitantes: conocer Kolla, mirar historias y entrar. */
const VisitorHeader: React.FC<{ pending: boolean }> = ({ pending }) => (
  // Mientras se confirma la sesión, no se muestra a quien parece tenerla (ver theme-script.ts).
  <div className={`${styles.content} ${pending ? styles.pending : ''}`}>
    <nav className={styles.desktopNav} aria-label="Principal">
      <ul className={styles.navList}>
        {visitorLinks.map((link) => <NavLink key={link.href} {...link} />)}
      </ul>
    </nav>

    <div className={styles.visitorActions}>
      <div className={styles.onlyDesktop}>
        <ThemeMenu />
      </div>
      <Button variant="outline" asChild className={`${styles.button} ${styles.buttonText} ${styles.loginButton}`}>
        <Link href="/login">Iniciar sesión</Link>
      </Button>
      <Button asChild className={`${styles.buttonPrimary} ${styles.buttonText}`}>
        <Link href="/register">Regístrate</Link>
      </Button>
    </div>
  </div>
);

/** Encabezado completo: buscar, comunidad, escribir y la cuenta. */
const MemberHeader: React.FC<{ user: AuthUser; onLogout: () => void }> = ({ user, onLogout }) => {
  const name = user.user_metadata?.full_name as string | undefined;
  return (
    <div className={styles.content}>
      <HeaderSearch />

      <nav className={styles.desktopNav} aria-label="Principal">
        <ul className={styles.navList}>
          <NavLink title="Historias" href="/biblioteca" />
          <CommunityMenu />
          <li><CreateMenu /></li>
        </ul>
      </nav>

      <div className={styles.actionsContainer}>
        <ThemeMenu />
        <DropdownMenuProvider>
          <DropdownMenuTrigger asChild className={styles.profileTrigger}>
            <button type="button" aria-label="Abrir menú de perfil">
              <Avatar className="h-8 w-8">
                <AvatarImage src={(user.user_metadata?.avatar_url as string | undefined) || ''} alt={name || 'Usuario'} />
                <AvatarFallback>{name?.charAt(0) || user.email?.charAt(0) || 'U'}</AvatarFallback>
              </Avatar>
            </button>
          </DropdownMenuTrigger>
          <ProfileMenuContent onLogout={onLogout} />
        </DropdownMenuProvider>
      </div>
    </div>
  );
};

const Header: React.FC = () => {
  const { user, loading, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    window.location.href = "/"; // Redirect to home after logout
  };

  return (
    <header className={styles.header}>
      <div className={styles.container}>
        <div className={styles.logoContainer} data-visitor={!user || undefined}>
          <Link href="/">
            <span className={styles.logoCompleto}><KollaLogo variant="horizontal" height={32} /></span>
            <span className={styles.minilogo}><KollaLogo variant="isotipo" height={32} /></span>
          </Link>
        </div>

        {user ? <MemberHeader user={user} onLogout={handleLogout} /> : <VisitorHeader pending={loading} />}

        {/* Celular y tableta */}
        <div className={styles.mobileMenu}>
          <DropdownMenuProvider>
            <DropdownMenuTrigger asChild className={styles.menuTrigger}>
              <button type="button" aria-label="Abrir menú">
                <Menu className={styles.menuIcon} />
              </button>
            </DropdownMenuTrigger>

            <MobileMenuContent isAuthenticated={!!user} onLogout={handleLogout} />
          </DropdownMenuProvider>
        </div>
      </div>
    </header>
  );
};

export default Header;

'use client';

import React, { useState } from 'react';
import KollaLogo from '@/components/brand/KollaLogo';
import Link from 'next/link';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { NavigationMenu, NavigationMenuList } from '../ui/navigation-menu';
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuProvider,
  useDropdownMenu,
} from '../ui/dropdown-menu';
import { Check, Menu, Search, LogOut, User, ChevronDown } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
//import GenreMenu from './components/GenreMenu';
import CommunityMenu from './components/CommunityMenu';
import CreateMenu from './components/CreateMenu';
import ThemeMenu, { themeOptions } from './components/ThemeMenu';
import { genres, community, createOptions } from './data';
import styles from './styles/header.module.css';

// 👇 Asegúrate de tener este hook en tu AuthContext de Firebase
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/lib/theme-provider';

interface MenuItem {
  title: string;
  href: string;
}

type MobileMenuProps = {
  isAuthenticated: boolean;
  getHref: (href: string) => string;
  onLogout: () => void;
};

// Vive fuera de Header para que abrir una sección no vuelva a montar el menú.
const MobileMenuContent: React.FC<MobileMenuProps> = ({ isAuthenticated, getHref, onLogout }) => {
  const { isOpen, setIsOpen } = useDropdownMenu();
  const [openSection, setOpenSection] = useState<string | null>(null);
  const { preference, setPreference } = useTheme();

  const sections: { title: string; items: MenuItem[] }[] = [
    { title: 'Explora', items: genres },
    { title: 'Comunidad', items: community },
    { title: 'Escribir', items: createOptions.map((item) => ({ ...item, href: getHref(item.href) })) },
  ];

  const accountLinks: MenuItem[] = isAuthenticated
    ? [{ title: 'Perfil', href: '/perfil' }]
    : [
        { title: 'Iniciar sesión', href: '/login' },
        { title: 'Regístrate', href: '/register' },
      ];

  return (
    <DropdownMenuContent floating className={styles.dropdownContent} inert={!isOpen}>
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

const Header: React.FC = () => {
  const { user, loading, logout } = useAuth(); // <- estado de Firebase

  // Si no hay sesión, manda a /login?redirect=<destino>
  const getHref = (href: string) =>
    user ? href : `/login?redirect=${encodeURIComponent(href)}`;

  const handleLogout = async () => {
    await logout();
    window.location.href = "/"; // Redirect to home after logout
  };

  return (
    <header className={styles.header}>
      <div className={styles.container}>
        {/* Logo - Left */}
        <div className={styles.logoContainer}>
          <Link href="/">
            <span className={styles.logoCompleto}><KollaLogo variant="horizontal" height={32} /></span>
            <span className={styles.minilogo}><KollaLogo variant="isotipo" height={32} /></span>
          </Link>
        </div>

        {/* Search - Only Mobile */}
        <div className={styles.mobileSearchContainer}>
          <div className={styles.mobileSearchWrapper}>
            <Search className={styles.searchIcon} />
            <Input type="search" placeholder="Buscar..." className={styles.searchInput} />
          </div>
        </div>

        {/* Desktop Navigation */}
        <nav className={styles.desktopNav}>
          <NavigationMenu>
            <NavigationMenuList className={styles.navList}>
              {/*<GenreMenu />*/}
              <CommunityMenu />
            </NavigationMenuList>
          </NavigationMenu>
        </nav>

        {/* Right Actions - Desktop */}
        <div className={styles.actionsContainer}>
          {/* 👇 Pasamos si está autenticado y la función getHref */}
          <CreateMenu isAuthenticated={!!user} getHref={getHref} />
          <ThemeMenu />

          {loading ? null : user ? (
            <DropdownMenuProvider>
              <DropdownMenuTrigger asChild className={styles.profileTrigger}>
                <button type="button" aria-label="Abrir menú de perfil">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={(user.user_metadata?.avatar_url as string | undefined) || ''} alt={(user.user_metadata?.full_name as string | undefined) || 'Usuario'} />
                    <AvatarFallback>{(user.user_metadata?.full_name as string | undefined)?.charAt(0) || user.email?.charAt(0) || 'U'}</AvatarFallback>
                  </Avatar>
                </button>
              </DropdownMenuTrigger>
              <ProfileMenuContent onLogout={handleLogout} />
            </DropdownMenuProvider>
          ) : (
            <>
              <Button variant="outline" asChild className={`${styles.button} ${styles.buttonText}`}>
                <Link href="/login">Iniciar sesión</Link>
              </Button>
              <Button variant="outline" asChild className={`${styles.button} ${styles.buttonText}`}>
                <Link href="/register">Regístrate</Link>
              </Button>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <div className={styles.mobileMenu}>
          <DropdownMenuProvider>
            <DropdownMenuTrigger asChild className={styles.menuTrigger}>
              <button type="button" aria-label="Abrir menú">
                <Menu className={styles.menuIcon} />
              </button>
            </DropdownMenuTrigger>

            <MobileMenuContent isAuthenticated={!!user} getHref={getHref} onLogout={handleLogout} />
          </DropdownMenuProvider>
        </div>

        {/* Login/Register Buttons for Mobile */}
        {!loading && !user && (
          <div className={styles.mobileAuthButtons}>
            <Button variant="outline" asChild className={`${styles.button} ${styles.buttonText}`}>
              <Link href="/login">Iniciar sesión</Link>
            </Button>
            <Button variant="outline" asChild className={`${styles.button} ${styles.buttonText}`}>
              <Link href="/register">Regístrate</Link>
            </Button>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;

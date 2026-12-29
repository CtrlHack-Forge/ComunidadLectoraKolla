'use client';

import React from 'react';
import { Check, Monitor, Moon, Sun } from 'lucide-react';
import { useTheme, type ThemePreference } from '@/lib/theme-provider';
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuProvider,
  DropdownMenuTrigger,
  useDropdownMenu,
} from '../../ui/dropdown-menu';
import styles from '../styles/header.module.css';

export const themeOptions: { value: ThemePreference; title: string; Icon: typeof Sun }[] = [
  { value: 'system', title: 'Sistema', Icon: Monitor },
  { value: 'light', title: 'Claro', Icon: Sun },
  { value: 'dark', title: 'Oscuro', Icon: Moon },
];

const ThemeMenuContent: React.FC = () => {
  const { isOpen, setIsOpen } = useDropdownMenu();
  const { preference, setPreference } = useTheme();
  return (
    <DropdownMenuContent floating className={styles.themeContent} inert={!isOpen}>
      {themeOptions.map(({ value, title, Icon }) => (
        <DropdownMenuItem
          key={value}
          className={styles.profileItem}
          aria-pressed={preference === value}
          onClick={() => {
            setPreference(value);
            setIsOpen(false);
          }}
        >
          <Icon className="h-4 w-4" />
          <span>{title}</span>
          {preference === value && <Check className={`h-4 w-4 ${styles.themeCheck}`} />}
        </DropdownMenuItem>
      ))}
    </DropdownMenuContent>
  );
};

const ThemeMenu: React.FC = () => {
  const { preference } = useTheme();
  const current = themeOptions.find((option) => option.value === preference) ?? themeOptions[0];
  return (
    <DropdownMenuProvider>
      <DropdownMenuTrigger asChild className={styles.themeTrigger}>
        <button type="button" aria-label={`Cambiar tema (actual: ${current.title})`} title="Tema">
          <current.Icon className="h-5 w-5" />
        </button>
      </DropdownMenuTrigger>
      <ThemeMenuContent />
    </DropdownMenuProvider>
  );
};

export default ThemeMenu;

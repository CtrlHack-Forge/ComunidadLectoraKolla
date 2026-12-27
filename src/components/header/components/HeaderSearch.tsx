'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { Input } from '../../ui/input';
import styles from '../styles/header.module.css';

/** Busca en la biblioteca por título o autor. */
const HeaderSearch: React.FC = () => {
  const router = useRouter();
  const [text, setText] = useState('');

  const search = (e: React.FormEvent) => {
    e.preventDefault();
    const query = text.trim();
    if (!query) return;
    router.push(`/biblioteca?q=${encodeURIComponent(query)}`);
    setText(''); // la biblioteca muestra la búsqueda en su propio buscador
  };

  return (
    <form role="search" onSubmit={search} className={styles.searchContainer}>
      <Search className={styles.searchIcon} aria-hidden="true" />
      <Input
        type="search"
        enterKeyHint="search"
        aria-label="Buscar historias por título o autor"
        placeholder="Buscar historias..."
        value={text}
        onChange={(e) => setText(e.target.value)}
        className={styles.searchInput}
      />
    </form>
  );
};

export default HeaderSearch;

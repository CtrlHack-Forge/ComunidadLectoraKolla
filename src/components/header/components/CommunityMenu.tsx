import React, { useState } from 'react';
import Link from 'next/link';
import { community } from '../data';
import styles from './styles/CommunityMenu.module.css';

const CommunityMenu: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <li
      className={styles.container}
      data-hover-menu
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
      onKeyDown={(e) => e.key === 'Escape' && setIsOpen(false)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setIsOpen(false)}
    >
      <button
        type="button"
        className={styles.menuTrigger}
        data-state={isOpen ? 'open' : 'closed'}
        aria-expanded={isOpen}
        onClick={() => setIsOpen(true)}
      >
        Comunidad
        <svg
          aria-hidden
          xmlns="http://www.w3.org/2000/svg"
          className={styles.chevronIcon}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {isOpen && (
        <div className={styles.menuContent}>
          <div className={styles.contentHeader}>
            <h3 className={styles.contentTitle}>Únete a la Comunidad</h3>
          </div>
          <ul className={styles.menuList}>
            {community.map((item) => (
              <li key={item.title}>
                <Link href={item.href} className={styles.menuLink} onClick={() => setIsOpen(false)}>
                  {item.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </li>
  );
};

export default CommunityMenu;

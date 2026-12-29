// src/modules/reset/reset.tsx
"use client";

import React from 'react';
import ResetForm from './components/ResetForm';
import styles from './styles/reset.module.css';

export default function ResetPassword() {
  return (
    <div className={styles.container}>
      <div className={styles.blob} aria-hidden />
      <ResetForm />
    </div>
  );
}

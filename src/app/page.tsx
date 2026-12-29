"use client";

import Landing from "@/modules/landing/landing";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (user) router.push("/biblioteca");
    // La marca la pone src/lib/theme-script.ts cuando parece haber una sesión.
    else document.documentElement.removeAttribute("data-session-hint");
  }, [user, loading, router]);

  if (user) {
    return null; // User is logged in, redirect will happen, no need to render landing
  }

  // Se muestra sin esperar la sesión; con sesión guardada, globals.css la oculta
  // para que no aparezca un instante antes de ir a la biblioteca.
  return (
    <div data-landing>
      <Landing />
    </div>
  );
}

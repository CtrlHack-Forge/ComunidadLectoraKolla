"use client"; // @NOTE: Add in case you are using Next.js

import React, { createContext, useContext, useEffect, useRef, useState } from "react";

import { cn } from "@/utils/cn";

import { Slot } from "@radix-ui/react-slot";

import styles from "./dropdown-menu.module.css";

type DropdownMenuProps = React.ComponentProps<"nav">;

export function DropdownMenu({
  className,
  children,
  ...props
}: DropdownMenuProps) {
  return (
    <DropdownMenuProvider>
      <nav
        className={cn("mx-auto w-full max-w-[200px] space-y-2", className)}
        {...props}
      >
        {children}
      </nav>
    </DropdownMenuProvider>
  );
}

type DropdownMenuTriggerProps = {
  asChild?: boolean;
} & React.ComponentProps<"button">;

export function DropdownMenuTrigger({
  asChild = false,
  children,
  className,
  ...props
}: DropdownMenuTriggerProps): React.ReactElement {
  const { isOpen, setIsOpen } = useDropdownMenu();

  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      className={cn(
        "flex w-full max-w-[300px] items-center justify-between rounded-xl border border-border bg-main-secondary px-3.5 py-2.5 ease-out",
        "duration-200 focus-visible:border-border focus-visible:outline-none active:scale-[0.97]",
        className,
      )}
      aria-expanded={isOpen}
      onClick={() => setIsOpen((prev) => !prev)}
      {...props}
    >
      {asChild ? children : (
        <>
          {children}
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            className={cn(
              "text-neutral-400 duration-300 ease-out",
              isOpen && "rotate-180",
            )}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <title>Chevron</title>
            <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        </>
      )}
    </Comp>
  );
}

type DropdownMenuContentProps = {
  floating?: boolean;
} & React.ComponentProps<"ul">;

export function DropdownMenuContent({
  children,
  floating = false,
  className,
  ...props
}: DropdownMenuContentProps) {
  const { isOpen } = useDropdownMenu();

  return (
    <ul
      data-open={isOpen}
      className={cn(
        styles.content,
        "z-[1] mx-auto flex w-full max-w-[200px] flex-col gap-1.5 rounded-xl px-1.5 py-2.5",
        "border border-border bg-popover text-popover-foreground",
        isOpen ? "pointer-events-auto" : "pointer-events-none",
        floating ? "absolute" : "relative",
        className,
      )}
      {...props}
    >
      {children}
    </ul>
  );
}

type DropdownMenuItemProps = {
  asChild?: boolean;
} & React.ComponentProps<"button">;

export function DropdownMenuItem({
  asChild = false,
  children,
  className,
  ...props
}: DropdownMenuItemProps) {
  const Comp = asChild ? Slot : "button";

  return (
    <li className={styles.item}>
      <Comp
        className={cn(
          "flex w-full items-center gap-2 rounded-lg border border-transparent py-1 text-primary-muted transition-colors",
          "hover:text-primary-foreground focus-visible:border-border focus-visible:text-primary-foreground focus-visible:outline-none",
          "select-none px-1.5 hover:bg-main-foreground/60 focus-visible:bg-main-foreground/60",
          className,
        )}
        {...props}
      >
        {children}
      </Comp>
    </li>
  );
}

const Context = createContext(
  {} as {
    isOpen: boolean;
    setIsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  },
);

export function DropdownMenuProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);

  // Cierra el menú al pulsar fuera, al pasar a otro menú o con Escape.
  useEffect(() => {
    if (!isOpen) return;

    const closeIfOutside = (event: Event) => {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const closeOnOtherMenu = (event: Event) => {
      const menu = (event.target as Element).closest?.("[data-hover-menu]");
      if (menu && !rootRef.current?.contains(menu)) setIsOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("pointerdown", closeIfOutside);
    document.addEventListener("pointerover", closeOnOtherMenu);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeIfOutside);
      document.removeEventListener("pointerover", closeOnOtherMenu);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  const value = { isOpen, setIsOpen };

  // El contenedor relativo es el punto de anclaje del contenido flotante.
  return (
    <Context.Provider value={value}>
      <div ref={rootRef} className="relative">{children}</div>
    </Context.Provider>
  );
}

export function useDropdownMenu() {
  const { isOpen, setIsOpen } = useContext(Context);

  return { isOpen, setIsOpen };
}

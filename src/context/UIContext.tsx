"use client";

import React, { createContext, useContext, useState, ReactNode } from "react";

interface ModalState {
  title: string;
  content: ReactNode;
  isOpen: boolean;
}

interface UIContextType {
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  isWishlistOpen: boolean;
  openWishlist: () => void;
  closeWishlist: () => void;
  modal: ModalState;
  openModal: (title: string, content: ReactNode) => void;
  closeModal: () => void;
  closeAllOverlays: () => void;
  toast: string;
  showToast: (message: string) => void;
}

const UIContext = createContext<UIContextType | undefined>(undefined);

export function UIProvider({ children }: { children: ReactNode }) {
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [modal, setModal] = useState<ModalState>({ title: "", content: null, isOpen: false });
  const [toast, setToast] = useState("");
  const [toastTimer, setToastTimer] = useState<NodeJS.Timeout | null>(null);

  const openCart = () => { setIsCartOpen(true); setIsWishlistOpen(false); setModal((prev) => ({ ...prev, isOpen: false })); };
  const closeCart = () => setIsCartOpen(false);

  const openWishlist = () => { setIsWishlistOpen(true); setIsCartOpen(false); setModal((prev) => ({ ...prev, isOpen: false })); };
  const closeWishlist = () => setIsWishlistOpen(false);

  const openModal = (title: string, content: ReactNode) => {
    setIsCartOpen(false);
    setIsWishlistOpen(false);
    setModal({ title, content, isOpen: true });
  };
  const closeModal = () => setModal((prev) => ({ ...prev, isOpen: false }));

  const closeAllOverlays = () => {
    setIsCartOpen(false);
    setIsWishlistOpen(false);
    setModal((prev) => ({ ...prev, isOpen: false }));
  };

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimer) clearTimeout(toastTimer);
    const timer = setTimeout(() => setToast(""), 2600);
    setToastTimer(timer);
  };

  return (
    <UIContext.Provider value={{
      isCartOpen, openCart, closeCart,
      isWishlistOpen, openWishlist, closeWishlist,
      modal, openModal, closeModal, closeAllOverlays,
      toast, showToast
    }}>
      {children}
    </UIContext.Provider>
  );
}

export function useUI() {
  const context = useContext(UIContext);
  if (!context) throw new Error("useUI must be used within UIProvider");
  return context;
}

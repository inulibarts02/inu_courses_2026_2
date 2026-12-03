"use client";

import React from "react";
import { useCart } from "@/context/CartContext";
import CartDrawer from "./CartDrawer";

export default function CartDrawerContainer() {
  const { isCartDrawerOpen, closeCartDrawer } = useCart();

  return (
    <CartDrawer
      isOpen={isCartDrawerOpen}
      onClose={closeCartDrawer}
    />
  );
}

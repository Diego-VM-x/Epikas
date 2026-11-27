import { useEffect, useRef } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useCart, type CartItem } from "../contexts/CartContext";
import { suscribirCarrito, upsertCarrito } from "../lib/firestore/carrito";

export function useCartSupabase() {
  const { user } = useAuth();
  const cart = useCart();
  const lastSyncRef = useRef<string>("");
  const remoteKeyRef = useRef<string>("");
  const syncedIdsRef = useRef<string[]>([]);

  useEffect(() => {
    if (!user) return;
    return suscribirCarrito(user.id, (items) => {
      const clave = JSON.stringify(items);
      if (clave === remoteKeyRef.current) return;
      remoteKeyRef.current = clave;

      const itemsLocales: CartItem[] = items.map((i) => ({
        producto: i.producto,
        cantidad: i.cantidad,
        agregadoEn: Date.now(),
      }));
      lastSyncRef.current = JSON.stringify({ items: itemsLocales });
      syncedIdsRef.current = items.map((i) => i.productoId);

      cart.clearCart();
      for (const item of itemsLocales) {
        for (let n = 0; n < item.cantidad; n++) cart.addItem(item.producto);
      }
    });
  }, [user?.id]);

  useEffect(() => {
    if (!user) return;

    const currentKey = JSON.stringify({ items: cart.items });
    if (currentKey === lastSyncRef.current) return;
    lastSyncRef.current = currentKey;

    const timer = setTimeout(async () => {
      const idsActuales = new Set(cart.items.map((i) => i.producto.id));
      for (const id of syncedIdsRef.current) {
        if (!idsActuales.has(id)) await upsertCarrito(user.id, id, 0, {} as never);
      }
      for (const item of cart.items) {
        await upsertCarrito(user.id, item.producto.id, item.cantidad, item.producto);
      }
      syncedIdsRef.current = [...idsActuales];
    }, 500);

    return () => clearTimeout(timer);
  }, [cart.items, user?.id]);

  return cart;
}

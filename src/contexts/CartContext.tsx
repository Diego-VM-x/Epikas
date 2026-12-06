import { createContext, useCallback, useContext, useEffect, useReducer, useState } from "react";
import type { ReactNode } from "react";
import type { Producto } from "../types";
import {
  doc,
  onSnapshot,
  setDoc,
} from "firebase/firestore";
import { db } from "../lib/firebase";
import { auth } from "../lib/firebase";
import { incrementarMetricaUsuario } from "../lib/metricas";

export interface CartItem {
  producto: Producto;
  cantidad: number;
  agregadoEn: number;
}

export interface SavedItem {
  producto: Producto;
  guardadoEn: number;
}

interface CartState {
  items: CartItem[];
  saved: SavedItem[];
}

export type CartAction =
  | { type: "ADD_ITEM"; producto: Producto }
  | { type: "REMOVE_ITEM"; productoId: string }
  | { type: "UPDATE_QUANTITY"; productoId: string; cantidad: number }
  | { type: "MOVE_TO_SAVED"; productoId: string }
  | { type: "MOVE_TO_CART"; productoId: string }
  | { type: "DELETE_SAVED"; productoId: string }
  | { type: "CLEAR_CART" }
  | { type: "LOAD_CART"; items: CartItem[]; saved: SavedItem[] }
  | { type: "SET_USER"; uid: string | null };

const STORAGE_KEY = "epikas-cart";
const STORAGE_SAVED = "epikas-saved";

export function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case "ADD_ITEM": {
      const existe = state.items.find((i) => i.producto.id === action.producto.id);
      if (existe) {
        return {
          ...state,
          items: state.items.map((i) =>
            i.producto.id === action.producto.id
              ? { ...i, cantidad: Math.min(i.cantidad + 1, action.producto.stock) }
              : i,
          ),
        };
      }
      if (action.producto.stock <= 0) return state;
      return {
        ...state,
        items: [...state.items, { producto: action.producto, cantidad: 1, agregadoEn: Date.now() }],
      };
    }
    case "REMOVE_ITEM":
      return { ...state, items: state.items.filter((i) => i.producto.id !== action.productoId) };
    case "UPDATE_QUANTITY":
      if (action.cantidad <= 0) {
        return { ...state, items: state.items.filter((i) => i.producto.id !== action.productoId) };
      }
      return {
        ...state,
        items: state.items.map((i) =>
          i.producto.id === action.productoId
            ? { ...i, cantidad: Math.min(action.cantidad, i.producto.stock) }
            : i,
        ),
      };
    case "MOVE_TO_SAVED": {
      const item = state.items.find((i) => i.producto.id === action.productoId);
      if (!item) return state;
      const yaExiste = state.saved.some((s) => s.producto.id === action.productoId);
      return {
        ...state,
        items: state.items.filter((i) => i.producto.id !== action.productoId),
        saved: yaExiste
          ? state.saved
          : [...state.saved, { producto: item.producto, guardadoEn: Date.now() }],
      };
    }
    case "MOVE_TO_CART": {
      const saved = state.saved.find((s) => s.producto.id === action.productoId);
      if (!saved) return state;
      const existe = state.items.find((i) => i.producto.id === action.productoId);
      return {
        ...state,
        saved: state.saved.filter((s) => s.producto.id !== action.productoId),
        items: existe
          ? state.items.map((i) =>
              i.producto.id === action.productoId
                ? { ...i, cantidad: Math.min(i.cantidad + 1, i.producto.stock) }
                : i,
            )
          : saved.producto.stock > 0
            ? [...state.items, { producto: saved.producto, cantidad: 1, agregadoEn: Date.now() }]
            : state.items,
      };
    }
    case "DELETE_SAVED":
      return { ...state, saved: state.saved.filter((s) => s.producto.id !== action.productoId) };
    case "CLEAR_CART":
      return { ...state, items: [] };
    case "LOAD_CART":
      return { ...state, items: action.items, saved: action.saved };
    case "SET_USER":
      return { ...state };
    default:
      return state;
  }
}

interface CartContextValue {
  items: CartItem[];
  saved: SavedItem[];
  addItem: (producto: Producto) => void;
  removeItem: (productoId: string) => void;
  updateQuantity: (productoId: string, cantidad: number) => void;
  moveToSaved: (productoId: string) => void;
  moveToCart: (productoId: string) => void;
  deleteSaved: (productoId: string) => void;
  clearCart: () => void;
  totalItems: number;
  totalPrice: number;
  savedCount: number;
  uid: string | null;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, { items: [], saved: [] });
  const [uid] = useState<string | null>(auth.currentUser?.uid ?? null);

  // Cargar carrito desde Firestore cuando cambie el usuario
  useEffect(() => {
    if (!uid) {
      // Sin usuario, cargar desde localStorage
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        const storedSaved = localStorage.getItem(STORAGE_SAVED);
        const items = stored ? (JSON.parse(stored) as CartItem[]) : [];
        const saved = storedSaved ? (JSON.parse(storedSaved) as SavedItem[]) : [];
        dispatch({ type: "LOAD_CART", items, saved });
      } catch {
        // ignore
      }
      return;
    }

    // Con usuario, sincronizar desde Firestore
    const unsubscribe = onSnapshot(doc(db, "usuarios", uid), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        const items = data?.carritoItems ?? [];
        const saved = data?.savedItems ?? [];
        dispatch({ type: "LOAD_CART", items, saved });
      } else {
        // Usuario nuevo, cargar desde localStorage si hay
        try {
          const stored = localStorage.getItem(STORAGE_KEY);
          const storedSaved = localStorage.getItem(STORAGE_SAVED);
          const items = stored ? (JSON.parse(stored) as CartItem[]) : [];
          const saved = storedSaved ? (JSON.parse(storedSaved) as SavedItem[]) : [];
          dispatch({ type: "LOAD_CART", items, saved });
        } catch {
          // ignore
        }
      }
    });

    return () => unsubscribe();
  }, [uid]);

  // Guardar carrito en Firestore cuando cambie
  useEffect(() => {
    if (!uid) return;

    const itemsData = state.items.map((item) => ({
      id: item.producto.id,
      nombre: item.producto.nombre,
      cantidad: item.cantidad,
      agregadoEn: item.agregadoEn,
    }));

    const savedData = state.saved.map((item) => ({
      id: item.producto.id,
      nombre: item.producto.nombre,
      guardadoEn: item.guardadoEn,
    }));

    setDoc(doc(db, "usuarios", uid), {
      carritoItems: itemsData,
      savedItems: savedData,
      actualizadoEn: new Date().toISOString(),
    }, { merge: true });
  }, [uid, state.items, state.saved]);

  // Sincronizar localStorage con Firestore cuando cambia el estado
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items));
      localStorage.setItem(STORAGE_SAVED, JSON.stringify(state.saved));
    } catch {
      // ignore
    }
  }, [state.items, state.saved]);

  const addItem = useCallback((producto: Producto) => {
    dispatch({ type: "ADD_ITEM", producto });
    // Incrementar métrica de enCarrito por usuario
    if (uid) {
      incrementarMetricaUsuario(uid, producto.id, "enCarrito", 1).catch(() => {});
    }
  }, [uid]);

  const removeItem = useCallback((productoId: string) => {
    dispatch({ type: "REMOVE_ITEM", productoId });
  }, []);

  const updateQuantity = useCallback((productoId: string, cantidad: number) => {
    dispatch({ type: "UPDATE_QUANTITY", productoId, cantidad });
  }, []);

  const moveToSaved = useCallback((productoId: string) => {
    dispatch({ type: "MOVE_TO_SAVED", productoId });
  }, []);

  const moveToCart = useCallback((productoId: string) => {
    dispatch({ type: "MOVE_TO_CART", productoId });
  }, []);

  const deleteSaved = useCallback((productoId: string) => {
    dispatch({ type: "DELETE_SAVED", productoId });
  }, []);

  const clearCart = useCallback(() => {
    dispatch({ type: "CLEAR_CART" });
  }, []);

  const totalItems = state.items.reduce((sum, i) => sum + i.cantidad, 0);
  const totalPrice = state.items.reduce((sum, i) => sum + i.producto.precio * i.cantidad, 0);
  const savedCount = state.saved.length;

  return (
    <CartContext.Provider
      value={{
        items: state.items,
        saved: state.saved,
        addItem,
        removeItem,
        updateQuantity,
        moveToSaved,
        moveToCart,
        deleteSaved,
        clearCart,
        totalItems,
        totalPrice,
        savedCount,
        uid,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
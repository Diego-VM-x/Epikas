import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import type { Producto } from "../types";
import { collection, doc, onSnapshot, serverTimestamp, writeBatch } from "firebase/firestore";
import { db } from "../lib/firebase";
import { useAuth } from "./AuthContext";

export interface CartItem {
  producto: Producto;
  cantidad: number;
  agregadoEn: number;
}

export interface SavedItem {
  producto: Producto;
  guardadoEn: number;
}

// Colección de Firestore usada para persistir el carrito por usuario.
// Coincide con lo que lee `suscribirCarrito` y el MCP (`carrito/{uid}/items`).
const CARRITO_COLECCION = "carrito";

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
  | { type: "LOAD_CART"; items: CartItem[]; saved?: SavedItem[] }
  | { type: "MIGRATE_LOCALSTORAGE" };

const STORAGE_KEY = "epikas-cart";
const STORAGE_SAVED = "epikas-saved";

/**
 * Firestore rechaza los campos con valor `undefined` y lanza el error de forma
 * síncrona al construir el batch. Los productos se mapean con claves opcionales
 * en `undefined` (slug, imagenes, valoraciones...), así que hay que limpiarlos
 * antes de escribir o el error rompe el render que disparó el guardado.
 */
export function limpiarParaFirestore<T>(valor: T): T {
  if (Array.isArray(valor)) {
    return valor.filter((v) => v !== undefined).map((v) => limpiarParaFirestore(v)) as unknown as T;
  }
  if (valor && typeof valor === "object") {
    // Timestamps y otros valores especiales de Firestore se dejan intactos.
    if (typeof (valor as { toDate?: unknown }).toDate === "function") return valor;
    if (valor instanceof Date) return valor;
    const limpio: Record<string, unknown> = {};
    for (const [clave, v] of Object.entries(valor as Record<string, unknown>)) {
      if (v !== undefined) limpio[clave] = limpiarParaFirestore(v);
    }
    return limpio as T;
  }
  return valor;
}

/** Firma mínima para distinguir cambios locales de un eco de Firestore. */
function firmaItems(items: CartItem[]): string {
  return JSON.stringify(
    items.map((i) => [i.producto.id, i.cantidad, i.producto.stock, i.producto.precio]),
  );
}

function leerCarritoLocal(): { items: CartItem[]; saved: SavedItem[] } {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const storedSaved = localStorage.getItem(STORAGE_SAVED);
    return {
      items: stored ? (JSON.parse(stored) as CartItem[]) : [],
      saved: storedSaved ? (JSON.parse(storedSaved) as SavedItem[]) : [],
    };
  } catch {
    return { items: [], saved: [] };
  }
}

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
      return { ...state, items: action.items, saved: action.saved ?? state.saved };
    case "MIGRATE_LOCALSTORAGE":
      return { ...state, ...leerCarritoLocal() };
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
  const { user } = useAuth();
  const uid = user?.uid ?? null;

  const prevIdsRef = useRef<Set<string>>(new Set());
  const ultimaCargaRemotaRef = useRef<string>("");
  const prevUidRef = useRef<string | null | undefined>(undefined);
  const stateRef = useRef(state);
  const primerSnapshotRef = useRef(true);
  const mutacionesLocalesRef = useRef(false);
  const [mounted, setMounted] = useState(false);

  // Mantener disponible el estado más reciente dentro de callbacks async
  // (evita que el primer snapshot pise ítems añadidos antes de que llegue).
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Cargar el carrito guardado localmente al montar (invitados o sesión previa).
  useEffect(() => {
    dispatch({ type: "MIGRATE_LOCALSTORAGE" });
    setMounted(true);
  }, []);

  // Al cerrar sesión, evitar que el carrito de una cuenta se mezcle con otra.
  useEffect(() => {
    const anterior = prevUidRef.current;
    prevUidRef.current = uid;
    if (anterior && !uid) {
      try {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(STORAGE_SAVED);
      } catch {
        // ignore
      }
      // No conservar el carrito de la cuenta anterior en memoria.
      dispatch({ type: "CLEAR_CART" });
    }
  }, [uid]);

  // Sincronizar con Firestore cuando hay sesión. El snapshot nunca debe
  // reescribirse a sí mismo: guardamos la firma de lo recibido para que el
  // efecto de escritura ignore ese eco (evita el bucle escritura→snapshot→escritura).
  useEffect(() => {
    if (!mounted || !uid) return;

    prevIdsRef.current = new Set();
    primerSnapshotRef.current = true;
    mutacionesLocalesRef.current = false;
    const claveMigracion = `epikas-carrito-migrado:${uid}`;
    let migracionPendiente = localStorage.getItem(claveMigracion) !== "1";

    const itemsRef = collection(db, CARRITO_COLECCION, uid, "items");
    const unsubscribe = onSnapshot(
      itemsRef,
      (snap) => {
        const remotos: CartItem[] = snap.docs
          .map((d) => {
            const data = d.data() as Record<string, unknown>;
            const producto = data.producto as Producto | undefined;
            // Documentos heredados sin snapshot del producto no se pueden
            // renderizar; se ignoran en vez de romper el carrito.
            if (!producto || typeof producto !== "object" || !producto.id) return null;
            return {
              producto,
              cantidad: Number(data.cantidad ?? 1),
              agregadoEn: Number(data.agregadoEn ?? Date.now()),
            };
          })
          .filter((item): item is CartItem => item !== null);

        const esPrimerSnapshot = primerSnapshotRef.current;
        primerSnapshotRef.current = false;

        if (esPrimerSnapshot && (migracionPendiente || mutacionesLocalesRef.current)) {
          // Unir lo que el usuario ya tenía en memoria/local con lo remoto.
          // Si hay ítems locales nuevos, no actualizamos la firma para que el
          // efecto de escritura los persista.
          const mapa = new Map(remotos.map((i) => [i.producto.id, i]));
          for (const local of stateRef.current.items) {
            if (!mapa.has(local.producto.id)) mapa.set(local.producto.id, local);
          }
          const fusionados = [...mapa.values()];
          migracionPendiente = false;
          if (fusionados.length === remotos.length) {
            ultimaCargaRemotaRef.current = firmaItems(remotos);
            dispatch({ type: "LOAD_CART", items: remotos });
          } else {
            dispatch({ type: "LOAD_CART", items: fusionados });
          }
          return;
        }

        ultimaCargaRemotaRef.current = firmaItems(remotos);
        dispatch({ type: "LOAD_CART", items: remotos });
      },
      (error) => {
        console.warn("No se pudo escuchar el carrito en Firestore:", error.code);
      },
    );

    return () => unsubscribe();
  }, [uid, mounted]);

  // Persistir cambios locales en carrito/{uid}/items.
  useEffect(() => {
    if (!uid || !mounted) return;

    // Eco del propio snapshot: no reescribir.
    if (firmaItems(state.items) === ultimaCargaRemotaRef.current) return;

    const currentIds = new Set(state.items.map((i) => i.producto.id));

    try {
      const batch = writeBatch(db);
      for (const item of state.items) {
        batch.set(
          doc(db, CARRITO_COLECCION, uid, "items", item.producto.id),
          {
            producto: limpiarParaFirestore(item.producto),
            cantidad: item.cantidad,
            agregadoEn: item.agregadoEn,
            actualizadoEn: serverTimestamp(),
          },
          { merge: true },
        );
      }
      for (const id of prevIdsRef.current) {
        if (!currentIds.has(id)) {
          batch.delete(doc(db, CARRITO_COLECCION, uid, "items", id));
        }
      }
      prevIdsRef.current = currentIds;

      void batch
        .commit()
        .then(() => {
          try {
            localStorage.setItem(`epikas-carrito-migrado:${uid}`, "1");
            // El carrito ya vive en Firestore: no dejar una copia de invitado
            // que pudiera volver a mezclarse al recargar.
            localStorage.removeItem(STORAGE_KEY);
          } catch {
            // ignore
          }
        })
        .catch((error) => {
          console.warn("No se pudo guardar el carrito en Firestore:", error);
        });
    } catch (error) {
      // Nunca dejar que un fallo de Firestore rompa la interfaz.
      console.warn("No se pudo preparar el guardado del carrito:", error);
    }
  }, [uid, state.items, mounted]);

  // Invitados: el carrito vive en localStorage.
  useEffect(() => {
    if (!mounted || uid) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items));
    } catch {
      // ignore
    }
  }, [state.items, uid, mounted]);

  // "Guardados para después" es local y se conserva con o sin sesión.
  useEffect(() => {
    if (!mounted) return;
    try {
      localStorage.setItem(STORAGE_SAVED, JSON.stringify(state.saved));
    } catch {
      // ignore
    }
  }, [state.saved, mounted]);

  const addItem = useCallback((producto: Producto) => {
    mutacionesLocalesRef.current = true;
    dispatch({ type: "ADD_ITEM", producto });
  }, []);

  const removeItem = useCallback((productoId: string) => {
    mutacionesLocalesRef.current = true;
    dispatch({ type: "REMOVE_ITEM", productoId });
  }, []);

  const updateQuantity = useCallback((productoId: string, cantidad: number) => {
    mutacionesLocalesRef.current = true;
    dispatch({ type: "UPDATE_QUANTITY", productoId, cantidad });
  }, []);

  const moveToSaved = useCallback((productoId: string) => {
    dispatch({ type: "MOVE_TO_SAVED", productoId });
  }, []);

  const moveToCart = useCallback((productoId: string) => {
    mutacionesLocalesRef.current = true;
    dispatch({ type: "MOVE_TO_CART", productoId });
  }, []);

  const deleteSaved = useCallback((productoId: string) => {
    dispatch({ type: "DELETE_SAVED", productoId });
  }, []);

  const clearCart = useCallback(() => {
    mutacionesLocalesRef.current = true;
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

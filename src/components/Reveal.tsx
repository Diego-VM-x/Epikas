import { useEffect, useRef, useState, type ReactNode } from "react";
import { animacionesActivas } from "../lib/animaciones";

interface RevealProps {
  children: ReactNode;
  delay?: number;
  className?: string;
}

/** Margen de seguridad: si el observer no responde, el contenido nunca queda oculto. */
const TIEMPO_SEGURIDAD = 1500;

/** El opt-in explícito del usuario gana aunque el SO pida movimiento reducido. */
function animacionesHabilitadas(): boolean {
  const optIn =
    typeof document !== "undefined" && document.documentElement.dataset.animaciones === "on";
  return optIn || animacionesActivas();
}

export default function Reveal({ children, delay = 0, className = "" }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const visibleRef = useRef(false);
  const [animaciones, setAnimaciones] = useState(animacionesHabilitadas);

  // El control del footer avisa sin recargar: el observer se (re)configura al instante.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const alCambiar = () => setAnimaciones(animacionesHabilitadas());
    window.addEventListener("epikas:animaciones", alCambiar);
    return () => window.removeEventListener("epikas:animaciones", alCambiar);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const mq =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;

    let temporizador: number | undefined;

    const cancelarSeguridad = () => {
      if (temporizador !== undefined) {
        window.clearTimeout(temporizador);
        temporizador = undefined;
      }
    };

    const mostrar = () => {
      cancelarSeguridad();
      visibleRef.current = true;
      setVisible(true);
    };

    // Sin animación (o sin IntersectionObserver): se muestra de inmediato.
    if (!animaciones || visibleRef.current || typeof IntersectionObserver === "undefined") {
      mostrar();
      return;
    }

    // Ya pintado dentro del viewport: revelar en el primer frame, sin esperar al observer.
    // El guarde de dimensiones evita falsos positivos en entornos sin layout (jsdom).
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0 && rect.top < window.innerHeight && rect.bottom > 0) {
      mostrar();
      return;
    }

    let io: IntersectionObserver;
    try {
      io = new IntersectionObserver(
        ([entry]) => {
          // El observer respondió (aunque sea "no intersecta"): funciona, fuera respaldo.
          cancelarSeguridad();
          if (entry.isIntersecting) {
            mostrar();
            io.unobserve(el);
            io.disconnect();
          }
        },
        { threshold: 0.05, rootMargin: "0px 0px -40px 0px" },
      );
      io.observe(el);
    } catch {
      mostrar();
      return;
    }

    // Si el observer nunca notifica (fallo de implementación), el contenido aparece igual.
    temporizador = window.setTimeout(mostrar, TIEMPO_SEGURIDAD);

    // Si el usuario activa "reducir movimiento" mientras la página está abierta.
    const alCambiar = (evento: MediaQueryListEvent) => {
      if (evento.matches) {
        mostrar();
        io.disconnect();
      }
    };
    mq?.addEventListener?.("change", alCambiar);

    return () => {
      mq?.removeEventListener?.("change", alCambiar);
      cancelarSeguridad();
      io.unobserve(el);
      io.disconnect();
    };
  }, [animaciones]);

  return (
    <div
      ref={ref}
      className={`revelar ${visible ? "visible" : ""} ${className}`}
      style={{ transitionDelay: visible ? `${delay}ms` : undefined }}
    >
      {children}
    </div>
  );
}

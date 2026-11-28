import { useEffect, useRef, useState, type ReactNode } from "react";

interface RevealProps {
  children: ReactNode;
  delay?: number;
  className?: string;
}

export default function Reveal({ children, delay = 0, className = "" }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const mq =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;

    const mostrar = () => setVisible(true);

    // Sin animación (o sin IntersectionObserver): se muestra de inmediato.
    if (mq?.matches || typeof IntersectionObserver === "undefined") {
      mostrar();
      return;
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          mostrar();
          io.unobserve(el);
          io.disconnect();
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -40px 0px" },
    );
    io.observe(el);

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
      io.unobserve(el);
      io.disconnect();
    };
  }, []);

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

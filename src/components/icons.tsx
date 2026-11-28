interface IconProps {
  className?: string;
}

const base = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  viewBox: "0 0 24 24",
};

export function IconoLogo({ className = "" }: IconProps) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none">
      <circle cx="24" cy="24" r="21" stroke="currentColor" strokeWidth="1.6" />
      <circle
        cx="24"
        cy="24"
        r="16.5"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeOpacity="0.55"
      />
      <path
        d="M24 11v26M16.5 19.5h15"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path d="M24 2.8l1.7 3.4L24 7.4l-1.7-1.2L24 2.8Z" fill="currentColor" />
      <path d="M24 40.6l1.7 3.4-1.7 1.2-1.7-1.2 1.7-3.4Z" fill="currentColor" opacity="0" />
      <path d="M3.4 24l2.2-1.2 1.2 1.2-1.2 1.2L3.4 24Z" fill="currentColor" />
      <path d="M41.4 24l2.2-1.2 1.2 1.2-1.2 1.2-2.2-1.2Z" fill="currentColor" opacity="0" />
      <path d="M40.2 22.8l1.2 1.2-1.2 1.2-1.2-1.2 1.2-1.2Z" fill="currentColor" />
      <path d="M7.8 22.8l1.2 1.2-1.2 1.2-1.2-1.2 1.2-1.2Z" fill="currentColor" opacity="0" />
    </svg>
  );
}

export function IconoCruz({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M12 3v18M6.8 8.6h10.4" />
      <path d="M12 3l1 1.6-1 1.4-1-1.4L12 3Z" fill="currentColor" stroke="none" opacity="0.7" />
    </svg>
  );
}

export function IconoRosario({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="5.2" r="1.15" />
      <circle cx="6.6" cy="7.4" r="1.15" />
      <circle cx="4.5" cy="12.8" r="1.15" />
      <circle cx="6.6" cy="18.2" r="1.15" />
      <circle cx="17.4" cy="7.4" r="1.15" />
      <circle cx="19.5" cy="12.8" r="1.15" />
      <circle cx="17.4" cy="18.2" r="1.15" />
      <circle cx="12" cy="20.4" r="1.15" />
      <circle cx="12" cy="12.8" r="2.1" />
    </svg>
  );
}

export function IconoCollar({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M4 3.5c1.6 5.6 4.4 8.6 8 8.6s6.4-3 8-8.6" />
      <circle cx="12" cy="16.4" r="3.1" />
      <path d="M12 14.9v3M10.5 16.4h3" />
    </svg>
  );
}

export function IconoAnillo({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="14.5" r="6" />
      <path d="M12 2.6l2.7 3.1L12 8.8 9.3 5.7 12 2.6Z" />
    </svg>
  );
}

export function IconoPulsera({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="12" r="7.2" strokeDasharray="3.4 2.6" />
      <path d="M12 16.8v4.4M10 19h4" />
    </svg>
  );
}

export function IconoMedalla({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M9.2 3.4h5.6l-1.3 3h-3l-1.3-3Z" />
      <circle cx="12" cy="13.6" r="6.6" />
      <circle cx="12" cy="13.6" r="4" strokeOpacity="0.6" />
      <path d="M12 11.6v4M10 13.6h4" strokeWidth="1.3" />
    </svg>
  );
}

export function IconoLlave({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <circle cx="8" cy="8.5" r="4.2" />
      <circle cx="8" cy="8.5" r="1.4" strokeOpacity="0.6" />
      <path d="M11.2 11.4L20 20.2M16.6 16.8l2.3-2.3M14 14.2l1.8-1.8" />
    </svg>
  );
}

export function IconoBuscar({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4.5 4.5" />
    </svg>
  );
}

export function IconoCerrar({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export function IconoEditar({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M4 20l.9-3.8L16.6 4.5a1.9 1.9 0 0 1 2.7 0l.2.2a1.9 1.9 0 0 1 0 2.7L7.8 19.1 4 20Z" />
      <path d="M14.8 6.3l2.9 2.9" />
    </svg>
  );
}

export function IconoBorrar({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M4.5 6.5h15M9.5 6.5V4.8c0-.7.6-1.3 1.3-1.3h2.4c.7 0 1.3.6 1.3 1.3v1.7" />
      <path d="M6.5 6.5l.8 12.2c.05.9.8 1.6 1.7 1.6h6c.9 0 1.65-.7 1.7-1.6l.8-12.2" />
      <path d="M10.2 10.5v6M13.8 10.5v6" />
    </svg>
  );
}

export function IconoFlecha({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M4 12h15M14 6.5l5.5 5.5-5.5 5.5" />
    </svg>
  );
}

export function IconoMas({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function IconoMenos({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M5 12h14" />
    </svg>
  );
}

export function IconoDestello({ className = "" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor">
      <path d="M12 2.5l2.1 7.4 7.4 2.1-7.4 2.1L12 21.5l-2.1-7.4-7.4-2.1 7.4-2.1L12 2.5Z" />
    </svg>
  );
}

export function IconoRombo({ className = "" }: IconProps) {
  return (
    <svg viewBox="0 0 12 12" className={className} fill="currentColor">
      <path d="M6 0l6 6-6 6-6-6 6-6Z" />
    </svg>
  );
}

export function IconoWhatsApp({ className = "" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className}>
      <path
        d="M20.5 11.5a8.5 8.5 0 0 1-12.35 7.55L3.4 20.6l1.6-4.55A8.5 8.5 0 1 1 20.5 11.5Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M9 8.3c-.5 3.1 3.7 7.3 6.8 6.8l.7-1.8-2.3-1-.9.9a5.6 5.6 0 0 1-2.4-2.4l.9-.9-1-2.3L9 8.3Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function IconoCorreo({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
      <path d="M4.5 7.5l7.5 5.5 7.5-5.5" />
    </svg>
  );
}

export function IconoInstagram({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <rect x="4" y="4" width="16" height="16" rx="4.5" />
      <circle cx="12" cy="12" r="3.6" />
      <circle cx="16.8" cy="7.2" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconoReloj({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7v5.2l3.4 2" />
    </svg>
  );
}

export function IconoGema({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M7 3.5h10l4 5.5-9 11.5L3 9l4-5.5Z" />
      <path d="M3 9h18M9.5 9L12 20.5 14.5 9M7 3.5L9.5 9 12 3.5 14.5 9 17 3.5" strokeOpacity="0.7" />
    </svg>
  );
}

export function IconoBendicion({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="12" r="5.5" />
      <path d="M12 9v6M9.5 11.5h5" />
      <path
        d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.2 5.2l1.6 1.6M17.2 17.2l1.6 1.6M18.8 5.2l-1.6 1.6M6.8 17.2l-1.6 1.6"
        strokeOpacity="0.8"
      />
    </svg>
  );
}

export function IconoCaja({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M4 8.5h16V20a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V8.5Z" />
      <path d="M3 5.5h18v3H3zM12 5.5V21" />
      <path d="M12 5.5C10 5.5 8.2 4.6 8.2 3.4 8.2 2.5 9 2 9.8 2c1.4 0 2.2 1.6 2.2 3.5Zm0 0c2 0 3.8-.9 3.8-2.1C15.8 2.5 15 2 14.2 2 12.8 2 12 3.6 12 5.5Z" />
    </svg>
  );
}

export function IconoSubir({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M12 15V4M7 8.5L12 3.5l5 5" />
      <path d="M4.5 15.5v3a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3" />
    </svg>
  );
}

export function IconoCheck({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M4.5 12.5l5 5L19.5 6.5" />
    </svg>
  );
}

export function IconoOjo({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export function IconoOrdenar({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M3 6h18M6 12h12M9 18h6" />
    </svg>
  );
}

export function IconoSol({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
  );
}

export function IconoLuna({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

export function IconoCorazon({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );
}

export function IconoCorazonFill({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className} fill="currentColor">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );
}

export function IconoUsuario({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

export function IconoBolsa({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
      <line x1="3" y1="6" x2="21" y2="6" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </svg>
  );
}

export function IconoGoogle({ className = "" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.11c-.22-.66-.35-1.36-.35-2.11s.13-1.45.35-2.11V7.05H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.95l3.66-2.84z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.05l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  );
}

export function IconoExplorar({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M15.2 8.8l-1.6 4.8-4.8 1.6 1.6-4.8 4.8-1.6Z" />
      <circle cx="12" cy="12" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconoEncargo({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M7 4.5h10a1.5 1.5 0 0 1 1.5 1.5v13a1.5 1.5 0 0 1-1.5 1.5H7a1.5 1.5 0 0 1-1.5-1.5V6A1.5 1.5 0 0 1 7 4.5Z" />
      <path d="M9 4.5V3.2c0-.5.4-.9.9-.9h4.2c.5 0 .9.4.9.9v1.3" />
      <path d="M9 10h6M9 13.5h4" />
      <path d="M16.5 16.2l1 1 2-2.3" />
    </svg>
  );
}

export function IconoEnlace({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M10 13.8a3.6 3.6 0 0 0 5.1 0l2.6-2.6a3.6 3.6 0 0 0-5.1-5.1l-1.5 1.5" />
      <path d="M14 10.2a3.6 3.6 0 0 0-5.1 0l-2.6 2.6a3.6 3.6 0 0 0 5.1 5.1l1.5-1.5" />
    </svg>
  );
}

export function IconoRegalo({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M4 10h16v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19v-9Z" />
      <path d="M3 7.5h18V10H3zM12 7.5V20.5" />
      <path d="M12 7.5C10 7.5 8.4 6.7 8.4 5.6c0-.8.7-1.3 1.5-1.3 1.3 0 2.1 1.5 2.1 3.2Zm0 0c2 0 3.6-.8 3.6-1.9 0-.8-.7-1.3-1.5-1.3-1.3 0-2.1 1.5-2.1 3.2Z" />
    </svg>
  );
}

export function IconoEnviar({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M21 3L10.5 13.5M21 3l-6.7 18-3.8-7.5L3 9.7 21 3Z" />
    </svg>
  );
}

export function IconoMoneda({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M14.6 9.1c-.6-.9-1.5-1.4-2.6-1.4-1.5 0-2.5.8-2.5 2 0 2.9 5.2 1.4 5.2 4.4 0 1.2-1.1 2.1-2.7 2.1-1.2 0-2.2-.5-2.8-1.5" />
      <path d="M12 5.6v1.9M12 16.6v1.8" />
    </svg>
  );
}

export function IconoCorazonOutline({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );
}

export function IconoTrofeo({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M7 4h10v5.5a5 5 0 0 1-10 0V4Z" />
      <path d="M7 5.5H4.5v1.8A3.2 3.2 0 0 0 7.7 10.5M17 5.5h2.5v1.8a3.2 3.2 0 0 1-3.2 3.2" />
      <path d="M12 14.5V18M8.5 21h7M9.7 18h4.6l.6 3H9.1l.6-3Z" />
    </svg>
  );
}

export function IconoCamion({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M2.5 6.5h11v10h-11zM13.5 9.5h3.7l3.3 3.4v3.6h-7z" />
      <circle cx="7" cy="18" r="2" />
      <circle cx="17.5" cy="18" r="2" />
      <path d="M9 18h6.5M20.5 13h-7" />
    </svg>
  );
}

export function IconoEscudo({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M12 2.8l7.5 3v5.6c0 4.6-3 8-7.5 10-4.5-2-7.5-5.4-7.5-10V5.8l7.5-3Z" />
      <path d="M8.8 12l2.2 2.2 4.2-4.5" />
    </svg>
  );
}

export function IconoIglesia({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M12 2v3.2M10.4 3.4h3.2" />
      <path d="M5 21V9l7-4.5L19 9v12H5Z" />
      <path d="M9.5 21v-6a2.5 2.5 0 0 1 5 0v6M5 12h14" />
    </svg>
  );
}

export function IconoCandado({ className = "" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <rect x="5" y="10.5" width="14" height="10" rx="2" />
      <path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7" />
      <circle cx="12" cy="15.3" r="1.1" fill="currentColor" stroke="none" />
      <path d="M12 16.4v1.6" />
    </svg>
  );
}

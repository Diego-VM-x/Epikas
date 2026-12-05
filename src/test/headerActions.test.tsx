import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";

vi.mock("../contexts/CartContext", () => ({
  useCart: () => ({ totalItems: 2 }),
}));
const { toggleMoneda } = vi.hoisted(() => ({ toggleMoneda: vi.fn() }));
vi.mock("../contexts/CurrencyContext", () => ({
  useCurrency: () => ({ moneda: "USD", toggle: toggleMoneda, cargando: false }),
}));
vi.mock("../lib/analytics", () => ({ trackEvent: vi.fn() }));
vi.mock("../lib/firebase", () => ({ auth: { currentUser: null }, db: {} }));

import Header from "../components/Header";
import Sacramentos from "../components/Sacramentos";
import Footer from "../components/Footer";
import { trackEvent } from "../lib/analytics";

afterEach(() => {
  cleanup();
  localStorage.clear();
  document.documentElement.removeAttribute("data-animaciones");
});
beforeEach(() => {
  toggleMoneda.mockClear();
  vi.mocked(trackEvent).mockClear();
});

interface Opciones {
  esAdmin?: boolean;
  user?: { email?: string | null } | null;
}

function renderHeader({ esAdmin = false, user = null }: Opciones = {}) {
  const callbacks = {
    onAdmin: vi.fn(),
    irA: vi.fn(),
    onAuthClick: vi.fn(),
    onLogout: vi.fn(),
    onFavoritosClick: vi.fn(),
    onCarritoClick: vi.fn(),
  };
  render(
    <Header
      user={user}
      esAdmin={esAdmin}
      favoritos={["p-1"]}
      onToggleFavorito={vi.fn()}
      {...callbacks}
    />,
  );
  return callbacks;
}

function abrirMenu() {
  fireEvent.click(screen.getByRole("button", { name: /abrir menú/i }));
  return screen.getByTestId("menu-movil");
}

describe("controles superiores de la cabecera", () => {
  it("coloca la marca a la izquierda, las acciones a la derecha y el carrito siempre visible", () => {
    renderHeader();

    // Una sola fila flexible: nada se desborda hacia la derecha.
    const nav = screen.getByTestId("nav-principal");
    const barra = nav.parentElement!;
    expect(barra.className).toContain("flex");
    expect(barra.className).toContain("max-w-[1240px]");
    expect(barra.className).toContain("2xl:max-w-[1600px]");

    // La marca NO se centra con absolute: queda en la columna izquierda.
    const marca = screen.getByTestId("header-marca");
    expect(marca.parentElement).toBe(barra);
    expect(marca.className).not.toMatch(/(^|\s)absolute(\s|$)/);
    expect(marca.className).not.toContain("left-1/2");
    expect(marca.className).not.toContain("-translate-x-1/2");
    expect(marca.className).toContain("shrink-0");
    expect(within(marca).getByText("Epikas")).not.toBeNull();

    // La navegación va junto a la marca y solo aparece cuando hay sitio.
    expect(nav.className).not.toContain("absolute");
    expect(nav.className).toContain("min-[1600px]:flex");
    expect(nav.className).toContain("items-center");
    expect(nav.className).toContain("min-[1600px]:gap-6");

    // El grupo de acciones no encoge: el carrito nunca queda fuera de pantalla.
    const grupoDerecho = screen.getByTestId("grupo-derecho");
    expect(grupoDerecho.parentElement).toBe(barra);
    expect(grupoDerecho.className).toContain("ml-auto");
    expect(grupoDerecho.className).toContain("shrink-0");
    const carrito = screen.getByTestId("carrito-escritorio");
    expect(carrito.className).toContain("bg-oro-400");
    expect(carrito.className).toContain("text-vino-950");
    expect(carrito.getAttribute("aria-label")).toBe("Carrito de compras");
    expect(grupoDerecho.lastElementChild?.previousElementSibling).toBe(carrito);
  });

  it("usa una sola pastilla para todos los botones de la barra", () => {
    renderHeader();

    const controles = [
      screen.getByRole("button", { name: /buscar en catálogo/i }),
      screen.getByRole("button", { name: /favoritos/i }),
      screen.getByRole("button", { name: /cambiar moneda/i }),
      screen.getByTestId("carrito-escritorio"),
      screen.getByRole("link", { name: /contacta por whatsapp/i }),
    ];

    controles.forEach((controlo) => {
      expect(controlo.className).toContain("rounded-full");
      expect(controlo.className).toContain("border");
      expect(controlo.className).toContain("min-h-11");
    });

    // Los botones con texto comparten además la misma escala tipográfica.
    [
      screen.getByRole("button", { name: /cambiar moneda/i }),
      screen.getByTestId("carrito-escritorio"),
      screen.getByRole("link", { name: /contacta por whatsapp/i }),
    ].forEach((controlo) => {
      expect(controlo.className).toContain("uppercase");
      expect(controlo.className).toContain("tracking-[0.14em]");
    });

    // El carrito y WhatsApp cambian de color, no de forma.
    expect(screen.getByTestId("carrito-escritorio").className).toContain("rounded-full");
    expect(screen.getByRole("link", { name: /contacta por whatsapp/i }).className).toContain(
      "rounded-full",
    );
  });

  it("usa tipografía más grande y una barra más baja", () => {
    renderHeader();

    const nav = screen.getByTestId("nav-principal");
    const barra = nav.parentElement!;

    // Logotipo y wordmark con presencia, sin empujar las acciones fuera de pantalla.
    const logo = screen.getByTestId("header-logo");
    expect(logo.className).toContain("h-12");
    expect(logo.className).toContain("2xl:h-20");
    const wordmark = within(screen.getByTestId("header-marca")).getByText("Epikas");
    expect(wordmark.className).toContain("text-xl");
    expect(wordmark.className).toContain("lg:text-2xl");

    // Todas las etiquetas de la barra comparten la misma escala compacta.
    const enlaces = within(nav).getAllByRole("button");
    enlaces.forEach((enlace) => expect(enlace.className).toContain("text-[11px]"));
    expect(screen.getByRole("button", { name: /cambiar moneda/i }).className).toContain(
      "text-[11px]",
    );
    expect(screen.getByTestId("carrito-escritorio").className).toContain("text-[11px]");

    // Menos altura y menos padding vertical en la barra fija.
    expect(barra.className).toContain("h-16");
    expect(barra.className).toContain("sm:h-20");
    expect(barra.className).toContain("lg:h-[5.5rem]");
    expect(barra.className).not.toContain("h-20 sm:h-24");
    expect(barra.className).not.toContain("lg:h-28");
    expect(screen.getByTestId("header-marca").className).toContain("py-1");
  });

  it("centra el texto de los enlaces de navegación con espacio cómodo", () => {
    renderHeader();
    const nav = screen.getByTestId("nav-principal");
    const enlaces = within(nav).getAllByRole("button");

    expect(enlaces.map((enlace) => enlace.textContent?.trim())).toEqual([
      "Colecciones",
      "Sobre Epikas",
      "Pedidos personalizados",
    ]);
    enlaces.forEach((enlace) => {
      expect(enlace.className).toContain("text-center");
      expect(enlace.className).toContain("px-1");
    });
  });

  it("muestra etiquetas visibles en los controles de icono", () => {
    renderHeader();
    expect(screen.getByRole("button", { name: /favoritos/i })).not.toBeNull();
    expect(screen.getByRole("button", { name: /carrito/i })).not.toBeNull();
    expect(screen.getByRole("button", { name: /ingresar|mi cuenta/i })).not.toBeNull();
  });

  it("usa el logo nuevo en la cabecera", () => {
    renderHeader();
    const logo = screen.getByTestId("header-logo") as HTMLImageElement;
    expect(logo.getAttribute("src")).toContain("logo-nuevo");
  });

  it("muestra el acceso de administración de forma clara", () => {
    renderHeader({ esAdmin: true });
    expect(screen.getByRole("button", { name: /panel de administración/i })).not.toBeNull();
  });

  it("destaca el botón verde de WhatsApp y el logo", () => {
    renderHeader();
    const whatsapp = screen.getByRole("link", { name: /contacta por whatsapp/i });
    expect(whatsapp.className).toContain("bg-emerald-700");
    expect(whatsapp.className).not.toContain("bg-emerald-600");
    const logo = screen.getByTestId("header-logo") as HTMLImageElement;
    expect(logo.className).toContain("drop-shadow");
    expect(logo.className).toContain("h-12");
  });

  it("oculta las acciones secundarias de la barra en móvil (<lg)", () => {
    renderHeader();
    const acciones = screen.getByTestId("acciones-escritorio");
    expect(acciones.className).toContain("hidden");
    expect(acciones.className).toContain("lg:flex");

    const whatsapp = screen.getByRole("link", { name: /contacta por whatsapp/i });
    expect(whatsapp.className).toContain("bg-emerald-700");
    expect(whatsapp.className).not.toContain("bg-emerald-600");
    expect(whatsapp.className).not.toContain("hidden");
    expect(screen.getByRole("button", { name: /abrir menú/i }).className).toContain(
      "min-[1600px]:hidden",
    );
  });

  it("mueve búsqueda, favoritos y carrito al menú móvil, sin conversión de moneda", () => {
    renderHeader();
    const menu = abrirMenu();

    expect(within(menu).getByRole("button", { name: /^buscar$/i })).not.toBeNull();
    expect(within(menu).getByRole("button", { name: /^favoritos/i })).not.toBeNull();
    expect(within(menu).getByRole("button", { name: /^carrito/i })).not.toBeNull();
    expect(within(menu).queryByRole("button", { name: /^moneda/i })).toBeNull();
    expect(menu.textContent).not.toMatch(/\bmoneda\b/i);

    // Un único acceso a WhatsApp (el circular de la barra), sin duplicados.
    const enlaces = screen.getAllByRole("link", { name: /contacta por whatsapp/i });
    expect(enlaces).toHaveLength(1);
    expect(enlaces[0].className).toContain("bg-emerald-700");
    expect(enlaces[0].className).not.toContain("bg-emerald-600");
  });

  it("oculta el panel de administración a usuarios normales", () => {
    renderHeader();
    expect(screen.queryByRole("button", { name: /panel de administración/i })).toBeNull();
  });

  it("usa los nuevos nombres de navegación y elimina Nuestra Fe", () => {
    renderHeader();
    expect(screen.getAllByRole("button", { name: "Sobre Epikas" }).length).toBeGreaterThan(0);
    expect(
      screen.getAllByRole("button", { name: "Pedidos personalizados" }).length,
    ).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: "El Atelier" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Nuestra Fe" })).toBeNull();
  });

  it("elimina la franja superior y lleva la moneda junto a WhatsApp", () => {
    renderHeader();
    expect(screen.queryByText(/bendecida en el taller/i)).toBeNull();
    expect(screen.queryByText(/\+58 424 530 7377/)).toBeNull();
    expect(screen.getByRole("button", { name: /cambiar moneda/i })).not.toBeNull();
    expect(screen.getByRole("link", { name: /contacta por whatsapp/i })).not.toBeNull();
  });

  it("usa copy honesto en la marca y en el enlace del asesor", () => {
    renderHeader();
    const menu = abrirMenu();
    expect(menu.textContent).toContain("Bisutería artesanal");
    expect(menu.textContent).not.toMatch(/tu fe, hecha joya/i);
    expect(menu.textContent).not.toMatch(/asesor sacro/i);

    const whatsapp = screen.getByRole("link", { name: /contacta por whatsapp/i });
    const mensaje = decodeURIComponent(whatsapp.getAttribute("href") ?? "");
    expect(mensaje).toMatch(/asesor/i);
    expect(mensaje).not.toMatch(/asesor sacro|sacro|🙏/i);
    fireEvent.click(whatsapp);
    expect(trackEvent).toHaveBeenCalledWith("Asesor");
  });

  it("muestra un logo grande sin el subtítulo dorado", () => {
    renderHeader();
    const logo = screen.getByTestId("header-logo") as HTMLImageElement;
    expect(logo.className).toContain("h-12");
    expect(screen.queryByText(/atelier sacro/i)).toBeNull();
    expect(screen.getByText("Epikas")).not.toBeNull();
  });

  it("no usa emoji en la moneda ni en WhatsApp", () => {
    renderHeader();
    expect(screen.queryByText("🌎")).toBeNull();
    const moneda = screen.getByRole("button", { name: /cambiar moneda/i });
    expect(moneda.querySelector("svg")).not.toBeNull();
    const whatsapp = screen.getByRole("link", { name: /contacta por whatsapp/i });
    expect(whatsapp.querySelector("svg")).not.toBeNull();
  });

  it("muestra el escudo y el wordmark EPIKAS en móvil", () => {
    renderHeader();
    const marca = screen.getByRole("button", { name: /epikas, ir al inicio/i });
    const wordmark = within(marca).getByText("Epikas");

    // El wordmark no está oculto tras un breakpoint (antes era lg:inline).
    expect(wordmark.className).not.toMatch(/(^|\s)hidden(\s|$)/);
    expect(within(marca).getByTestId("header-logo")).not.toBeNull();
    expect(marca.className).toContain("min-h-11");
  });

  it("incluye todas las acciones y enlaces en el menú móvil", () => {
    renderHeader();
    const menu = abrirMenu();
    const etiquetas = [
      "Colecciones",
      "Sobre Epikas",
      "Pedidos personalizados",
      "Buscar",
      "Favoritos",
      "Carrito",
      "Ingresar",
    ];
    etiquetas.forEach((etiqueta) => {
      expect(
        within(menu).getByRole("button", { name: new RegExp(`^${etiqueta}`, "i") }),
        `falta la fila "${etiqueta}" en el menú móvil`,
      ).not.toBeNull();
    });
    expect(within(menu).queryByRole("button", { name: /panel de administración/i })).toBeNull();
  });

  it("muestra Mi cuenta y Cerrar sesión en el menú móvil del usuario", () => {
    renderHeader({ user: { email: "ana@epikas.com" } });
    const menu = abrirMenu();
    expect(within(menu).getByRole("button", { name: /^mi cuenta$/i })).not.toBeNull();
    expect(within(menu).getByRole("button", { name: /^cerrar sesión$/i })).not.toBeNull();
    expect(within(menu).queryByRole("button", { name: /^ingresar$/i })).toBeNull();
  });

  it("muestra Panel de administración en el menú móvil solo para admins", () => {
    renderHeader({ esAdmin: true });
    const menu = abrirMenu();
    expect(within(menu).getByRole("button", { name: /^panel de administración$/i })).not.toBeNull();
  });

  it("garantiza objetivos táctiles de al menos 44px en móvil", () => {
    renderHeader();
    const marca = screen.getByRole("button", { name: /epikas, ir al inicio/i });
    expect(marca.className).toContain("min-h-11");

    const whatsapp = screen.getByRole("link", { name: /contacta por whatsapp/i });
    expect(whatsapp.className).toContain("h-11");
    expect(whatsapp.className).toContain("w-11");

    const hamburguesa = screen.getByRole("button", { name: /abrir menú/i });
    expect(hamburguesa.className).toContain("h-11");
    expect(hamburguesa.className).toContain("w-11");

    const menu = abrirMenu();
    const filas = within(menu).getAllByRole("button");
    expect(filas.length).toBeGreaterThanOrEqual(8);
    filas.forEach((fila) => {
      expect(fila.className).toContain("min-h-12");
      expect(fila.querySelector("span[aria-hidden='true']")?.className).toContain("h-11");
    });
  });

  it("no duplica nombres accesibles en el menú móvil", () => {
    renderHeader();
    const menu = abrirMenu();
    const nombres = within(menu)
      .getAllByRole("button")
      .map((boton) => boton.getAttribute("aria-label") ?? boton.textContent?.trim() ?? "");
    expect(new Set(nombres).size).toBe(nombres.length);
    expect(screen.getAllByRole("link", { name: /contacta por whatsapp/i })).toHaveLength(1);
  });

  it("cierra el menú después de ejecutar cada acción", () => {
    const casos: Array<{ etiqueta: RegExp; accion: keyof ReturnType<typeof renderHeader> }> = [
      { etiqueta: /^buscar$/i, accion: "irA" },
      { etiqueta: /^favoritos/i, accion: "onFavoritosClick" },
      { etiqueta: /^carrito/i, accion: "onCarritoClick" },
      { etiqueta: /^ingresar$/i, accion: "onAuthClick" },
      { etiqueta: /^colecciones$/i, accion: "irA" },
      { etiqueta: /^panel de administración$/i, accion: "onAdmin" },
    ];

    casos.forEach(({ etiqueta, accion }) => {
      cleanup();
      const callbacks = renderHeader({ esAdmin: true });
      const menu = abrirMenu();
      fireEvent.click(within(menu).getByRole("button", { name: etiqueta }));

      expect(screen.queryByTestId("menu-movil")).toBeNull();
      if (accion === "irA") {
        expect(callbacks.irA).toHaveBeenCalledTimes(1);
      } else if (accion === "onAuthClick") {
        expect(callbacks.onAuthClick).toHaveBeenCalledTimes(1);
      } else if (accion === "onAdmin") {
        expect(callbacks.onAdmin).toHaveBeenCalledTimes(1);
      } else if (accion === "onFavoritosClick") {
        expect(callbacks.onFavoritosClick).toHaveBeenCalledTimes(1);
      } else {
        expect(callbacks.onCarritoClick).toHaveBeenCalledTimes(1);
      }
    });

    // La conversión de moneda vive solo en la barra de escritorio.
    cleanup();
    renderHeader();
    const menu = abrirMenu();
    expect(within(menu).queryByRole("button", { name: /^moneda/i })).toBeNull();
    expect(toggleMoneda).not.toHaveBeenCalled();
  });

  it("Mi cuenta abre la cuenta y no añade favoritos", () => {
    const callbacks = renderHeader({ user: { email: "ana@epikas.com" } });
    const menu = abrirMenu();
    fireEvent.click(within(menu).getByRole("button", { name: /^mi cuenta$/i }));

    expect(callbacks.onAuthClick).toHaveBeenCalledTimes(1);
    expect(callbacks.onFavoritosClick).not.toHaveBeenCalled();
    expect(screen.queryByTestId("menu-movil")).toBeNull();
  });

  it("bloquea el scroll del body mientras el menú está abierto", () => {
    renderHeader();
    expect(document.body.style.overflow).toBe("");
    abrirMenu();
    expect(document.body.style.overflow).toBe("hidden");

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByTestId("menu-movil")).toBeNull();
    expect(document.body.style.overflow).toBe("");
  });

  it("ofrece el control de animaciones en la cabecera y en el menú móvil", () => {
    localStorage.setItem("epikas_animaciones", "off");
    renderHeader();

    const cabecera = screen.getByRole("button", { name: "Animaciones (cabecera)" });
    expect(cabecera.getAttribute("aria-pressed")).toBe("false");
    expect(cabecera.querySelector("svg")).not.toBeNull();
    expect(cabecera.className).toContain("min-h-11");
    expect(cabecera.title).toContain(
      "Activa/desactiva animaciones incluso si el sistema pide reducir movimiento",
    );

    fireEvent.click(cabecera);
    expect(localStorage.getItem("epikas_animaciones")).toBe("on");
    expect(cabecera.getAttribute("aria-pressed")).toBe("true");

    const fila = within(abrirMenu()).getByRole("button", { name: /^animaciones/i });
    expect(fila.className).toContain("min-h-12");
    fireEvent.click(fila);
    expect(localStorage.getItem("epikas_animaciones")).toBe("off");
    expect(cabecera.getAttribute("aria-pressed")).toBe("false");
  });
});

describe("accesibilidad (Lighthouse)", () => {
  it("el nombre accesible del botón de moneda incluye el texto visible", () => {
    renderHeader();
    const boton = screen.getByRole("button", { name: /cambiar moneda/i });
    const visible = boton.textContent?.trim() ?? "";

    expect(visible).toBe("USD $");
    expect(boton.getAttribute("aria-label")).toContain(visible);
    expect(boton.getAttribute("aria-label")).toMatch(/cambiar moneda/i);
  });

  it("ningún CTA de WhatsApp de los componentes propios usa bg-emerald-600", () => {
    const archivos = [
      "src/components/Header.tsx",
      "src/components/Catalogo.tsx",
      "src/components/Sacramentos.tsx",
      "src/components/Footer.tsx",
      "src/components/ColeccionesHistorias.tsx",
      "src/components/Colecciones.tsx",
    ];

    for (const archivo of archivos) {
      const fuente = readFileSync(archivo, "utf8");
      expect(fuente, `${archivo} no debe usar bg-emerald-600`).not.toContain("bg-emerald-600");
    }
  });

  it("los CTAs de Sacramentos usan el verde oscuro accesible", () => {
    render(<Sacramentos />);

    const ctas = [
      screen.getByRole("link", { name: /hablar con un diseñador/i }),
      screen.getByRole("button", { name: /enviar solicitud/i }),
    ];
    ctas.forEach((cta) => {
      expect(cta.className).toContain("bg-emerald-700");
      expect(cta.className).not.toContain("bg-emerald-600");
    });
  });

  it("el pie usa encabezados jerárquicos sin saltos", () => {
    render(<Footer esAdmin={false} onCategoria={vi.fn()} onAdmin={vi.fn()} />);

    expect(screen.getByRole("heading", { level: 3, name: "Materiales honestos" })).not.toBeNull();
    expect(screen.queryByRole("heading", { level: 5 })).toBeNull();
    expect(screen.queryByRole("heading", { level: 6 })).toBeNull();
  });
});

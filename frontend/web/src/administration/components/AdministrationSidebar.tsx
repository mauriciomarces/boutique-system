import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import usePermissions from "../../auth/hooks/usePermissions";

type AdministrationSidebarProps = {
  sidebarOpen: boolean;
  onClose: () => void;
};

type NavItem = {
  label: string;
  path: string;
  /** Permiso requerido para mostrar la opción. Sin valor: visible para cualquier sesión. */
  permission?: string;
  allowedRoles?: string[];
};

type NavGroup = {
  title: string;
  items: NavItem[];
};

const navGroups: NavGroup[] = [
  {
    title: "Inicio",
    items: [
      { label: "Panel principal", path: "/panel" },
    ],
  },
  {
    title: "Usuarios y acceso",
    items: [
      { label: "Usuarios activos", path: "/administracion/usuarios", permission: "USUARIOS_LEER" },
      { label: "Usuarios inactivos", path: "/administracion/usuarios-inactivos", permission: "USUARIOS_LEER" },
      { label: "Roles", path: "/administracion/roles", permission: "ROLES_LEER" },
      { label: "Permisos", path: "/administracion/permisos", permission: "PERMISOS_LEER" },
      { label: "Clientes", path: "/administracion/clientes", permission: "CLIENTES_LEER" },
    ],
  },
  {
    title: "Otros microservicios",
    items: [
      { label: "Productos", path: "/administracion/productos", permission: "PRODUCTOS_LEER" },
      { label: "Categorías", path: "/administracion/categorias", permission: "PRODUCTOS_LEER" },
      { label: "Inventario", path: "/administracion/inventario", permission: "INVENTARIO_LEER" },
      { label: "Compras", path: "/administracion/compras", permission: "INVENTARIO_LEER" },
      { label: "Ventas", path: "/administracion/ventas", permission: "VENTAS_LEER" },
      { label: "Notificaciones", path: "/administracion/notificaciones", permission: "NOTIFICACIONES_LEER" },
      {
        label: "Reportes",
        path: "/administracion/reportes",
        permission: "VENTAS_LEER",
        allowedRoles: ["ADMIN", "SUPERVISOR"],
      },
    ],
  },
  {
    title: "Análisis e IA",
    items: [
      { label: "Entrenamiento", path: "/analisis/entrenamiento", permission: "USUARIOS_LEER" },
      { label: "Detección", path: "/analisis/deteccion", permission: "USUARIOS_LEER" },
    ],
  },
];

const navGlyph: Record<string, string> = {
  "Panel principal": "IN",
  "Usuarios activos": "UA",
  "Usuarios inactivos": "UI",
  "Roles": "RO",
  "Permisos": "PE",
  "Clientes": "CL",
  "Productos": "PR",
  "Categorías": "CA",
  "Inventario": "IN",
  "Compras": "CO",
  "Ventas": "VE",
  "Notificaciones": "NO",
  "Reportes": "RE",
  "Entrenamiento": "EN",
  "Detección": "DE",
};

function AdministrationSidebar({
  sidebarOpen,
  onClose,
}: AdministrationSidebarProps) {
  const location = useLocation();
  const { loaded, can, hasRole } = usePermissions();

  useEffect(() => {
    if (!sidebarOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose, sidebarOpen]);

  const navButton = (item: NavItem) => {
    const active =
      location.pathname === item.path ||
      location.pathname.startsWith(`${item.path}/`);

    return (
      <Link
        key={item.path}
        onClick={onClose}
        to={item.path}
        aria-current={active ? "page" : undefined}
        className={`flex w-full justify-between rounded-xl px-4 py-3 text-left text-sm font-medium transition ${
          active
            ? "bg-[var(--brand-soft)] text-[var(--brand)]"
            : "theme-text-soft hover:bg-[var(--bg-secondary)]"
        }`}
      >
        <span className="flex items-center gap-3">
          <span
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-[9px] font-bold tracking-[0.08em] ${
              active
                ? "border-[var(--brand)]/20 bg-[var(--brand)] text-white"
                : "theme-border theme-text-muted"
            }`}
          >
            {navGlyph[item.label] ?? "SP"}
          </span>
          <span>{item.label}</span>
        </span>
      </Link>
    );
  };

  const visibleItems = (items: NavItem[]) =>
    !loaded
      ? []
      : items.filter(
          (item) =>
            (!item.permission || can(item.permission)) &&
            (!item.allowedRoles ||
              item.allowedRoles.some((role) => hasRole(role))),
        );

  return (
    <>
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Cerrar menú"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
        />
      )}

      <aside
        id="administration-sidebar"
        aria-label="Navegación de administración"
        className={`${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } fixed inset-y-0 left-0 z-50 w-72 overflow-y-auto overscroll-contain border-r theme-border bg-[var(--bg)] p-4 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl transition-transform duration-300 lg:sticky lg:left-0 lg:top-0 lg:z-auto lg:block lg:h-screen lg:max-h-screen lg:w-64 lg:shrink-0 lg:translate-x-0 lg:overflow-hidden lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none`}
      >
        <div className="glass soft-shadow min-h-full overflow-y-auto overscroll-contain rounded-2xl p-4 pb-8 lg:h-full lg:min-h-0 lg:rounded-none">
          <Link
            to="/panel"
            onClick={onClose}
            className="mb-5 flex items-center gap-3 rounded-xl px-3 py-2"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-[13px] bg-[var(--brand)] text-sm font-bold text-white">
              SB
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold tracking-[0.12em] theme-text">
                SPOSABELLA
              </span>
              <span className="mt-0.5 block text-[10px] uppercase tracking-[0.16em] theme-text-muted">
                Gestión comercial
              </span>
            </span>
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar navegación"
            className="mb-3 ml-auto block rounded-lg border theme-border px-3 py-2 text-sm theme-text lg:hidden"
          >
            Cerrar
          </button>
          {navGroups.map((group, index) => {
            const items = visibleItems(group.items);
            if (items.length === 0) return null;

            return (
              <div key={group.title}>
                <p
                  className={`px-4 pb-3 text-[10px] font-semibold uppercase tracking-[0.2em] theme-text-muted ${
                    index > 0 ? "pt-7" : ""
                  }`}
                >
                  {group.title}
                </p>

                <nav className="space-y-1">{items.map(navButton)}</nav>
              </div>
            );
          })}
        </div>
      </aside>
    </>
  );
}

export default AdministrationSidebar;

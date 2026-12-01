import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import PaginationControls from "../../components/PaginationControls";
import usePagination from "../../hooks/usePagination";
import AdministrationLayout from "../../administration/components/AdministrationLayout";
import LogoutButton from "../../auth/components/LogoutButton";
import type {
  Client,
  ClientForm,
} from "../types/clients.types";

import {
  changeClientStatus,
  createClient,
  getClients,
  updateClient,
} from "../services/clientsApi";

import {
  normalizeClientForm,
  validateClientForm,
  type ClientFormErrors,
} from "../utils/clientsValidation";
import usePermissions from "../../auth/hooks/usePermissions";
import { matchesLocalDateRange } from "../../utils/dateFilters";
import { FormField } from "../../components/FormField";
import { formDescriptionIds } from "../../components/formFieldUtils";
import FormActions from "../../components/FormActions";
import useSubmitGuard from "../../hooks/useSubmitGuard";
import useDialogAccessibility from "../../hooks/useDialogAccessibility";

function sanitizeClientName(value: string): string {
  return value
    .replace(/[^\p{L}\s'-]/gu, "")
    .replace(/\s+/g, " ");
}
const EMPTY_FORM: ClientForm = {
  nombre: "",
  apellido_paterno: "",
  apellido_materno: "",
  telefono: "",
  correo: "",
};

function ClientsPage() {
  const { can } = usePermissions();
  const [clients, setClients] = useState<Client[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"TODOS" | "ACTIVO" | "INACTIVO">("ACTIVO");
  const [createdFrom, setCreatedFrom] = useState("");
  const [createdTo, setCreatedTo] = useState("");
  const [loading, setLoading] = useState(true);
  const { run: runSubmit, submitting: saving } = useSubmitGuard();

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [modal, setModal] = useState<
    "create" | "edit" | null
  >(null);

  const [selectedClient, setSelectedClient] =
    useState<Client | null>(null);

  const [form, setForm] =
    useState<ClientForm>(EMPTY_FORM);

  const [fieldErrors, setFieldErrors] =
    useState<ClientFormErrors>({});

  const loadClients = async (term = search) => {
    setLoading(true);
    setError("");

    try {
      const data = await getClients(term);
      setClients(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudieron cargar los clientes.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadClients("");
  }, []);

  const visibleClients = useMemo(() => {
    return clients.filter((client) =>
      (statusFilter === "TODOS" || client.estado === statusFilter) &&
      matchesLocalDateRange(client.creado_en, createdFrom, createdTo),
    );
  }, [clients, statusFilter, createdFrom, createdTo]);
  const clientPagination = usePagination(visibleClients);

  const openCreate = () => {
    setError("");
    setNotice("");
    setSelectedClient(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setModal("create");
  };

  const openEdit = (client: Client) => {
    setError("");
    setNotice("");
    setSelectedClient(client);

    const clientForm: ClientForm = {
      nombre: client.nombre,
      apellido_paterno: client.apellido_paterno,
      apellido_materno: client.apellido_materno || "",
      telefono: client.telefono || "",
      correo: client.correo || "",
    };

    setForm(clientForm);
    setFieldErrors({});
    setModal("edit");
  };

  const closeModal = useCallback(() => {
    if (saving) {
      return;
    }

    setModal(null);
    setSelectedClient(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
  }, [saving]);

  const clientDialogRef = useDialogAccessibility(
    Boolean(modal),
    closeModal,
  );

  const handleFieldBlur = () => {
    const normalized = normalizeClientForm(form);

    setForm(normalized);
    setFieldErrors(validateClientForm(normalized));
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    setError("");
    setNotice("");

    const normalizedForm = normalizeClientForm(form);
    const validationErrors =
      validateClientForm(normalizedForm);

    setForm(normalizedForm);
    setFieldErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    if (!modal) {
      return;
    }

    await runSubmit(async () => {
      try {
        if (modal === "create") {
          await createClient(normalizedForm);
          setNotice("Cliente creado correctamente.");
        } else if (
          modal === "edit" &&
          selectedClient
        ) {
          await updateClient(
            selectedClient.id,
            normalizedForm,
          );

          setNotice("Cliente actualizado correctamente.");
        }

        setModal(null);
        setSelectedClient(null);
        setForm(EMPTY_FORM);
        setFieldErrors({});

        await loadClients();
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "No se pudo guardar el cliente.",
        );
      }
    });
  };

  const toggleStatus = async (client: Client) => {
    setError("");
    setNotice("");

    try {
      const nextStatus =
        client.estado === "ACTIVO"
          ? "INACTIVO"
          : "ACTIVO";

      await changeClientStatus(
        client.id,
        nextStatus,
      );

      setNotice(
        nextStatus === "ACTIVO"
          ? "Cliente activado correctamente."
          : "Cliente desactivado correctamente.",
      );

      await loadClients();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo cambiar el estado del cliente.",
      );
    }
  };

  const handleSearch = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    clientPagination.setPage(1);
    await loadClients(search);
  };

  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <AdministrationLayout
      sidebarOpen={sidebarOpen}
      onClose={() => setSidebarOpen(false)}
    >
      <header className="border-b theme-border bg-[var(--nav-bg)]">
        <div className="mx-auto flex h-[76px] max-w-[1500px] items-center justify-between px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border theme-border bg-[var(--bg)] theme-text shadow-lg lg:hidden"
              aria-label="Abrir menú de administración"
              aria-expanded={sidebarOpen}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            </button>

            <Link to="/" className="theme-text">
              <p className="text-sm font-semibold tracking-[0.08em]">
                BOUTIQUE SPOSABELLA
              </p>

              <p className="mt-0.5 text-[9px] uppercase tracking-[0.2em] theme-text-muted">
                Centro de gestión
              </p>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <Link to="/administracion" className="rounded-xl border theme-border px-4 py-2 text-sm font-semibold theme-text">
              Administración
            </Link>
            <LogoutButton />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8">
        <main className="min-w-0 flex-1">
          <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#5b9279]">
                Gestión comercial
              </p>

              <h1 className="mt-2 text-3xl font-semibold theme-text">
                Clientes
              </h1>

              <p className="mt-2 theme-text-soft">
                Registra y administra la información
                de los clientes de la boutique.
              </p>
            </div>

            {can("CLIENTES_CREAR") && <button
              type="button"
              onClick={openCreate}
              className="theme-button-dark rounded-xl px-5 py-3 text-sm font-semibold"
            >
              + Nuevo cliente
            </button>}
          </div>

          {error && (
            <div className="mb-4 flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <span>{error}</span>

              <button
                type="button"
                onClick={() => setError("")}
                className="shrink-0 text-lg font-semibold leading-none text-red-500"
                aria-label="Cerrar mensaje de error"
              >
                ×
              </button>
            </div>
          )}

          {notice && (
            <div className="mb-4 flex items-center justify-between gap-4 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
              <span>{notice}</span>

              <button
                type="button"
                onClick={() => setNotice("")}
                className="shrink-0 text-lg font-semibold leading-none text-green-600"
                aria-label="Cerrar mensaje"
              >
                ×
              </button>
            </div>
          )}

          <section className="glass soft-shadow overflow-hidden rounded-2xl">
            <div className="flex flex-col gap-4 border-b theme-border p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-semibold theme-text">
                  Directorio de clientes
                </h2>

                <p className="mt-1 text-sm theme-text-soft">
                  {visibleClients.length} clientes encontrados
                </p>
              </div>

              <form
                onSubmit={handleSearch}
                className="flex w-full gap-2 sm:w-auto"
              >
                <input
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  placeholder="Buscar cliente"
                  aria-label="Buscar clientes"
                  className="w-full rounded-xl border theme-border bg-[var(--bg-secondary)] px-4 py-2.5 text-sm theme-text sm:w-72"
                />

                <button
                  type="submit"
                  className="rounded-xl border theme-border px-4 py-2.5 text-sm font-semibold theme-text"
                >
                  Buscar
                </button>
                {(search || statusFilter !== "ACTIVO" || createdFrom || createdTo) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setStatusFilter("ACTIVO");
                      setCreatedFrom("");
                      setCreatedTo("");
                      clientPagination.setPage(1);
                      void loadClients("");
                    }}
                    className="rounded-xl border theme-border px-4 py-2.5 text-sm theme-text"
                  >
                    Limpiar
                  </button>
                )}
              </form>
            </div>

            <div className="flex flex-wrap gap-2 border-b theme-border px-5 py-3">
              {([
                ["ACTIVO", "Activos"],
                ["INACTIVO", "Inactivos"],
                ["TODOS", "Todos"],
              ] as const).map(([value, label]) => {
                const count = value === "TODOS"
                  ? clients.length
                  : clients.filter((client) => client.estado === value).length;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => {
                      setStatusFilter(value);
                      clientPagination.setPage(1);
                    }}
                    aria-pressed={statusFilter === value}
                    className={`rounded-xl border px-3 py-2 text-sm font-medium ${
                      statusFilter === value
                        ? "border-[var(--accent)] bg-[var(--bg-secondary)] theme-text"
                        : "theme-border theme-text-soft"
                    }`}
                  >
                    {label} ({count})
                  </button>
                );
              })}
            </div>

            <div className="grid gap-3 border-b theme-border px-5 py-3 sm:grid-cols-3">
              <label className="text-sm theme-text">
                Registrado desde
                <input
                  type="date"
                  value={createdFrom}
                  onChange={(event) => {
                    setCreatedFrom(event.target.value);
                    clientPagination.setPage(1);
                  }}
                  className="mt-1 w-full rounded-xl border theme-border bg-[var(--bg)] px-3 py-2"
                />
              </label>
              <label className="text-sm theme-text">
                Registrado hasta
                <input
                  type="date"
                  value={createdTo}
                  onChange={(event) => {
                    setCreatedTo(event.target.value);
                    clientPagination.setPage(1);
                  }}
                  className="mt-1 w-full rounded-xl border theme-border bg-[var(--bg)] px-3 py-2"
                />
              </label>
              <p className="self-end text-sm theme-text-muted">
                {visibleClients.length} de {clients.length} clientes
              </p>
            </div>

            {loading ? (
              <div className="p-8 text-sm theme-text-soft">
                Cargando clientes...
              </div>
            ) : visibleClients.length === 0 ? (
              <div className="p-10 text-center">
                <p className="font-medium theme-text">
                  No se encontraron clientes
                </p>

                <p className="mt-2 text-sm theme-text-soft">
                  Registra un cliente nuevo o cambia
                  el criterio de búsqueda.
                </p>
              </div>
            ) : (
              <>
              <div className="overflow-x-auto">
                <table className="min-w-full text-left text-sm">
                  <thead className="bg-[var(--bg-secondary)] theme-text-soft">
                    <tr>
                      <th className="px-5 py-4 font-medium">
                        Cliente
                      </th>

                      <th className="px-5 py-4 font-medium">
                        Contacto
                      </th>

                      <th className="px-5 py-4 font-medium">
                        Estado
                      </th>

                      <th className="px-5 py-4 font-medium">
                        Acciones
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {clientPagination.pageItems.map((client) => (
                      <tr
                        key={client.id}
                        className="border-t theme-border"
                      >
                        <td className="px-5 py-4">
                          <p className="font-medium theme-text">
                            {client.nombre}{" "}
                            {[client.apellido_paterno, client.apellido_materno]
                              .filter(Boolean)
                              .join(" ")}
                          </p>

                          <p className="mt-1 text-xs theme-text-muted">
                            ID #{client.id}
                          </p>
                        </td>

                        <td className="px-5 py-4 theme-text-soft">
                          <p>
                            {client.correo ||
                              "Sin correo"}
                          </p>

                          <p className="mt-1 text-xs">
                            {client.telefono ||
                              "Sin teléfono"}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs ${
                              client.estado === "ACTIVO"
                                ? "bg-[#e9f6ef] text-[#47745f]"
                                : "bg-[#f7e7e7] text-[#9c5c5c]"
                            }`}
                          >
                            {client.estado}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex flex-wrap gap-2">
                            {can("CLIENTES_EDITAR") && <button
                              type="button"
                              onClick={() =>
                                openEdit(client)
                              }
                              className="rounded-lg border theme-border px-3 py-1.5 text-xs font-semibold theme-text"
                            >
                              Editar
                            </button>}

                            {can("CLIENTES_CAMBIAR_ESTADO") && <button
                              type="button"
                              onClick={() =>
                                void toggleStatus(
                                  client,
                                )
                              }
                              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                                client.estado ===
                                "ACTIVO"
                                  ? "border-[#d49a9a] text-[#9c5c5c]"
                                  : "border-[#6cad91] text-[#47745f]"
                              }`}
                            >
                              {client.estado ===
                              "ACTIVO"
                                ? "Desactivar"
                                : "Activar"}
                            </button>}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <PaginationControls
                page={clientPagination.page}
                pageCount={clientPagination.pageCount}
                pageSize={clientPagination.pageSize}
                total={clientPagination.total}
                onPageChange={clientPagination.setPage}
                onPageSizeChange={clientPagination.setPageSize}
              />
              </>
            )}
          </section>
        </main>
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            ref={(element) => {
              if (clientDialogRef && "current" in clientDialogRef) {
                clientDialogRef.current = element;
              }
            }}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={modal === "create" ? "Nuevo cliente" : "Editar cliente"}
            onSubmit={handleSubmit}
            className="w-full max-w-lg rounded-2xl border theme-border bg-[var(--bg)] p-6 shadow-2xl"
            noValidate
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-xl font-semibold theme-text">
                  {modal === "create"
                    ? "Nuevo cliente"
                    : "Editar cliente"}
                </h2>

                <p className="mt-1 text-sm theme-text-soft">
                  {modal === "create"
                    ? "Registra la información básica del cliente."
                    : "Actualiza la información del cliente."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="text-2xl theme-text-muted disabled:opacity-40"
                aria-label="Cerrar"
              >
                ×
              </button>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <FormField
                id="client-nombre"
                label="Nombre"
                required
                error={fieldErrors.nombre}
              >
                <input
                  id="client-nombre"
                  required
                  value={form.nombre}
                  maxLength={100}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      nombre: sanitizeClientName(event.target.value),
                    }))
                  }
                  onBlur={handleFieldBlur}
                  placeholder="Nombre"
                  className={`w-full rounded-xl border ${
                    fieldErrors.nombre
                      ? "border-red-400"
                      : "theme-border"
                  } bg-[var(--bg-secondary)] px-4 py-3 text-sm theme-text`}
                  aria-invalid={Boolean(fieldErrors.nombre)}
                  aria-describedby={formDescriptionIds(
                    "client-nombre",
                    undefined,
                    fieldErrors.nombre,
                  )}
                />
              </FormField>

              <FormField
                id="client-apellido-paterno"
                label="Apellido paterno"
                required
                error={fieldErrors.apellido_paterno}
              >
                <input
                  id="client-apellido-paterno"
                  required
                  value={form.apellido_paterno}
                  maxLength={100}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      apellido_paterno: sanitizeClientName(event.target.value),
                    }))
                  }
                  onBlur={handleFieldBlur}
                  placeholder="Apellido"
                  className={`w-full rounded-xl border ${
                    fieldErrors.apellido_paterno
                      ? "border-red-400"
                      : "theme-border"
                  } bg-[var(--bg-secondary)] px-4 py-3 text-sm theme-text`}
                  aria-invalid={Boolean(fieldErrors.apellido_paterno)}
                  aria-describedby={formDescriptionIds(
                    "client-apellido-paterno",
                    undefined,
                    fieldErrors.apellido_paterno,
                  )}
                />
              </FormField>

              <FormField
                id="client-apellido-materno"
                label="Apellido materno"
                hint="Opcional"
                error={fieldErrors.apellido_materno}
              >
                <input
                  id="client-apellido-materno"
                  value={form.apellido_materno}
                  maxLength={100}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      apellido_materno: sanitizeClientName(event.target.value),
                    }))
                  }
                  onBlur={handleFieldBlur}
                  placeholder="Apellido materno"
                  className={`w-full rounded-xl border ${
                    fieldErrors.apellido_materno
                      ? "border-red-400"
                      : "theme-border"
                  } bg-[var(--bg-secondary)] px-4 py-3 text-sm theme-text`}
                  aria-invalid={Boolean(fieldErrors.apellido_materno)}
                  aria-describedby={formDescriptionIds(
                    "client-apellido-materno",
                    "Opcional",
                    fieldErrors.apellido_materno,
                  )}
                />
              </FormField>

              <FormField
                id="client-correo"
                label="Correo electrónico"
                hint="Opcional"
                error={fieldErrors.correo}
              >
                <input
                  id="client-correo"
                  type="email"
                  value={form.correo}
                  maxLength={150}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      correo: event.target.value,
                    }))
                  }
                  onBlur={handleFieldBlur}
                  placeholder="Correo electrónico"
                  className={`w-full rounded-xl border ${
                    fieldErrors.correo
                      ? "border-red-400"
                      : "theme-border"
                  } bg-[var(--bg-secondary)] px-4 py-3 text-sm theme-text`}
                  aria-invalid={Boolean(fieldErrors.correo)}
                  aria-describedby={formDescriptionIds(
                    "client-correo",
                    "Opcional",
                    fieldErrors.correo,
                  )}
                />
              </FormField>

              <FormField
                id="client-telefono"
                label="Teléfono"
                hint="8 o 9 dígitos"
                error={fieldErrors.telefono}
              >
                <input
                  id="client-telefono"
                  value={form.telefono}
                  inputMode="numeric"
                  maxLength={9}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      telefono: event.target.value
                        .replace(/\D/g, "")
                        .slice(0, 9),
                    }))
                  }
                  onBlur={handleFieldBlur}
                  placeholder="Teléfono"
                  className={`w-full rounded-xl border ${
                    fieldErrors.telefono
                      ? "border-red-400"
                      : "theme-border"
                  } bg-[var(--bg-secondary)] px-4 py-3 text-sm theme-text`}
                  aria-invalid={Boolean(fieldErrors.telefono)}
                  aria-describedby={formDescriptionIds(
                    "client-telefono",
                    "8 o 9 dígitos",
                    fieldErrors.telefono,
                  )}
                />
              </FormField>
            </div>

            <FormActions
              onCancel={closeModal}
              submitting={saving}
              submittingLabel="Guardando..."
              submitLabel={
                modal === "create"
                  ? "Crear cliente"
                  : "Guardar cambios"
              }
            />
          </form>
        </div>
      )}
    </AdministrationLayout>
  );
}

export default ClientsPage;



import { useEffect, useId, useRef, useState } from "react";

export type SearchPickerItem = {
  id: string;
  title: string;
  detail?: string;
  meta?: string;
};

type SearchPickerProps = {
  label: string;
  placeholder: string;
  items: SearchPickerItem[];
  value: string;
  onChange: (value: string) => void;
  query: string;
  onQueryChange: (value: string) => void;
  emptyLabel?: string;
  allowEmpty?: boolean;
  emptyLabelValue?: string;
  maxResults?: number;
  onCreate?: () => void;
  createLabel?: string;
};

export default function SearchPicker({
  label,
  placeholder,
  items,
  value,
  onChange,
  query,
  onQueryChange,
  emptyLabel = "Sin selección",
  allowEmpty = false,
  emptyLabelValue = "",
  maxResults = 8,
  onCreate,
  createLabel = "Registrar nuevo",
}: SearchPickerProps) {
  const id = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const selected = items.find((item) => item.id === value);
  const normalizedQuery = query.trim().toLocaleLowerCase("es");
  const visibleItems = normalizedQuery
    ? items.filter((item) =>
        `${item.title} ${item.detail ?? ""} ${item.meta ?? ""}`
          .toLocaleLowerCase("es")
          .includes(normalizedQuery),
      )
    : items;

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!listRef.current?.contains(event.target as Node) &&
          !(event.target as HTMLElement).closest(`#${CSS.escape(`${id}-search`)}`)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        document.getElementById(`${id}-search`)?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [id, open]);

  const choose = (item: SearchPickerItem) => {
    onChange(item.id);
    onQueryChange(item.title);
    setOpen(false);
  };

  const clear = () => {
    onChange(emptyLabelValue);
    onQueryChange("");
    setOpen(true);
  };

  return (
    <div className="relative">
      <label
        htmlFor={`${id}-search`}
        className="mb-1.5 block text-sm font-medium theme-text"
      >
        {label}
      </label>

      <div className="relative">
        <input
          id={`${id}-search`}
          type="search"
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-results`}
          aria-autocomplete="list"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            onQueryChange(event.target.value);
            setOpen(true);
            if (value) onChange(emptyLabelValue);
          }}
          placeholder={placeholder}
          autoComplete="off"
          className="w-full rounded-xl border theme-border bg-[var(--bg-secondary)] px-4 py-3 pr-16 text-sm theme-text"
        />
        {(query || value) && (
          <button
            type="button"
            onClick={clear}
            aria-label={`Limpiar ${label.toLocaleLowerCase("es")}`}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-xs theme-text-muted"
          >
            Limpiar
          </button>
        )}
      </div>

      {open && (
        <div
          ref={listRef}
          id={`${id}-results`}
          role="listbox"
          className="absolute z-30 mt-2 max-h-64 w-full overflow-y-auto rounded-xl border theme-border bg-[var(--bg)] shadow-[var(--shadow-md)]"
        >
          {allowEmpty && (
            <button
              type="button"
              role="option"
              aria-selected={!value}
              onClick={clear}
              className="flex w-full items-center px-4 py-3 text-left text-sm theme-text hover:bg-[var(--bg-secondary)]"
            >
              {emptyLabel}
            </button>
          )}

          {visibleItems.length === 0 ? (
            <p className="px-4 py-5 text-center text-sm theme-text-soft">
              No hay coincidencias. Cambia el texto de búsqueda.
            </p>
          ) : (
            visibleItems.slice(0, maxResults).map((item) => (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={value === item.id}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(item)}
                className={`flex w-full items-center justify-between gap-3 border-t px-4 py-3 text-left first:border-t-0 ${
                  value === item.id
                    ? "bg-[var(--brand-soft)]"
                    : "hover:bg-[var(--bg-secondary)]"
                } theme-border`}
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold theme-text">
                    {item.title}
                  </span>
                  {item.detail && (
                    <span className="mt-1 block text-xs theme-text-muted">
                      {item.detail}
                    </span>
                  )}
                </span>
                {item.meta && (
                  <span className="shrink-0 text-sm font-semibold theme-text">
                    {item.meta}
                  </span>
                )}
              </button>
            ))
          )}

          {onCreate && (
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                setOpen(false);
                onCreate();
              }}
              className="flex w-full items-center justify-between border-t theme-border px-4 py-3 text-left text-sm font-semibold text-[var(--brand)] hover:bg-[var(--brand-soft)]"
            >
              <span>+ {createLabel}</span>
              <span className="text-xs theme-text-muted">Acceso rápido</span>
            </button>
          )}
        </div>
      )}

      {selected && (
        <p className="mt-2 text-xs theme-text-muted">
          Seleccionado: {selected.title}
        </p>
      )}
    </div>
  );
}

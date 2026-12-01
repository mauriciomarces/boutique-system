export function formDescriptionIds(
  id: string,
  hint?: string,
  error?: string,
) {
  return [
    hint ? `${id}-hint` : null,
    error ? `${id}-error` : null,
  ].filter(Boolean).join(" ") || undefined;
}

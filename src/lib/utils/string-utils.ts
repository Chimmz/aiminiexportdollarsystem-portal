// Capitalizes each word of a name for consistent display -- e.g. a lead
// typing "nemi orubo" into a form gets stored as "Nemi Orubo", not
// verbatim. Also capitalizes after '-' and "'" so compound/possessive
// names come out right ("mary-jane" -> "Mary-Jane", "o'brien" -> "O'Brien").
export function toTitleCase(value: string): string {
  return value
    .trim()
    .split(/\s+/)
    .map((word) =>
      word
        .split('-')
        .map((part) =>
          part
            .split("'")
            .map((seg) => (seg ? seg[0].toUpperCase() + seg.slice(1).toLowerCase() : seg))
            .join("'")
        )
        .join('-')
    )
    .join(' ');
}

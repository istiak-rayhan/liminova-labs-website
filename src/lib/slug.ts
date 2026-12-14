/** "Au Sushi & Wok" -> "au-sushi-wok". Only characters that are safe in a URL. */
export function slugify(value: string) {
  return (
    value
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "project"
  );
}

/** A slug nobody else uses. Adds the result to `taken`. */
export function uniqueSlug(value: string, taken: Set<string>) {
  const base = slugify(value);
  let slug = base;
  for (let count = 2; taken.has(slug); count += 1) slug = `${base}-${count}`;
  taken.add(slug);
  return slug;
}

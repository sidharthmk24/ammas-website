export type Testimonial = {
  id: string;
  image: string;
  alt: string;
  quote: string;
  by: string;
  kind: "review" | "reaction" | "caption";
  published: boolean;
};

export type TestimonialSection = {
  title: string;
  items: Testimonial[];
};

export function validPhoto(src: string) {
  if (/^\/(?!\/)[\w./%-]+$/.test(src)) return !src.includes("..");
  try {
    const url = new URL(src);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

function field(value: unknown, limit: number, optional = false) {
  if (typeof value !== "string" || (!optional && !value.trim()) || value.length > limit) {
    throw new Error("Invalid testimonial field");
  }
  return value.trim();
}

export function parseSection(data: TestimonialSection): TestimonialSection {
  if (!Array.isArray(data.items) || data.items.length > 200) throw new Error("Invalid list");
  const ids = new Set<string>();
  const items = data.items.map((item) => {
    const id = field(item.id, 80);
    const image = field(item.image, 1024);
    if (!/^[\w-]+$/.test(id) || ids.has(id) || !validPhoto(image) ||
        !["review", "reaction", "caption"].includes(item.kind) || typeof item.published !== "boolean") {
      throw new Error("Invalid testimonial");
    }
    ids.add(id);
    return {
      id, image, alt: field(item.alt, 120), quote: field(item.quote, 220),
      by: field(item.by, 60, true), kind: item.kind, published: item.published,
    };
  });
  return { title: field(data.title, 100), items };
}

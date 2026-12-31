import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import seed from "@/app/content/testimonials.json";
import { fsListCollection, fsSetDoc, isFirebaseConfigured } from "./firebase-admin";
import { parseSection, type TestimonialSection } from "./testimonial-content";

const directory = path.join(process.cwd(), ".data");
const filename = path.join(directory, "testimonials.json");
const initial = parseSection(seed as TestimonialSection);

export function testimonialStorage() {
  if (isFirebaseConfigured()) return "firebase";
  return process.env.VERCEL ? "bundled" : "local";
}

// Store the ordered list as one document so a reorder can't leave a partial carousel.
export async function saveTestimonials(section: TestimonialSection) {
  switch (testimonialStorage()) {
    case "firebase":
      await fsSetDoc("testimonials", { id: "homepage", ...section });
      return;
    case "bundled":
      throw new Error("No persistent storage configured");
    case "local": {
      mkdirSync(directory, { recursive: true });
      const temp = filename + "." + randomUUID();
      writeFileSync(temp, JSON.stringify(section, null, 2), "utf8");
      renameSync(temp, filename);
    }
  }
}

export async function getTestimonials(): Promise<TestimonialSection> {
  switch (testimonialStorage()) {
    case "firebase": {
      const docs = await fsListCollection<TestimonialSection & { id: string }>("testimonials");
      const doc = docs.find((entry) => entry.id === "homepage");
      if (doc) return parseSection(doc);
      break;
    }
    case "bundled":
      return initial;
    case "local":
      if (existsSync(filename)) return parseSection(JSON.parse(readFileSync(filename, "utf8")));
  }
  // An intentionally empty list is a valid saved state. Seed only a missing document.
  await saveTestimonials(initial);
  return initial;
}

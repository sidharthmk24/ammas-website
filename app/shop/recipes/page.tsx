import type { Metadata } from "next";
import { RecipeStoriesPage } from "../recipes-pages";

export const metadata: Metadata = {
  title: "Kitchen Stories & Recipes",
  description: "Home recipes, thoughtful pantry notes and flavours to bring everyone to the table.",
};

export default function RecipeStoriesRoute() {
  return <RecipeStoriesPage />;
}

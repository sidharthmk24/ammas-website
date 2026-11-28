import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ShopChrome } from "./components";
import { ShopProvider } from "./shop-context";

export const metadata: Metadata = {
  title: "Shop",
  description: "Bring the flavours of Amma’s kitchen home.",
};

export default function ShopLayout({ children }: { children: ReactNode }) {
  return (
    <ShopProvider>
      <ShopChrome homeHref="/">{children}</ShopChrome>
    </ShopProvider>
  );
}

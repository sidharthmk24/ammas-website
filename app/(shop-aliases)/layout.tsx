import type { ReactNode } from "react";
import { ShopChrome } from "../shop/components";
import { ShopProvider } from "../shop/shop-context";

export default function LocalShopAliasesLayout({ children }: { children: ReactNode }) {
  return (
    <ShopProvider>
      <ShopChrome homeHref="/">{children}</ShopChrome>
    </ShopProvider>
  );
}

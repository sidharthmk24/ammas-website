"use client";

import Link from "next/link";
import { LoginModal, ProductCard } from "../shop/components";
import { ShopProvider, useShop } from "../shop/shop-context";
import styles from "../shop/shop.module.css";

function WishlistedProductsGrid() {
  const { wishlist, products: liveProducts, hydrated } = useShop();
  const savedProducts = liveProducts.filter((product) => wishlist.includes(product.id));

  if (!hydrated) {
    return (
      <div className="empty-state" aria-busy="true">
        <p>Loading your wishlisted products…</p>
      </div>
    );
  }

  if (!savedProducts.length) {
    return (
      <div className="empty-state">
        {/* <p className="eyebrow">Your pantry wishlist is ready</p> */}
        <h2>No wishlisted products yet</h2>
        <p>Tap the heart on a product in the shop and it will be waiting here for your next visit.</p>
        <Link className="button button-green" href="/shop/all">
          Browse the pantry
        </Link>
      </div>
    );
  }

  return (
    <div className={styles.productGrid} style={{ marginTop: "24px" }}>
      {savedProducts.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}

export function WishlistedProducts() {
  return (
    <ShopProvider>
      <WishlistedProductsGrid />
      <LoginModal />
    </ShopProvider>
  );
}

import Link from "next/link";
import styles from "./shop.module.css";

export default function ShopNotFound() {
  return (
    <div className={styles.flowPage}>
      <div className={styles.contentWidth}>
        <div className={styles.emptyBag}>
          <span className={styles.emptyMark}>✳</span>
          <h2>We couldn’t find that shelf.</h2>
          <p>Have a look through the pantry and see what feels right.</p>
          <Link className={styles.buttonPrimary} href="/shop/all">Browse the pantry</Link>
        </div>
      </div>
    </div>
  );
}

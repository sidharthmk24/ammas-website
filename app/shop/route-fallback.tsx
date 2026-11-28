import styles from "./shop.module.css";

export function ShopRouteFallback({ message }: { message: string }) {
  return (
    <div className={styles.flowPage}>
      <div className={styles.contentWidth}>
        <div className={styles.loadingBox} role="status" aria-live="polite">{message}</div>
      </div>
    </div>
  );
}

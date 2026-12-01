import { ContactForm } from "../components/contact-form";
import { SiteShell } from "../components/site-shell";
import styles from "./contact.module.css";

export default function ContactPage() {
  return (
    <SiteShell>
      <main className={styles.contactWrapper}>
        <div className={styles.container}>
          {/* Main 2-Column Hero Section */}
          <div className={styles.heroGrid}>
            {/* Left Column: Contact Info */}
            <div className={styles.leftCol}>
              <div className={styles.headerCopy}>
                {/* <span className={styles.contactEyebrow}>GET IN TOUCH</span> */}
                <h1 className={styles.mainTitle}>Contact Us</h1>
              
              </div>

              <div className={styles.contactLinesList}>
                <div className={styles.contactLineRow}>
                  <span className={styles.contactLineLabel}>CALL OR TEXT</span>
                  <a href="tel:+919847123456" className={styles.contactLineValue}>
                    +91 98471 23456 
                  </a>
                </div>
                <div className={styles.contactLineRow}>
                  <span className={styles.contactLineLabel}>EMAIL</span>
                  <a href="mailto:hello@ammasrecipes.com" className={styles.contactLineValue}>
                    hello@ammasrecipes.com 
                  </a>
                </div>
                <div className={styles.contactLineRow}>
                  <span className={styles.contactLineLabel}>VISIT</span>
                  <a href="https://wa.me/919847123456" target="_blank" rel="noopener noreferrer" className={styles.contactLineValue}>
                    Palakkad &amp; Bengaluru, India 
                  </a>
                </div>
                <div className={styles.contactLineRow}>
                  <span className={styles.contactLineLabel}>HOURS</span>
                  <span className={styles.contactLineText}>Kitchen Desk, 9am to 7pm, Mon – Sat</span>
                </div>
              </div>
            </div>

            {/* Right Column: Contact Form */}
            <div className={styles.formCardOpen}>
              <ContactForm />
            </div>
          </div>
        </div>
      </main>
    </SiteShell>
  );
}

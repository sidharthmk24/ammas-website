
import Image from "next/image";
import Link from "next/link";
import { Icon } from "./site-icons";
import { FooterFolkArt } from "./footer-folk-art";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div className="footer-brand-column">
          <Link href="/" aria-label="Amma’s Recipes home" className="footer-logo">
            <Image src="/figma/a278e.svg" alt="Amma’s Recipes" width={120} height={81} />
          </Link>
          <div className="footer-license">
            <span>FSSAI License Number</span>
            <span>21220204000647</span>
          </div>
        </div>

        <div className="footer-links-column">
          <nav className="footer-navigation" aria-label="Footer navigation">
            <Link href="/shop/all">Shop</Link>
            {/* <Link href="/categories">Collections</Link> */}
            <Link href="/about">Our Story</Link>
            <Link href="/contact">Contact</Link>
            <Link href="/faqs">FAQs</Link>
            {/* <Link href="/terms">Terms</Link> */}
          </nav>
          <div className="social-links" aria-label="Social media">
            <Link href="/contact" aria-label="Contact Amma’s Recipes"><Icon name="phone" /></Link>
            <a href="mailto:hello@ammasrecipes.com" aria-label="Email Amma’s Recipes"><Icon name="mail" /></a>
            <a href="https://wa.me/919847123456" aria-label="WhatsApp Amma’s Recipes" target="_blank" rel="noreferrer"><Icon name="whatsapp" /></a>
            <a href="https://www.instagram.com/ammasrecipes/" aria-label="Instagram" target="_blank" rel="noreferrer"><Icon name="instagram" /></a>
            <a href="https://www.facebook.com/ammasrecipes/" aria-label="Facebook" target="_blank" rel="noreferrer"><Icon name="facebook" /></a>
          </div>
        </div>

        <address className="footer-address">
          <strong>Manufactured and Marketed By:</strong>
          <span>Vagmi Creations, Shiva Sai Anugraha,</span>
          <span>Jain Compound, Attavar, Mangalore,</span>
          <span>Dakshina Kannada, Karnataka – 575001</span>
        </address>
      </div>
      <div className="footer-folk-art" aria-hidden="true">
        <FooterFolkArt />
      </div>
      <div className="footer-legal">
        <Link href="/privacy">Privacy Policy</Link>
        <Link href="/terms">Terms of Service</Link>
        <span>© 2026 Amma’s Recipes. Born From Home. Made For Every Home.</span>
        <Link href="/help">Delivery & Returns</Link>
        <Link href="/contact">Support</Link>
      </div>
    </footer>
  );
}

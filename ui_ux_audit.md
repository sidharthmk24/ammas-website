# Senior UI/UX & E-Commerce Audit: Amma's Recipes

**Target Site:** `https://ammas-website.vercel.app/`  
**Scope:** Full desktop (`1440×900` & `862×722`) and mobile (`390×844`) inspection across all reachable routes, links, interactive e-commerce flows, and media assets.

> [!CAUTION]
> **Critical Launch Blockers Found**
> 1. **Guest Add-to-Cart & Checkout is broken with false-positive UI feedback:** Clicking **Add to cart** triggers a **Sign in** modal while simultaneously showing *"Added to your bag. View bag"* and switching the CTA to **Go to cart**, yet `/cart` remains empty (`0 items`) and **Buy now** lands on `/checkout` showing an empty-bag screen behind the sign-in modal.
> 2. **Severe Mobile Layout Breaks (`390×844`):** The sticky purchase bar slices the product `<h1>` and covers the wishlist button on Product Detail Pages, and the `/shop/all` toolbar overflows horizontally by `91 px` (`Sort by` clipped off-screen).
> 3. **Split Chrome & Prototype Copy:** Half the commerce/policy routes use a completely different header (`ShopChrome`) and wishlist route (`/saved` vs `/favorites`), and `/terms` + `/help` still display `"local shop preview"` placeholder text.

---

## 1. Where the UI Is Breaking (With Screenshots)

### A. Product Detail Pages (`/products/*`) — Mobile (`390×844`) [SEVERE]
- **What breaks:** On initial load (`y = 0`), the fixed bottom purchase bar (`− 1 +`, `Add to cart`, `Buy now →`) floats directly over the serif `<h1>` (`Byadagi Chilli Powder`), slicing off the lower half of `"Byadagi Chilli"`, hiding `"Powder"`, and covering the circular wishlist heart button behind the bar.
- **Header icon bug:** In the top-right maroon header, the white circular `"1"` badge sits directly on top of the Favorites heart icon instead of at its corner, hiding the icon and crowding the bag icon.
- **Desktop (`1440×900`) scroll overlap:** The sticky bottom bar also occludes underlying interactive elements (`Trace product origin`, `Product highlights`, `All details`) during scroll, and the rating briefly flashes `Loading reviews…`.

![Mobile PDP sticky bar slicing the H1 heading and covering the wishlist button](C:/Users/sidha/.gemini/antigravity/brain/e669a00e-751f-4295-ba71-7267609359e8/browser_evidence/0437a29e-61fc-4e32-9fb3-f3bd3a51e8cb/final_step_82.png)

---

### B. Shop Catalog (`/shop/all`) — Mobile (`390×844`) & Desktop (`1440×900`) [MAJOR]
- **Mobile horizontal overflow (`390×844`):**
  - Measured viewport: `390×844 px` (content container `375.20 px` wide inside scrollbars).
  - `"4 pantry favourites"` wraps to 2 lines and touches the `Filters` button border (`0 px` gap).
  - The `Sort by` `<select>` (`x = 246.03`, `width = 235.00`) extends to **`481.03 px`**, overflowing **`91.03 px` past the viewport** (`105.83 px` past container width), clipping `"Recommended"` to `"Recommende"` and creating a horizontal scrollbar.
- **Card UX flaws (visible below):**
  - Only `Byadagi Chilli Powder` displays a wishlist heart icon (because it was already saved); `Grated Coconut` and unsaved cards show no visible wishlist trigger on mobile.
  - Zero **Add to Cart** / quick-add buttons on catalog cards, forcing extra page loads for every item.
- **Desktop (`1440×900`) grid:** With 4 total products in a 3-column grid beside the sidebar, row 2 has a `3+1` orphan card (`Garlic Chutney Powder`) leaving two-thirds of the row blank.

![Mobile Shop Catalog toolbar overflowing off the right edge and clipping Sort by](C:/Users/sidha/.gemini/antigravity/brain/e669a00e-751f-4295-ba71-7267609359e8/browser_evidence/0437a29e-61fc-4e32-9fb3-f3bd3a51e8cb/final_step_96.png)

---

### C. Homepage (`/`) & Header Search — Desktop (`1440×900` & `862×722`)
- **Hero-to-Catalog expectation mismatch (`1440×900`):** The hero photograph prominently showcases 4 pouches (**Rasam Powder**, **Byadagi Chilli Powder**, **Sambar Powder**, **Multi-Purpose Masala**), yet **3 of those 4 products do not exist in `/shop/all`**.
- **Duplicate clear controls in Search (`1440×900`):** Inside the expanded `"chilli"` search pill, Chromium's native blue `x` clear icon sits right beside the custom white `×` close button.
- **Search autocomplete vs full search mismatch:** Typing `"chilli"` in the header dropdown surfaces only **1 item** (`Byadagi Chilli Powder`), whereas pressing Enter to view `/shop/all?q=chilli` returns **2 items** (including `Garlic Chutney Powder`).
- **Narrow-laptop collision (`862×722`):** At `862 px` width, expanding the search bar overlaps directly on top of the `"Our Story"` and `"Contact"` nav links, and the decorative leaf graphic touches `"Traditional taste."` in the hero `<h1>`. (At `1440×900`, `Contact` clears the search input by `93.68 px`.)
- **Broken decorative `<img>` tags (`src=""`):** Several visible `<img>` elements on `/` (off-canvas decorative graphics and `44×44` / `55×55` testimonial strip icons) and `/about` (`170×105`, `26×28`) have empty `src=""` attributes.

![Desktop Homepage showing hero product mismatch and duplicate clear icons in the search input](C:/Users/sidha/.gemini/antigravity/brain/e669a00e-751f-4295-ba71-7267609359e8/browser_evidence/0437a29e-61fc-4e32-9fb3-f3bd3a51e8cb/final_step_102.png)

---

### D. Other Page-Specific UI & Content Breaks
| Page | Viewport | Observed Issue |
|---|---|---|
| `/collections/*`, `/saved`, `/checkout`, `/terms`, `/help` | All | Renders an entirely separate legacy **`ShopChrome` header** (dark-green announcement bar, `Shop all / Spice powders / Chutney powders`, `Sign In` pill) instead of the main maroon header (`Home / Shop / Our Story / Contact`). On `390×844`, the announcement bar wraps to 2 lines and the account icon gets an awkward pill border. |
| `/collections/chutney-powders`, `/collections/kitchen-staples` | All | Grammar bug: `"1 pantry favourites"`. `Kitchen Staples` is also missing from the `CATEGORIES` filter sidebar. |
| `/contact` | Mobile (`390×844`) | `"HOURS: Kitchen Desk, 9am to 7pm, Mon –\nSat"` leaves `"Sat"` orphaned on line 2. `"VISIT: Palakkad & Bengaluru, India"` links to WhatsApp instead of a map/address. |
| `/about` | Desktop | `"A note from Amma's kitchen"` newsletter section renders copy without a visible email subscription form; contains 2 empty `img[src=""]` tags. |
| `/categories` & `/recipes` | Desktop | Mismatched food photography (e.g., *Lunch* shows chicken/pasta; *Amma-style Sambar* shows naan & butter chicken; *Crispy Akki Rotti* shows samosas; *Amma's Lemon Rice* shows basil chicken/paneer). *Breakfast* card uses a vector illustration while all 7 sibling category cards use photos. |
| `/` (Testimonials) | All | Priyachi's testimonial reads `"Thank you, Priyachi! - Priyachi"` (self-addressed placeholder copy). |

---

## 2. Complete Route, Navigation & Link Audit

### A. Discovered Internal Routes
Every route below was visited and checked:

| Route | HTTP | Chrome | Purpose & Audit Findings |
|---|---|---|---|
| `/` | 200 | Main | Homepage: brief maroon curtain splash overlay, hero, 3 category cards, 4 popular products, 6 testimonials, footer. |
| `/shop/all` (+ `?q=chilli`) | 200 | Main | Full product catalog (4 items), sidebar filters, sort dropdown, search results view. |
| `/collections/spice-powders` | 200 | `ShopChrome` | 2 spice powder products; uses legacy header. |
| `/collections/chutney-powders` | 200 | `ShopChrome` | 1 product; displays `"1 pantry favourites"`. |
| `/collections/kitchen-staples` | 200 | `ShopChrome` | 1 product (`Grated Coconut`); `"1 pantry favourites"`; orphaned from sidebar `CATEGORIES`. |
| `/products/byadagi-chilli-powder` | 200 | Main | PDP with `250 g / 500 g / 1 kg` variants, PIN delivery estimator, trace origin, accordions, reviews, tips. |
| `/products/grated-coconut` | 200 | Main | PDP (links back to `/collections/kitchen-staples`). |
| `/products/roasted-coriander-powder` | 200 | Main | PDP. |
| `/products/garlic-chutney-powder` | 200 | Main | PDP. |
| `/favorites` | 200 | Main | Wishlist page (`"Your saved favourites."`). |
| `/saved` | 200 | `ShopChrome` | **Duplicate** wishlist route (`"Keep a good thing close / Your saved favourites"`). |
| `/cart` | 200 | Main | Shopping bag page (`0 items` empty state). |
| `/checkout` | 200 | `ShopChrome` | Empty bag screen + triggers Sign-in modal; logged aborted RSC request (`net::ERR_ABORTED`). |
| `/about` | 200 | Main | Brand story + newsletter block (missing form input). |
| `/contact` | 200 | Main | Contact info + validated inquiry form (`POST /api/admin/leads`). |
| `/faqs` | 200 | Main | Categorized accordion FAQs + WhatsApp CTA (`https://wa.me/919847123456`). |
| `/terms` | 200 | `ShopChrome` | Terms of Service with `"local shop preview"` placeholder text; also reused as Privacy Policy target. |
| `/help` | 200 | `ShopChrome` | Delivery & Returns with `"local preview... No messages are sent"` placeholder text. |
| `/categories` & 8 sub-routes | 200 | Main | Recipe categories (`/breakfast`, `/lunch`, `/dinner`, `/snacks`, `/chutneys-and-sides`, `/traditional-recipes`, `/quick-and-easy`, `/family-favorites`). |
| `/recipes` & 9 recipe pages | 200 | Main | Recipe index + detail pages (`coconut-chilli-chutney`, `amma-style-sambar`, `mangalorean-chicken-ghee-roast`, `soft-steamed-idli`, `amma-s-lemon-rice`, `crispy-akki-rotti`, `mangalorean-neer-dosa`, `quick-masala-idli`, `weekend-chicken-biryani`). |
| `/nonexistent-audit-page` | **200** | Main | **Soft 404**: returns HTTP 200 saying `"We can’t find that recipe."` with `"Browse recipes →"` even on invalid shop URLs. |

### B. Link & `href` Bugs Found
- **Dead social links in Footer (every page):**
  - WhatsApp points to `https://wa.me/` (missing phone number)
  - Instagram points to `https://www.instagram.com/` (missing brand handle)
  - Facebook points to `https://www.facebook.com/` (missing brand handle)
  - *(Working external links found elsewhere: `tel:+919847123456`, `mailto:hello@ammasrecipes.com`, and `https://wa.me/919847123456` on `/contact` & `/faqs`.)*
- **Misleading Privacy Policy link:** Footer `Privacy Policy` points to `/terms` — no Privacy Policy exists.
- **Misleading Information Architecture on `/`:** Under `"From Our Kitchen to Yours"` (right beside `"Explore Products"`), the 3 cards (*Everyday masalas*, *Breakfast essentials*, *Ready to eat*) route to **recipe categories** (`/categories/traditional-recipes`, `/categories/breakfast`, `/categories/quick-and-easy`) rather than shop collections.

---

## 3. UX & E-Commerce Flaws and Missing Capabilities

### Critical E-Commerce Flow & Logic Bugs
1. **Broken Guest Add-to-Cart & Buy Now:**
   - Selecting pack weights (`250 g ₹65`, `500 g ₹125`, `1 kg ₹250`) and checking PIN codes (`560001` → `"Estimated delivery in 2–3 business days"`) work cleanly.
   - However, **Add to cart** pauses in `"Adding…"`, opens the **Welcome back** Sign-in modal, and simultaneously prints `"Added to your bag. View bag"` / `"Go to cart"` — while leaving `/cart` at **`0 items`**. **Buy now** navigates to `/checkout` showing an empty bag behind the auth modal.
2. **Broken Pack Size Filter on `/shop/all`:**
   - Checking `250 g` under `PACK SIZE` filters out `Garlic Chutney Powder`, but the 3 remaining cards continue displaying `500 g` weights and `500 g` prices (`₹125`, `₹100`, `₹150`) instead of `250 g` pricing.
3. **Inconsistent Review Badges Across Routes:**
   - `Byadagi Chilli Powder` displays `★ 5.0 (1)` on `/shop/all` and `/collections/spice-powders`, but shows `No reviews` on `/favorites`, `/saved`, `/shop/all?q=chilli`, and PDP cross-sells.
4. **Inconsistent Price & Unit Formatting:**
   - Homepage cards render `500gm` and `₹ 125`; `/shop/all` renders `500 g` and `₹125`.

### Missing Standard E-Commerce Features
- **Guest Cart & Guest Checkout:** Forcing account creation before adding an item to the bag is a major conversion killer.
- **Password Recovery:** The Sign-in modal (`Welcome back`) has `Sign in` / `Create account` tabs and password visibility toggle, but **no `"Forgot password?"` link**.
- **Real Legal & Store Policies:** Missing Privacy Policy, Shipping/Delivery Policy, and Refund/Cancellation Policy (must replace `"local shop preview"` copy on `/terms` and `/help`).
- **Conversion & Retention Features:**
  - No quick **Add to Cart** button on product listing cards.
  - No promo/coupon code field, shipping threshold progress indicator (despite the announcement bar promoting `"Free delivery on orders over ₹499"`), or order tracking page.
  - No working email newsletter signup form (despite the `/about` newsletter block).
- **Accessibility & Error Handling:**
  - Proper HTTP `404` status code and shop-aware 404 page (instead of a soft-200 `"We can’t find that recipe"` page).
  - Non-empty `alt` text and valid `src` values on decorative/icon images, and proper `appearance-none` / custom clear handling so native browser `x` controls don't collide with custom `×` buttons.

---

## 4. Recommended Fix Priority

1. **P0 — Fix Commerce Blockers & Trust Copy:** Enable guest cart persistence (or block false `"Added to your bag"` state before login), fix `/checkout` RSC navigation abort, unify `/favorites` and `/saved`, and replace `"local preview"` copy on `/terms` & `/help` plus add a dedicated `/privacy` page.
2. **P1 — Fix Mobile Layout Breaks:** Add bottom padding to PDP content above the sticky purchase bar on `< 768px` (or unfix it above the fold), wrap the `/shop/all` toolbar (`flex-wrap` + `min-w-0` on `<select>`), and fix the mobile `"1"` header badge positioning.
3. **P2 — Unify Chrome, Search, Filters & Media:** Replace `ShopChrome` with one shared header/nav system, prevent search pill overlap around `768–1024px`, align hero pouch imagery with real SKUs, fix `250 g` filter variant pricing, fix footer social URLs, and replace mismatched recipe photos and empty `img[src=""]` tags.

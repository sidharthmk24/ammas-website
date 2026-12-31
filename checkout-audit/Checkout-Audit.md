# Amma’s Recipes · Checkout audit

**31 December 2026** · [Live checkout](https://ammas-website.vercel.app/checkout) · UX, accessibility and order reliability · Code reviewed at `96b5c87`

**Verdict — the guest journey works through payment selection. I would block release approval for order completion.** In a controlled test both order saves failed, yet the shopper saw a confirmation number and “Being prepared.” The cart was empty. Retrying payment in that situation could leave a customer unsure whether they have already paid.

The strongest parts are the guest path, the desktop order summary and the bag’s mobile total bar. Keep those. On phones, make the cost and next action visible together. In the order flow, make the server responsible for the price and confirmation.

[Step results](#step-results) · [Proposed mobile layout](#proposed-mobile-layout) · [Order completion](#order-completion) · [Contact](#contact) · [Delivery](#delivery) · [Review and payment](#review-and-payment) · [Pricing](#pricing) · [Release checks](#release-checks)

## Step results

| Step | Result | What I verified |
| --- | --- | --- |
| Open checkout with an empty bag | **Pass · live** | The [empty state](screenshots/01-empty.png) gives a clear route to `/shop/all`. |
| Add an item and enter checkout | **Partial · live** | Desktop add-to-bag and checkout worked. On touch, the product page’s Buy now worked. The shop grid’s quick-add was hidden. |
| Guest contact | **Partial · live** | Valid details advanced. Blank fields and `123` were blocked. Eight hyphens were accepted as a phone number. |
| Google, phone code and returning shoppers | **Partial** | Live Google showed a preview. Phone OTP showed two mobile fields. Locally, an expired code produced feedback, but a signed-in profile with no phone reached Payment. |
| Delivery | **Partial · live** | Denying location access still allowed manual entry. `000000` failed validation. `575001` returned places. The success message survived an invalid edit. |
| Review and payment selection | **Pass with UX issues · live** | Online and cash on delivery (COD) were selectable. Notification checkboxes worked. Change → Delivery → Payment preserved COD. Browser Back left checkout. |
| Online payment recovery | **Partial · local simulation** | Gateway startup error, dismissal, payment failure and verification rejection stayed in checkout with feedback. A failed script download left the next attempt stuck. |
| Submit and confirm | **Fail · local simulation** | COD and simulated successful payment verification both led to apparent success when order storage failed. |
| Actual payment, fulfilment and messaging | **Unverified** | No live charge, order, OTP, courier booking or outbound notification was made. No production order records were checked. |

**Evidence key.** “Live” means a browser interaction on the deployed site with sample data. “Local simulation” means the project’s local production build with controlled browser responses, including errors. “Code review” describes the workspace implementation. The deployed revision was not independently matched to the workspace. No live submission was needed to reproduce the local defects.

Tested in Chrome at **1440 × 900** and **390 × 844** with additional checks at **320 × 720** and **768 × 1024**. Local desktop failure captures use **1366 × 900**. Mobile results come from browser emulation. These findings do not measure conversion or substitute for a real-device or screen-reader study.

## Proposed mobile layout

**Design reference only.** The three proposed screens below use the site’s existing logo, type and product image. The 3–5 day estimate illustrates placement. Show it only when a delivery service returns that promise. Offer sign-in and receipt delivery only when connected.

![Proposed 390-pixel screens for guest contact, confirmed delivery and a ₹100 cash-on-delivery review with totals directly before the action](screenshots/proposed-steps.png)

1. **Contact** — One progress indicator, one heading and a guest form already open. Keep sign-in secondary. Use the space above the fold for the customer’s task.
2. **Delivery** — Show the current PIN result with the fee, expected arrival and an editable locality. Keep the landmark optional.
3. **Review & pay** — Show an editable contact and address, payment choices, item amount, savings, delivery, total and terms in that order. Finish with **Pay ₹100 online** or **Place order · Pay ₹100 on delivery**.

Keep a compact expandable order row at the top and one primary action within thumb reach. On short screens or with the keyboard open, leave enough bottom space for the last field and errors. On desktop, keep the right-hand summary visible as the form scrolls.

## Order completion

### P0 · The receipt can appear even when the store has no saved order

**Local simulation.** With one 500 g pack at ₹160 delivered, both order requests returned HTTP 503. COD still emptied the bag, displayed an order ID and advanced tracking to step 2. Reloading preserved that apparent success. A simulated positive payment verification followed by failed storage also led to confirmation. This establishes a failure mode. It does not establish how many live orders, if any, were lost.

![Local simulation after both order saves failed. The page thanks the shopper, shows ₹160 and an order number, and says Being prepared](screenshots/local-failed-save.png)

**Cause.** The shop context creates an ID, starts an unawaited write, clears the bag and stores a local order. The page then sends a second, differently shaped request and redirects. The API expects the first request’s top-level name and phone fields. The second nests them under `orderData` and would receive 400 under that contract. A simulated 200 followed by 400 looked identical to two failures. Two attempts do not establish two saved records.

**Change first**

- Replace both submissions with one awaited checkout operation. Give each attempt a stable retry key. Return the persisted order ID and status. Duplicate clicks, retries and gateway events must apply order, stock and coupon changes once.
- For COD, clear the bag only after a successful save. A known failure should keep the bag and address with **“We couldn’t save your order. Your bag is ready to try again.”**
- For an uncertain online result, retain a server reference and show **“We’re checking your payment. Please don’t pay again.”** Provide status lookup and help. Reconcile before offering another charge.
- Load confirmation and tracking from the saved record. Start at **Order received** and advance only on fulfilment events. Remove shopper-controlled tracking previews. Only offer delivery messages that the store can actually send.

**Code** · `app/shop/flow-pages.tsx:406–452,474–477,533–548,866–898` · `app/shop/shop-context.tsx:424–487` · `app/api/admin/orders/route.ts:20–55` · `app/lib/admin-store.ts:361–387`

### P0 · Connect the payment to the exact order being bought

**Code review.** The gateway creation route takes the browser’s amount. The verification route checks the payment signature, but the reviewed flow does not show a stored checkout being matched to its gateway order, expected amount, currency and captured payment. The store’s order route separately accepts submitted totals.

**Change.** Reprice the selected packs, quantities, stock, coupon and shipping on the server. Save that quote and a pending checkout before opening Razorpay. Associate the gateway order ID with it. Verify against the stored ID, match the amount and currency, and confirm capture before marking the order paid. Reconcile delayed events even if the shopper closes the tab. Follow [Razorpay’s integration steps](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/) and [webhook guidance](https://razorpay.com/docs/webhooks/).

**Code** · `app/api/razorpay/create-order/route.ts:18–46` · `app/api/razorpay/verify/route.ts:10–44` · `app/api/admin/orders/route.ts:20–55`

## Contact

### P1 · Too much page before the first input

**Live desktop, 1440 × 900.** A shopper can check the pack, price, delivery and total alongside the form. Keep this arrangement. The step count appears in a pill, the progress indicator and the form heading. Remove the pill and repeated number, then reduce the gap above the form.

![Desktop guest checkout showing the three repeated progress indicators and the helpful adjacent ₹160 order summary](screenshots/03-details-1440.png)

**Live phone, 390 × 844.** The bag keeps the total and action together. Checkout loses that advantage. The first screen includes a shopping header, breadcrumb, large headline, three progress cues and three full-width account choices. Only one input fits completely.

| Bag · retain the bottom bar | Checkout · first screen |
| --- | --- |
| ![Bag with a sticky ₹160 total and Continue to checkout button](screenshots/02-bag-390.png) | ![Contact first screen with full name near the bottom and the mobile input out of view](screenshots/03-details-390.png) |

On this phone the name, mobile and email inputs began **763, 853 and 942 px** from the document top. Continue began at **1,127 px** and the summary total at **1,571 px**. Aim for all three inputs and Continue to fit at 390 × 844 with normal text size and the keyboard closed. Allow natural scrolling at larger font sizes.

**Code** · `app/shop/flow-pages.tsx:589–674` · `app/shop/shop.module.css:3052–3161,3376–3408,5282–5298`

### P0 · Separate guest checkout from verified sign-in

| Live · Google selection | Live · phone code selection |
| --- | --- |
| ![Google sign-in displays a preview notice and leaves the guest fields in place](screenshots/live-google.png) | ![Phone OTP mode displays Mobile number twice, with Send code above the contact form](screenshots/live-otp.png) |

**Observed.** Google sign-in displays preview text without completing sign-in. Phone OTP repeats the same mobile value across two inputs. A shopper cannot tell which identity has been verified.

**Code review.** The send route creates a local code, can request a separate Supabase challenge and includes the local verification code in its response. Checkout can prefill it. The verifier checks the local store. This makes phone ownership unreliable and the SMS may differ from the expected code. No live code was requested. The order path also marks a guest authenticated in browser state, including after failed storage.

**Change.** Keep guest checkout available. Hide unconnected sign-in choices until ready. Use one phone field and one provider for sending and verifying, with expiry and resend limits. Keep codes out of responses and logs. Only a verified session should unlock an account. Separate temporary guest data from account history and clear it on sign-out or account switch. See [Supabase phone login](https://supabase.com/docs/guides/auth/phone-login).

**Code** · `app/api/auth/send-otp/route.ts:22–47` · `app/api/auth/verify-otp/route.ts:18` · `app/shop/flow-pages.tsx:201–250,648–666` · `app/shop/shop-context.tsx:424–487`

### P1 · Validate actual digits and keep contact details editable

| Live · invalid phone | Live · payment review |
| --- | --- |
| ![123 in the mobile field, followed by email and explanatory copy before the phone error](screenshots/live-phone-error.png) | ![Payment review with the customer’s phone and address under one Change control](screenshots/09-payment-390.png) |

- **Guest.** `123` correctly triggered an alert, but focus stayed on Continue. The error appeared below a different field and explanatory copy. `--------` passed the current character-count test. Normalize supported country prefixes and separators, then validate the actual number on both client and server.
- **Returning customer.** A [local signed-in test without a phone](screenshots/local-missing-phone.png) reached Payment. The save route requires a phone. The visible Change control returns to Delivery. Offer separate **Edit contact** and **Edit address** actions. Require missing details before the payment step regardless of session status.
- **Accessible recovery.** Keep the alert, add a specific error below each affected field, set `aria-invalid` and reference the message through `aria-describedby`. Focus the first invalid input. Use the relevant mobile keyboard and autocomplete tokens. Follow [W3C form feedback guidance](https://www.w3.org/WAI/tutorials/forms/notifications/).

**Visual detail.** Placeholder text `#a39a8e` against white measures about **2.77∶1**. Darken it to at least **4.5∶1** for normal text per [WCAG text contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html). Darken the pale field edges as well. Use 16 px form text and aim for 44 px touch areas on Use current location, Change and Check, measured around 27, 36 and 40 px high. The 44 px figure is a design target. [WCAG’s minimum target criterion](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) has a different threshold and exceptions.

**Code** · `app/shop/flow-pages.tsx:190–199,352–375,572–586,655–668` · `app/shop/shop-context.tsx:285–302` · `app/shop/shop.module.css:3479–3497`

## Delivery

### P1 · A valid-looking PIN can produce a false delivery promise

| Live · check 575001 | Live · return via Change and edit to 57 |
| --- | --- |
| ![PIN lookup suggests several areas and automatically fills Falnir as the landmark](screenshots/live-locality.png) | ![Two digits in the PIN field with a message below promising confirmed express coverage](screenshots/11-edit-390.png) |

**Live.** The lookup populated Mangalore and Karnataka, then selected Falnir without asking. A customer in another locality could miss that change. After returning from Payment and shortening the PIN to `57`, the page still promised express coverage. The next step did reject the incomplete PIN.

**Local simulation.** A [lookup outage](screenshots/local-pin-down.png) produced an express coverage promise. An empty result still said “PIN confirmed.” In a second test, I delayed the response for `575001`, typed `560001` and edited the street. The older result overwrote the newer address data. The field and confirmation below it now refer to different PINs.

![Local delayed response showing 560001 in the field while the result says Delivering to Mangalore, Karnataka 575001](screenshots/local-race.png)

**Fix the states separately**

| State | Expected behavior |
| --- | --- |
| PIN changed or incomplete | Clear old confirmation, derived suggestions and delivery estimate immediately. Retain manually entered street and landmark. |
| Lookup pending | Announce “Checking delivery…” and ignore or cancel responses for older inputs. Merge only fields that have not since been edited. |
| Places returned | Suggest city, state and locality. Let the shopper choose an area. Keep landmark separate. |
| Store can deliver | Verify the current PIN, fee, arrival range and COD eligibility with the store’s shipping rules. Recheck before submission. |
| Unsupported or lookup unavailable | Distinguish “We don’t deliver here yet” from “We couldn’t check delivery. Try again.” Allow editing and retry, with no unsupported promise. |

**Code review.** A postal directory returns place names. The step currently accepts a six-digit format and sets confirmation independently of the lookup result. A store shipping decision is still needed.

**Code** · `app/shop/flow-pages.tsx:253–306,380–404,713–750`

## Review and payment

### P1 · The mobile action comes before the cost breakdown

**Live, 250 g pack.** The online button includes ₹100. COD only says “Place my order.” Both appear before the breakdown and terms. A shopper can commit without seeing that ₹35 of a ₹100 order is delivery.

| Online · amount on the button | COD · total below both actions |
| --- | --- |
| ![Razorpay action with ₹100 appears before the order summary heading](screenshots/live-pay-bottom.png) | ![Place my order and Back appear above the ₹65 item, ₹35 delivery charge, ₹100 total and terms](screenshots/live-cod-bottom.png) |

| Viewport and payment option | Action starts | Summary total starts | Interpretation |
| --- | ---: | ---: | --- |
| [320 px phone](screenshots/live-320-pay.png) · online | 1,369 px | 1,817 px | Total 448 px below action |
| 390 px phone · online | 1,205 px | 1,653 px | Total 448 px below action |
| [390 px phone](screenshots/10-cod-all-390.png) · COD | 1,177 px | 1,625 px | Total 448 px below action |
| [768 px tablet](screenshots/live-tablet.png) · online | 1,116 px | 638 px | Total visible in side column |

Positions are measured vertically from the document top. The checkout fitted the measured widths without horizontal overflow. At 320 px the search icon crowds the logo, and the first step label wraps.

**Change.** Put the full breakdown and terms above the final control in reading order. Show the amount and when payment is due on both actions. Reduce the repeated list of payment brands and group optional updates behind a short summary. Keep the selected method after edits, but check eligibility again if the address changes. Match keyboard order to the visual order.

**Code** · `app/shop/flow-pages.tsx:779–859` · `app/shop/shop.module.css:3581,5282–5298,5832`

### P1 · A failed gateway download can disable retry

**Local simulation.** When the Razorpay script failed to load, the first attempt showed an error. The second stayed disabled on “Opening Razorpay…” during the 2.5-second observation. Only one download had been attempted. The loader attaches new listeners to an already failed script, whose error event has passed.

![Local payment retry after a blocked gateway download, with Opening Razorpay still displayed](screenshots/local-stalled.png)

Remove failed script elements, reset the cached loading state, enforce a timeout and re-enable the button. A known failure before payment should let the shopper retry the download or choose COD. If payment may already have occurred, check its status first.

**Code** · `app/shop/flow-pages.tsx:140–158,479–564`

### P1 · Back and refresh break the journey

**Live.** From Payment, browser Back returned to the Byadagi product page. Refresh while editing delivery returned the guest to step one with the name retained. The site’s own Change control worked, which makes the browser behavior especially surprising.

Track the current step in browser history. Restore only a valid draft and return to the earliest incomplete step when something has changed. Keep personal data out of URLs. On a step change, focus its heading so keyboard and screen-reader users know where they are.

**Code** · `app/shop/flow-pages.tsx:187,376,402,612–621`

## Pricing

### P0 · Item prices and discounts can disagree with the amount due

**Live baseline.** Byadagi Chilli Powder showed the expected amounts for both packs. The following inconsistencies required controlled changes to prices or quantities.

| Case | Expected | Observed |
| --- | --- | --- |
| Live · 250 g | ₹65 + ₹35 | **₹100**, correct |
| Live · 500 g | ₹125 + ₹35 | **₹160**, correct |
| Local · catalogue changes 500 g to ₹149 | One ₹149 line and ₹184 total | **₹125 line**, ₹149 subtotal, ₹184 total |
| Local · 10% offer, then quantity 1 → 2 | ₹250 − ₹25 + ₹35 = **₹260** | ₹250 − ₹13 + ₹35 = **₹272** |

**Local catalogue change.** The summary line still reads from the static product list while the subtotal uses the updated catalogue. Unrecognized packs can disappear from the summary. Show the same server-priced lines everywhere and flag unavailable items explicitly.

![Simulated catalogue change showing one ₹125 line but ₹149 subtotal and ₹184 payable](screenshots/local-cms.png)

**Local quantity change.** Applying AMMA10 to ₹125 stored the rounded ₹13 saving. Doubling the quantity left that number unchanged, a **₹12 difference** from the 10% offer in this test. Revalidate coupons after every quantity, price or pack change. Remove the automatic AMMA10 fallback on lookup failure. Show a retry message if eligibility cannot be verified.

![Simulated two-pack bag with 10% applied yet only ₹13 deducted from ₹250](screenshots/local-discount.png)

**Code** · `app/shop/flow-pages.tsx:850–857` · `app/shop/shop-context.tsx:195–200,303–312,396–419`

### P2 · Improve entry from the shop on touch devices

**Live.** On the [390 px shop grid](screenshots/12-mobile-entry.png), quick-add was transparent with pointer events disabled until hover or focus. Tapping its location hit product information. The grid measured 396 px wide in a 390 px viewport, clipping the sort control. Opening the product and choosing Buy now worked. Show an always-visible Add or Choose size action on touch devices and allow the sort row to shrink.

**Code** · `app/shop/shop.module.css:1227–1252`

## Release checks

**P0** blocks release approval. **P1** addresses major checkout friction and recovery failures. **P2** improves shopping before checkout. Start with order storage and pricing, then payment reconciliation and identity. Ship the layout and form fixes against those reliable states.

Run the following in **staging** with a test payment account, a test inbox or phone and access to saved orders. These are acceptance criteria for the fixes.

| Priority | Test | Pass condition |
| --- | --- | --- |
| P0 | COD success, double tap, timeout, retry and refresh | Exactly one saved order and one coupon use. Receipt ID matches the store record. Confirmed failure retains the cart and shows no success. |
| P0 | Razorpay success, failed verification, tab closed after payment and repeated or delayed gateway events | One matching payment and order. No paid status until capture is confirmed. Recovery never asks for a second payment while the outcome is uncertain. |
| P0 | Edit price, remove a pack, change quantity and retry coupon validation | Line sum, discount, delivery, gateway amount and receipt agree. At the current threshold, ₹498 after discount incurs ₹35 delivery and ₹499 ships free. |
| P0 | Guest, valid OTP, expired OTP, sign-out and second account on the same device | Guest remains a guest. Only the intended account sees its data. A genuine verified code is required to sign in by phone. |
| P1 | Blank phone on a saved profile, punctuation-only number, valid formatted number | Invalid details block both payment options. The error is associated with the field and focus moves to it. |
| P1 | Rapid PIN edits, unsupported PIN, timeout and location denial | Only the newest result is used. No address is silently changed. Shipping and COD match the current PIN. |
| P1 | Block then restore the payment script, change method, go Back and refresh | Retry starts a fresh download. The correct step, entered details and eligible payment selection are retained. |
| P1 | Test 320, 390, 768 and 1440 px, keyboard only, zoom, VoiceOver and TalkBack | Total and terms precede the action. Focus stays visible. Errors are announced. Controls remain usable with the keyboard open. |
| P1 | Submit a test order with each offered notification channel | Only selected channels send the intended update. The customer cannot advance tracking manually. |
| P2 | Shop grid on a touch-only device | Add or Choose size is visible and operable. The sort row stays within the viewport. |

**Handoff.** The relative screenshot links work when the `screenshots` folder stays beside this Markdown file. The proposed screens are design references. The audit makes no changes to checkout behavior.

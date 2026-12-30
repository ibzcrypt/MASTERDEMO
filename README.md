# HaltonPeak Climate Co. demo

A static, client-side HVAC website for Halton and Peel. No build step or external services are required. Open `index.html` directly, or serve this directory over HTTP. For GitHub Pages, choose **Settings → Pages → Deploy from a branch**, select `main` and `/ (root)`, and save. Relative paths also support project subpaths.

## Rebranding and data

Open **Demo settings** in the footer to change the displayed brand, accent and city/review preset. Settings persist locally when browser storage is available; **Reset demo** clears them and restores the estimate and forms. For a permanent rebrand, update the default brand in `assets/app.js` and the initial HTML. Replace the illustrative house artwork and sample content as appropriate. Verify licensing and insurance before publishing.

The site reads `config/ontario-trades.json` for the default deposit and `demo-data/sample-hvac-oakville.json` for the first furnace line item (Good) and quote subtotal (Better). Best adds $1,200 to the sample subtotal. Other service prices are illustrative multipliers of those package prices. Missing, invalid or inaccessible data falls back to $4,200 / $4,900 / $6,100 and a 25% deposit; direct `file://` use always uses these fallbacks. Service areas, CAD and Ontario's 13% tax are fixed for this demo.

Prices and add-ons are per system. HST is calculated once on the subtotal, then an optional illustrative rebate is deducted, capped at the post-tax total. The deposit is a percentage of the resulting total. For example, Better furnace × 1: $4,900 subtotal + $637 HST = $5,537; a 25% deposit is $1,384.25 and the balance is $4,152.75. With the $500 illustrative rebate, total is $5,037, deposit is $1,259.25 and balance is $3,777.75. Monthly estimates divide the balance by 60, without interest or fees; they are not financing offers.

Reviews, ratings, rebates, credentials and booking submissions are placeholders. Nothing is sent or published; quote copy, download and print operate locally. Replace placeholder content and connect real services only after obtaining appropriate permissions.

## Manual QA

- Check navigation, service cards, layout and sticky actions on desktop and mobile.
- Filter reviews by each city, including Brampton's empty state; preview a review and dismiss the dialog with Escape.
- Change services, packages, quantity, add-ons, deposit and rebate; check the example calculations above and the live summary.
- Open each dialog, check keyboard focus stays inside and returns to the opener, and test close buttons and Escape.
- Validate booking fields; copy and download text and JSON, and print the quote sheet. Confirm no booking is sent.
- Change demo settings, reload, then reset; test both HTTP/subpath hosting and opening `index.html` via `file://`.

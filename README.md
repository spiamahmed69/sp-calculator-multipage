# SP Calculator — multi-page static SEO version

Bengali-first calculator platform: **82 calculators in 11 categories**, rebuilt as
separate real pages (one HTML file per page) so search engines can index each
calculator separately. Base URL: https://sp-calc-bd.netlify.app

## What is inside

- **103 pages** — home, /calculators/ (search + category filters), /categories/
  + 11 separate category pages, all **82 calculator pages** at root slugs
  (/ssc-gpa-calculator/, /emi-calculator/, …), /favorites/, /history/,
  /about/, /privacy/, /terms/, /contact/, /developer/
- **sitemap.xml** — 103 URLs; **robots.txt** at root
- Every page: unique title/meta description, keywords (incl. "SP Siam Ahmed
  project", "sp siam ahmed", "md siam", "md siam project", "nlith agency"),
  canonical, Open Graph, JSON-LD (WebPage + Organization + Person)
- Footer on every page: "Project by Nlith Agency" (https://nlith-agency.netlify.app/)
  + "Developer: SP Siam Ahmed, CEO Nlith Agency"
- Design (structure/UI-UX only, from the live reference — no text copied):
  dark-mode-first navy (#0B1220, cards #16233F), blue→cyan gradient accent,
  blue→violet CTA, floating pill header, Hind Siliguri font, light mode toggle

## How the calculators work

- One shared engine: `assets/js/app.js` — all maths runs in the visitor's
  browser; nothing is sent to a server.
- The scientific calculator uses a **shunting-yard parser — no `eval()`**.
- GPA/CGPA pages have dynamic add/remove subject rows (grade point + credit).
- Favourites and history use localStorage only, in the visitor's own browser.
  **History starts empty** — it is filled only by the visitor's own
  calculations. (The reference site pre-seeds 3 demo history entries dated
  22/11/2026; those were deliberately NOT copied.)
- Dark/light theme toggle, search, category filter chips, FAQ accordions,
  related calculators, breadcrumbs, copy-result button.

## Regenerate

```bash
python3 build.py   # regenerates all HTML + sitemap.xml + robots.txt
```

## Honest limits

- **VAT / tax rates are user-entered.** No fixed rate is presented as official;
  the pages say to check NBR's published information. The tax page is a
  simplified flat-rate estimate, not the official slab calculation.
- **BCS / government job age limit 32** is labelled as the current rule to
  verify against the official circular before applying.
- **Bigha varies by region.** The land converters use the Dhaka-region
  convention (1 bigha = 33 decimal = 20 katha = 14,400 sq ft) and say so on
  the Bigha page.
- **Currency converter uses a user-entered exchange rate.** There is no live
  rate feed and none is claimed.
- **Health results (BMI/BMR/calorie/water) are educational estimates**, not
  medical advice — labelled on the pages and in the footer.
- **Contact form is demo-only** — it says so when submitted; no message is sent.
- No fake ratings, reviews, counts, history entries, or "24-hour reply"
  promise. No ranking or indexing promise is made anywhere.
- The 6 near-identical Bangladesh land converters have distinct descriptions
  and examples instead of identical copy.
- Countdown timer ticks in the browser; it does not send notifications.

## Verification (local, 2026-11-28)

- 103 HTML files; sitemap's 103 URLs all resolve to real files.
- Automated check of all 103 pages: every page has title / canonical /
  JSON-LD / Nlith footer / "SP Siam Ahmed project" keywords; **0 bad pages,
  0 broken internal links**; no link to sp-siam-ahmed.netlify.app; no Google
  Search Console verification tag.
- Local HTTP server: all 20 sampled URLs returned **200** (home, calculators,
  categories, category page, SSC GPA, scientific, EMI, age, BMI, bigha,
  currency, favourites, history, about, developer, sitemap, robots, CSS, JS,
  countdown).
- Engine tests (Node, DOM stub): **46/46 passed** — EMI, simple/compound
  interest, discount, VAT, GPA/CGPA (5.00 and 4.00 scales), GPA target,
  combined GPA, conversions, age + age-limit, percentage, fraction, ratio,
  average, quadratic, log, power, matrix, statistics, date difference,
  leap year, length/temperature/land/bigha converters, currency, taka-paisa,
  BMI, BMR, water, triangle/circle area, Pythagoras, time duration, date
  addition, working days, tax, salary, investment, scientific parser
  (incl. sin(30)+2^10 and division-by-zero error).
- Live-browser end-to-end check of the deployed site is still the parent's
  step after Netlify deploy (this build was verified locally only).

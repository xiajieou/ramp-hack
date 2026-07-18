# CONTRACTS.md — Canonical Names & Numbers

> **This file wins.** Every other document in `/docs`, and eventually the code, must use these exact
> names, shapes, and numbers. If another doc disagrees with this file, that doc is wrong.
> Change something here first, then propagate.

---

## 1. Product decisions (final)

| Decision | Verdict | Why |
|---|---|---|
| Auth / user accounts | **CUT** | Single hardcoded demo user. Login screens kill hackathon demos and add zero judging value. |
| 9-entity schema (Users, PolicyDocuments, AIExtractions, versioning…) | **CUT → 7 lean models** | Versioning and extraction audit tables are enterprise cosplay. Store `sourceText` + `aiExtracted` + `confidence` directly on the rule row. |
| Separate Node backend | **CUT** | Next.js route handlers only. One deployable. |
| Redis / queues / microservices | **CUT** (already correctly cut in the idea) | — |
| Foreign transaction fees | **CUT from engine v1** | Field exists on the model, engine ignores it. Mention in Q&A prep only. |
| Merchant offers (Amex Offers etc.) | **CUT** | A whole scraping problem. Future vision slide only. |
| Real payment interception | **CUT** (already cut) | Simulator framing is correct. |
| User-editable point valuations | **CUT from UI** | Seeded defaults with a visible "assumptions" footnote. Judges may ask; answer is "editable post-MVP." |
| AI terms extraction (Feature 1) | **KEEP — hero feature** | This is the OpenAI-track story: unstructured policy text → validated structured rules → deterministic engine. Human-in-the-loop review screen is part of the feature, not a compromise. |
| Merchant classification (Feature 2) | **KEEP** | Cheap, demos live typing well, has a clean fallback story. |
| Deterministic reward engine | **KEEP — the credibility core** | AI never touches money math. Explanations are template-generated, not LLM-generated. |
| Spending caps with split-rate math | **KEEP** | Produces the single most convincing demo beat (see §9, Beat 3). |
| Rotating quarterly categories | **KEEP (simplified)** | `requiresActivation` boolean + seeded `activated=true`. No per-period activation UI. |
| Signup bonus modeling | **ADD — the demo twist** | Marginal-value attribution makes a big purchase flip the recommendation dramatically. See §5. |
| Savings dashboard | **KEEP (computed from seed)** | Computed from seeded `Purchase`/`Recommendation` rows, never hardcoded strings. |
| Demo-failure insurance (golden cached AI responses) | **ADD** | Live OpenAI call on stage with a cached fallback behind a 6s timeout. |

**Demo-data disclaimer (must appear in README, SPEC, and the UI footer):** all card reward
structures, point valuations, and bonuses are *illustrative demo data*, not verified issuer terms.

---

## 2. Tech stack (final)

- **Next.js 15** (App Router) + **TypeScript (strict)** + **Tailwind CSS v4**; shadcn/ui primitives allowed but restyled per §10
- **Prisma** ORM + **PostgreSQL** (local: Docker `docker compose up -d db`; deployed: Supabase)
- **OpenAI SDK** with **structured outputs** (`zodResponseFormat` / `.parse`) — extraction: `gpt-5-mini`; classification: `gpt-5-nano` (pin whatever the current cheap+fast tier is at build time)
- **Zod** schemas in `lib/schemas.ts`, shared by API routes and client
- **Vitest** for engine unit tests
- **framer-motion** for the two sanctioned animations (§10)
- Deploy: **Vercel + Supabase**; demo runs from **localhost** with the deployed URL as backup

---

## 3. Money & naming conventions

- All money is **integer cents** (`amountCents`, `valueCents`). Never floats for storage; engine may compute in float cents internally and round **only at display**. Comparisons use unrounded values.
- Points are computed as `points = (amountCents / 100) × earnRate`.
- **Unified value formula:** `valueCents = (amountCents / 100) × earnRate × pointValueCents`, where cashback cards have `pointValueCents = 1.0` and `earnRate` = percent (Citi 2% → earnRate 2), points cards have `earnRate` = points-per-dollar and `pointValueCents` = cents-per-point (Amex Gold: earnRate 4, pointValueCents 1.2).
- JSON keys: `camelCase`. Slugs: `kebab-case`. DB: Prisma default naming.
- Engine is **pure and deterministic**: no `Date.now()` inside — the current date is passed in as `PurchaseInput.date`. No LLM calls inside. Ties broken by lower annual fee, then alphabetical `productSlug`.

---

## 4. Category enum (canonical, closed set)

```
dining | grocery | gas | travel_flights | travel_hotels | transit |
streaming | online_retail | drugstore | entertainment | other
```

Plus the pseudo-category **`all`**, valid only on `RewardRule.category` (flat-rate cards like Citi
Double Cash). A rule applies to a purchase iff `rule.category === purchase.category || rule.category === 'all'`.

---

## 5. Reward engine contract

Files: `lib/engine/types.ts`, `lib/engine/score.ts`, `lib/engine/explain.ts`, tests `lib/engine/score.test.ts`.

```ts
type Category = /* §4 */;

interface PurchaseInput {
  merchant: string;
  category: Category;
  amountCents: number;
  date: Date;               // injected, never Date.now() inside the engine
}

interface WalletSnapshot {  // assembled by the API layer from Prisma
  cards: WalletCardSnapshot[];
}

interface WalletCardSnapshot {
  walletCardId: string;
  productSlug: string;
  productName: string;
  rewardCurrency: 'points' | 'cashback';
  pointValueCents: number;
  annualFeeCents: number;
  rules: RuleSnapshot[];
  signupBonus?: {
    requiredSpendCents: number;
    spendToDateCents: number;
    bonusValueCents: number;
    windowEndsAt: Date;
  };
  capUsage: Record<string, number>; // ruleId -> usedCents for the current periodKey
}

interface RuleSnapshot {
  ruleId: string;
  category: Category | 'all';
  earnRate: number;          // points-per-dollar OR percent (see §3)
  capCents?: number;
  capPeriod?: 'month' | 'quarter' | 'year';
  fallbackRate?: number;     // earnRate after cap exhausted (default 1)
  requiresActivation: boolean;
  activated: boolean;
}

type LineItemKind = 'base' | 'cap_overflow' | 'signup_bonus';

interface ScoreLineItem {
  kind: LineItemKind;
  valueCents: number;        // unrounded float cents
  explanation: string;       // deterministic template output, e.g. "4x points on grocery ($1.20/100 pts)"
}

interface CardScore {
  walletCardId: string;
  productSlug: string;
  totalValueCents: number;
  lineItems: ScoreLineItem[];
  capped: boolean;                       // true if any cap limited the base rate
  badge?: 'completes_bonus' | 'cap_stretch';
}

// Returns scores for ALL wallet cards, sorted descending by totalValueCents.
function scorePurchase(input: PurchaseInput, wallet: WalletSnapshot): CardScore[];
```

**Scoring algorithm (locked):**

1. **Rule selection.** For each card, candidate rules = applicable (§4) ∧ (`!requiresActivation || activated`). Score *every* candidate with steps 2–3 and keep the highest-value one (a capped 5% rule can lose to an uncapped 2% rule — the engine must pick by value, not by earnRate).
2. **Base value with cap split.** If the chosen rule has a cap:
   `remaining = max(0, capCents − capUsage[ruleId])`,
   `atRate = min(amountCents, remaining)`, `overflow = amountCents − atRate`.
   Base line: `(atRate/100) × earnRate × pointValueCents`.
   If `overflow > 0`: add `cap_overflow` line `(overflow/100) × fallbackRate × pointValueCents` and set `capped = true`. If `0 < remaining < capCents` and the card still wins on a cap-limited rule, set badge `cap_stretch`.
3. **Signup bonus attribution.** If the card has a bonus with `spendToDateCents < requiredSpendCents`:
   `remainingRequired = requiredSpendCents − spendToDateCents`,
   `bonusCents = min(amountCents, remainingRequired) × (bonusValueCents / requiredSpendCents)`.
   Add as `signup_bonus` line. If `spendToDateCents + amountCents ≥ requiredSpendCents`, set badge `completes_bonus`.
   *Rationale (must appear in explanations): every dollar toward an unmet bonus carries the bonus's amortized per-dollar value; this is why optimizers say "put all spend on the new card until the bonus is done."*
4. **Sort** by `totalValueCents` desc; tie-break annual fee asc, then `productSlug` asc.
5. **Explanations** are deterministic templates in `explain.ts`. The LLM never writes them.

**Baseline for savings math:** the demo user's declared habit card is Citi Double Cash
(`DemoUser.defaultCardSlug = 'citi-double-cash'`). `baselineValueCents` = value of the purchase on
that card. Uplift = chosen − baseline.

---

## 6. Prisma schema (canonical model & field names)

```prisma
model CardProduct {
  id              String   @id @default(cuid())
  slug            String   @unique          // "amex-gold"
  name            String                    // "Amex Gold"
  issuer          String                    // "American Express"
  network         String                    // "amex" | "visa" | "mastercard"
  rewardCurrency  String                    // "points" | "cashback"
  pointValueCents Float                     // 1.2 for Amex MR; 1.0 for cashback
  annualFeeCents  Int      @default(0)
  artColor        String                    // hex used by CardVisual
  ftfPct          Float    @default(0)      // present, unused by engine v1
  rules           RewardRule[]
  walletCards     WalletCard[]
}

model RewardRule {
  id                 String  @id @default(cuid())
  productId          String
  product            CardProduct @relation(fields: [productId], references: [id])
  category           String                 // Category | "all"
  earnRate           Float
  capCents           Int?
  capPeriod          String?                // "month" | "quarter" | "year"
  fallbackRate       Float?
  requiresActivation Boolean @default(false)
  activated          Boolean @default(true) // demo simplification
  sourceText         String?                // raw snippet the rule came from
  aiExtracted        Boolean @default(false)
  confidence         Float?
}

model WalletCard {
  id          String   @id @default(cuid())
  productId   String
  product     CardProduct @relation(fields: [productId], references: [id])
  addedAt     DateTime @default(now())
  signupBonus SignupBonus?
  capUsages   CapUsage[]
}

model SignupBonus {
  id                 String   @id @default(cuid())
  walletCardId       String   @unique
  walletCard         WalletCard @relation(fields: [walletCardId], references: [id])
  requiredSpendCents Int
  spendToDateCents   Int
  bonusValueCents    Int
  windowEndsAt       DateTime
}

model CapUsage {
  id           String @id @default(cuid())
  walletCardId String
  walletCard   WalletCard @relation(fields: [walletCardId], references: [id])
  ruleId       String
  periodKey    String                       // "2026-Q3", "2026-07"
  usedCents    Int    @default(0)
  @@unique([walletCardId, ruleId, periodKey])
}

model MerchantCache {
  id         String @id @default(cuid())
  name       String @unique                 // normalized lowercase
  category   String
  confidence Float
  source     String                         // "seed" | "ai"
}

model Purchase {
  id             String   @id @default(cuid())
  merchant       String
  category       String
  amountCents    Int
  createdAt      DateTime @default(now())
  recommendation Recommendation?
}

model Recommendation {
  id                 String  @id @default(cuid())
  purchaseId         String  @unique
  purchase           Purchase @relation(fields: [purchaseId], references: [id])
  chosenWalletCardId String
  chosenValueCents   Int
  baselineValueCents Int                    // value on the demo user's habit card (Citi DC)
  scores             Json                   // CardScore[] snapshot for the reveal screen
  followed           Boolean @default(true)
}
```

No `User` model. The demo user is a constant in `lib/demo-user.ts`
(`{ name: "Alex", defaultCardSlug: "citi-double-cash" }`).

---

## 7. API contract (Next.js route handlers)

| Route | Method | Request body | Response (200) |
|---|---|---|---|
| `/api/wallet` | GET | — | `{ cards: WalletCardDetail[] }` (product, rules, signupBonus, capUsage) |
| `/api/wallet` | POST | `{ productSlug }` | `{ walletCardId }` — adds card with catalog-seeded rules |
| `/api/wallet/[walletCardId]` | DELETE | — | `{ ok: true }` |
| `/api/rules/extract` | POST | `{ productSlug, termsText }` | `{ draftRules: DraftRule[], model: string, warnings: string[], cached: boolean }` |
| `/api/rules/commit` | POST | `{ productSlug, rules: DraftRule[] }` | `{ ruleIds: string[] }` |
| `/api/merchants/classify` | POST | `{ merchant }` | `{ category, confidence, source: 'cache' \| 'ai' \| 'fallback' }` |
| `/api/purchases` | POST | `{ merchant, amountCents, category? }` | `{ purchaseId, recommendation: CardScore, alternatives: CardScore[], baselineValueCents, merchantResolution: { category, confidence, source } }` |
| `/api/purchases/[id]` | PATCH | `{ followed: boolean }` | `{ ok: true }` |
| `/api/insights` | GET | — | `{ purchasesOptimized, monthUpliftCents, monthOptimalCents, monthBaselineCents, annualizedUpliftCents, topCardSlug, series: { date, upliftCents }[] }` |

`DraftRule = { category, earnRate, capCents?, capPeriod?, fallbackRate?, requiresActivation, confidence, sourceSnippet }`

Rules: `POST /api/purchases` resolves category via (explicit `category` param) → MerchantCache →
OpenAI classify → fallback. If classify confidence `< 0.7`, respond with `source: 'fallback'`,
category `other`, and the UI asks the user to confirm a category before scoring. Errors:
`{ error: { code, message } }` with proper status codes. All bodies validated with Zod schemas from
`lib/schemas.ts`: `CategorySchema`, `DraftRuleSchema`, `ExtractRequestSchema`,
`ClassifyResponseSchema`, `PurchaseRequestSchema`, `RecommendationResponseSchema`.

---

## 8. AI integration contract

Files: `lib/ai/openai.ts` (client), `lib/ai/extract-rules.ts`, `lib/ai/classify-merchant.ts`,
`lib/ai/goldens.ts` (demo insurance).

- **Extraction** (`gpt-5-mini`): system prompt instructs extraction ONLY — no advice, no math; output
  constrained to `z.array(DraftRuleSchema)` via structured outputs. Unknown/ambiguous text → lower
  `confidence` + a `warnings[]` entry, never a guess presented as fact. Extracted rules are ALWAYS
  shown in `RuleReviewTable` for human confirmation before `rules/commit`. That review step is
  pitched as a feature (auditability), not a limitation.
- **Classification** (`gpt-5-nano`): returns `{ category, confidence }` constrained to the §4 enum;
  result cached to `MerchantCache` with `source: 'ai'`.
- **Demo insurance:** `goldens.ts` maps `sha256(normalized input)` → canned response for the exact
  demo inputs (§9). Every AI call races a **6-second timeout**; on timeout/error, return the golden
  if the input matches, else surface a friendly retry. Response includes `cached: boolean`.
- **Cost:** entire demo < $0.50. No fine-tuning, no embeddings, no RAG — say this proudly in Q&A.

---

## 9. Seed data & locked demo math

**Wallet at demo start:** Amex Gold, Chase Freedom Flex, Citi Double Cash. (Sapphire Preferred is
added live during Beat 4.) Demo date context: **July 2026, periodKey `2026-Q3`**.

| Product (slug) | Currency | pointValueCents | Annual fee | Rules (earnRate) | artColor |
|---|---|---|---|---|---|
| `amex-gold` | points | 1.2 | $325 | dining 4x; grocery 4x (cap $25,000/yr, fallback 1); travel_flights 3x; all 1x | `#B48A3C` |
| `chase-freedom-flex` | cashback | 1.0 | $0 | grocery 5 (rotating: requiresActivation, activated, cap **$1,500/quarter**, fallback 1); dining 3; drugstore 3; all 1 | `#1A3C6E` |
| `citi-double-cash` | cashback | 1.0 | $0 | all 2 | `#3B4252` |
| `chase-sapphire-preferred` | points | 1.25 | $95 | travel_flights 2x; travel_hotels 2x; dining 3x; all 1x | `#123B70` |

**CSP signup bonus (seeded with the card when added):** 60,000 points = **$750** (`bonusValueCents 75000`),
`requiredSpendCents 400000` ($4,000), `spendToDateCents 320000` ($3,200), window ends **23 days** from demo date.

**Cap usage seed:** Freedom Flex grocery rule, periodKey `2026-Q3`, `usedCents 142000` ($1,420 of $1,500).

**MerchantCache seeds (~20):** whole foods→grocery, trader joe's→grocery, uber eats→dining,
chipotle→dining, starbucks→dining, shell→gas, chevron→gas, delta→travel_flights,
united→travel_flights, marriott→travel_hotels, uber→transit, lyft→transit, netflix→streaming,
spotify→streaming, amazon→online_retail, target→online_retail, cvs→drugstore, walgreens→drugstore,
amc→entertainment, costco→other. **Deliberately NOT seeded: "Joe's Market NYC"** (forces the live AI
path in Beat 3).

**~25 seeded July purchases** with recommendations so Insights is populated; seed script computes
uplift from real engine output vs Citi-DC baseline, targeting **≈ $47 month uplift / ≈ $560 annualized**.

### Locked demo beats & arithmetic (verifiers: recompute these)

**Beat 1 — AI extraction (hero feature).** Paste Freedom Flex terms (exact demo text lives in
`goldens.ts` and docs/10-DEMO.md) → 4 draft rules appear in `RuleReviewTable` with confidence and
source snippets → human confirms → committed.

**Beat 2 — Whole Foods $120 (grocery, cache hit).**
- Amex Gold: (12000/100)×4×1.2 = **576¢ = $5.76** ← winner
- Freedom Flex: cap remaining $80 → (8000/100)×5×1.0 = 400¢, overflow $40 → (4000/100)×1×1.0 = 40¢ → **$4.40**, `capped`
- Citi DC: (12000/100)×2×1.0 = **$2.40** (baseline)
- Uplift vs habit: **+$3.36**

**Beat 3 — "Joe's Market NYC" $38 (live AI classify → grocery, conf ≈ 0.91).**
- Freedom Flex: min($38, $80 cap remaining) all at 5% → **$1.90** ← winner, badge `cap_stretch`
- Amex Gold: (3800/100)×4×1.2 = 182.4¢ → **$1.82**
- Citi DC: **$0.76**
- *The money moment: the engine flips to Freedom Flex to milk the last $80 of the 5% cap — an
  8-cent margin no human computes at a register. Say exactly that.*

**Beat 4 — Add Sapphire Preferred (catalog quick-add), then Delta flight $850.**
- CSP: base (85000/100)×2×1.25 = 2125¢ = $21.25; bonus min(85000, 80000) × (75000/400000 = 0.1875) =
  15000¢ = $150.00 → **$171.25** ← winner, badge `completes_bonus` (3200+850 ≥ 4000)
- Amex Gold: (85000/100)×3×1.2 = **$30.60**
- Citi DC: **$17.00**; Freedom Flex: **$8.50**
- *Reveal copy: "This purchase completes your 60,000-point bonus — 23 days left."*

**Beat 5 — Insights.** "25 purchases optimized · **+$47.12** this month vs your old habit ·
**≈ $565** annualized." (Exact figures come from the seed engine run; keep the ≈$47/≈$560 order of magnitude.)

---

## 10. Frontend contract

**Routes:** `/` (Wallet), `/purchase` (New Purchase), `/insights` (Insights). `AppShell` sidebar:
wordmark "Wallet Autopilot", nav items Wallet / New Purchase / Insights, demo-user chip at bottom.

**Components (canonical names):** `AppShell`, `CardVisual`, `WalletGrid`, `AddCardDialog` (tabs:
"From catalog" / "Paste terms"), `TermsExtractor`, `RuleReviewTable`, `PurchaseForm`,
`MerchantBadge`, `RecommendationReveal`, `ScoreBreakdown`, `AlternativeRow`, `BonusProgress`,
`StatTile`, `UpliftChart`, `EmptyState`.

**Design tokens:**

| Token | Value |
|---|---|
| `paper` (app bg) | `#F7F6F3` warm off-white |
| `surface` | `#FFFFFF` |
| `ink` | `#16181D` |
| `muted` | `#6B7280` |
| `accent` | `#0E5D4A` deep billfold green |
| `accentSoft` | `#E7F2EE` |
| `gold` (winner badge) | `#B98A2F` |
| `danger` | `#B42318` |
| `border` | `#E5E7EB`, 1px |
| Radius | 12px cards, 8px controls |
| Type | **Fraunces** (display/headlines) + **Inter** (UI); `tabular-nums` on every money figure |

**Anti-"AI-slop" rules (hard):** no purple/violet gradients, no glassmorphism, no emoji in UI copy,
no dark-mode-by-default hero, no meaningless decorative charts. Light theme only. `CardVisual` =
1.586:1 aspect ratio, flat issuer `artColor` with a *subtle* metallic sheen, chip + network mark +
last-4 placeholder — it should look like a card, not a gradient rectangle.

**Motion (exactly two moments, framer-motion):**
1. `RecommendationReveal`: winner card springs forward/scales up, alternatives settle beneath, dollar
   value counts up once.
2. `RuleReviewTable`: extracted rules stagger in as they're parsed.
Nothing else animates.

**Money display:** always `$X.XX`; points shown as `480 pts · $5.76`.

---

## 11. Repo layout (canonical)

```
app/
  layout.tsx  page.tsx            # Wallet
  purchase/page.tsx  insights/page.tsx
  api/wallet/route.ts  api/wallet/[walletCardId]/route.ts
  api/rules/extract/route.ts  api/rules/commit/route.ts
  api/merchants/classify/route.ts
  api/purchases/route.ts  api/purchases/[id]/route.ts
  api/insights/route.ts
components/                        # §10 names, one file each
lib/
  schemas.ts  demo-user.ts  money.ts
  engine/{types,score,explain}.ts  engine/score.test.ts
  ai/{openai,extract-rules,classify-merchant,goldens}.ts
prisma/schema.prisma  prisma/seed.ts
docs/                              # this documentation suite
docker-compose.yml                 # local postgres
```

**Commands:** `pnpm dev` · `pnpm db:push` (prisma db push) · `pnpm db:seed` · `pnpm test` (vitest) ·
`pnpm lint`.

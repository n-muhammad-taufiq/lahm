# Customer Mobile Design Notes

## App Read

Lahm Customer is a Chennai consumer-commerce app for local shoppers. Use the approved white and teal cross-application design system, with outlet/product imagery leading discovery. iOS and Android are first-class; web is best-effort. Posture: unified brand with platform-safe behavior.

## Design Dials

- `DESIGN_EXPRESSION: 4` — branded-native content using the approved Lahm tokens.
- `MOTION_INTENSITY: 2` — native route transitions and restrained press feedback.
- `VISUAL_DENSITY: 6` — compact discovery feed matching the approved category-results design.

Token source: `design_phase_outputs/lahm_cross_application_design_system (2).md`, `design_phase_outputs/ui_designs/design_system.md`, and `frontend/apps/customer/src/constants/customer-design-tokens.ts` (Manrope UI typography). Do not define a second palette or type scale here.

## Navigation Read

- Primary destinations: Home, Orders, Account via the shared 3-tab shell (`src/app/(tabs)/_layout.tsx`); `orders.tsx` and `account.tsx` are interim stubs until their approved screens are built.
- Home is `/` (`(tabs)/index.tsx`); category card → push `/category/[category]`; search bar and `See all` / `Browse all` / `View merchants` links → push `/search`.
- Category Results location affordance → push `/location`; Android/system back and the header back affordance pop to the previous screen.
- Search Results & Filters (`/search`) location affordance → push `/location`; product or outlet result → push `/outlet/[outletId]`; back pops to Home.
- Food result Cedar & Hearth · Adyar → push `/outlet/[outletId]`; storefront location affordance → push `/location`; back returns to Category Results or Search Results.
- Location can also be opened from Home. Category Results and Search Results cover the Home tab bar and do not create a nested tab bar.
- Sheets: `filter-sort` bottom sheet presented on `/search` (no internal navigation; reset/apply local filter and sort state).
- Product option selection and View Cart remain visual controls until their approved option and cart screens are implemented. The current Cedar & Hearth menu and Search Results fixtures are temporary Stitch fixtures.
- Other outlet storefronts await their approved screen fixtures.
- Deep links: `/category/:category`, `/outlet/:outletId`, `/search`, and `/location`; a cold-start category route has a fallback to Home.
- Android back: default stack pop. Core discovery path takes one tap from Home to category results or search and one further tap to Location or Storefront.

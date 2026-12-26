import type { SearchOutletItem, SearchProductItem } from '../types';

// Temporary Stitch fixtures matching design_phase_outputs/ui_designs/customer/lahm_search_results_filters.html.
export const searchProductsFixture: SearchProductItem[] = [
  {
    id: 'saffron-lamb-mandi',
    outletId: 'al-marwa',
    name: 'Saffron Lamb Mandi',
    outlet: 'Al-Marwa Kitchen · Adyar',
    category: 'Food',
    price: 380,
    available: true,
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrBTdRoJpl9VaLRlbHxMWMswwxU6eb1zUB-taxDYDWLWndiKEddIJ2gLGEpgbHXcW19bji7n7jYDoPHE1gKk-PEC-sEInsjd0g_3m51pcCntQpLXXfrfYcJnWMTfHZRDsEB2RPHC0LqAe058V4Umz3fvxwpPPq49fTEbFWtiXvD00972i9iFgemsl0CffL-UjUXreCIq9xTo3FhESWbbarmPQeLhEbzUnGRkX6eOzZ0tG7fJnLqE6VbN3Q',
    alt: 'Saffron Lamb Mandi',
  },
  {
    id: 'herb-chicken-shawarma',
    outletId: 'cedar-hearth',
    name: 'Herb Chicken Shawarma',
    outlet: 'Cedar & Hearth · Adyar',
    category: 'Food',
    price: 210,
    available: true,
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrAAb_yMf0PNCjxFc2BGNxgi0DUFCYQ-nghMIH4Oq9UzjL5qRKb6wrS6HcxoL56xHiTFZXrRCPazoNv9H4MWkrOjHMWIPtOLBASZzeR2vySDj_uDgMnRBlDfFVS-DlQE_kcrcIfALGQ5CwjAMyxFLXxxz0aqtTgENpUm8zJIbd4NCJpTdLQMd6xtqTtcIUfnhhKawTr0JBgEuEs8EN62lSQvOb09rP9I3bGKjYb_0qqI5yWAAN04cvp7bnrFfW3P',
    alt: 'Herb Chicken Shawarma',
  },
  {
    id: 'herb-cut-pack',
    outletId: 'crescent-cuts',
    name: 'Herb Cut Pack',
    outlet: 'Crescent Culinary Cuts · Adyar',
    category: 'Meat',
    price: 560,
    available: true,
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrAnQRrKZWrYVk0B1CqW8ulAlMgqwgHfLoqywj55H2uhhaGfsISxIpN4hjfNLcZeSNFGSWJ62hcoCIYds7yjyHHmpk2mVxeTUGiPWKvgtYPpdGy7jklwM9-IWFUdNcIdlF0h-k3BWvnWX2eBb1RVqaiQa2jj21Ssh8Qj8_hh2b5ILMRxiQA_7Gu7NANO6GFRvnMi5GTRz4On_0kMc0pOqDXbP2sH0JW62ZGN6W8uCwPzilLLab7PDOPwCiE',
    alt: 'Wrapped halal butcher parcel with rosemary',
  },
  {
    id: 'ivory-linen-abaya',
    outletId: 'noora-studio',
    name: 'Ivory Linen Abaya',
    outlet: 'Noora Modest Studio · Adyar',
    category: 'Clothing',
    price: 2450,
    available: false,
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrCWRRFMYVkI1ISmfxfjyjZKj2n6RfTSpors-RrcCD9HGT3EboyBufxlYihCy8nUqM3jg-JbMNHfWGWTHKS_9jG-HP5yW0CXSaV4cSjQpkipz2yLbEWh2Exldfj8bx3S2IikyYyJovkWaJni6_24HuzO4Mk6wRWOR3U50Bu-rdseL6oQmoNS9pL4PxkAjUw-5mFdy2wVLJMQJeizpQoJGzy0Vh-VQNoVNuuAPurqjFevaP5iDZrzoYS64NtYSiU',
    alt: 'Tailored ivory linen abaya',
  },
  {
    id: 'mutton-curry-cut',
    outletId: 'barakah-butcher',
    name: 'Mutton Curry Cut',
    outlet: 'Al-Barakah Butcher · Mylapore',
    category: 'Meat',
    price: 490,
    available: true,
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrAnQRrKZWrYVk0B1CqW8ulAlMgqwgHfLoqywj55H2uhhaGfsISxIpN4hjfNLcZeSNFGSWJ62hcoCIYds7yjyHHmpk2mVxeTUGiPWKvgtYPpdGy7jklwM9-IWFUdNcIdlF0h-k3BWvnWX2eBb1RVqaiQa2jj21Ssh8Qj8_hh2b5ILMRxiQA_7Gu7NANO6GFRvnMi5GTRz4On_0kMc0pOqDXbP2sH0JW62ZGN6W8uCwPzilLLab7PDOPwCiE',
    alt: 'Wrapped halal butcher parcel',
  },
  {
    id: 'pistachio-kunafa',
    outletId: 'noor-bakery',
    name: 'Pistachio Kunafa',
    outlet: 'Noor Bakery · T. Nagar',
    category: 'Food',
    price: 220,
    available: true,
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrAObCXGMw2fRKogmgWnCp6wTFOAY6mywSeC5mBI5ZtaISLca3xNVGm8cKlY7838ja1SisV9PrJ3xTXogLXha40xtd7RuaNxFVRy304XMKMT93FbTRH_D7gYxphryWpxD7q0IseTCejXMCn7QMtDTnXiIKKz-qrOKYN9Fl6UD1TFhYR5ayDaiSNPoJBSOKWmDatm4P0ppBnRLo7VEojVy8v-k09cxw6t7FPIsdVEuF7o0Bu1EOf6Cdn9zUJGBajknw',
    alt: 'Pistachio Kunafa pastry',
  },
];

export const searchOutletsFixture: SearchOutletItem[] = [
  {
    id: 'cedar-hearth',
    name: 'Cedar & Hearth · Adyar',
    category: 'Food',
    delivery: '20-30 min delivery',
    open: true,
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrBqfoagEVEikLtGlCChTtUCVhV5eUjcMPjG4KnH-qEwKGVEc9A2ocyQAGzHzD7Cja3ClL0g89XVVKx5MCrPFa0SER6Lr556n8I6uIbjmr1khW-KTMZ27PVb2oWfpPmuFRyUmx3hMvRHz0Yi61wflYGxfBWp1_XwKA1J9fXBa3Yet4dCekoJcM5EkwjnYbC4jLl5E7aFMUEAH4upNwhcEv2LEVIwpEv-EhP1m0WXpuaI-6NvoOK3phLRfTbL26AZbw',
    alt: 'Cedar and Hearth kitchen counter',
  },
  {
    id: 'al-marwa',
    name: 'Al-Marwa Kitchen · Adyar',
    category: 'Food',
    delivery: '25-35 min delivery',
    open: true,
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrBTdRoJpl9VaLRlbHxMWMswwxU6eb1zUB-taxDYDWLWndiKEddIJ2gLGEpgbHXcW19bji7n7jYDoPHE1gKk-PEC-sEInsjd0g_3m51pcCntQpLXXfrfYcJnWMTfHZRDsEB2RPHC0LqAe058V4Umz3fvxwpPPq49fTEbFWtiXvD00972i9iFgemsl0CffL-UjUXreCIq9xTo3FhESWbbarmPQeLhEbzUnGRkX6eOzZ0tG7fJnLqE6VbN3Q',
    alt: 'Al-Marwa Kitchen Saffron Lamb Mandi',
  },
  {
    id: 'crescent-cuts',
    name: 'Crescent Culinary Cuts · Adyar',
    category: 'Meat',
    delivery: 'Same-day delivery',
    open: true,
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrAnQRrKZWrYVk0B1CqW8ulAlMgqwgHfLoqywj55H2uhhaGfsISxIpN4hjfNLcZeSNFGSWJ62hcoCIYds7yjyHHmpk2mVxeTUGiPWKvgtYPpdGy7jklwM9-IWFUdNcIdlF0h-k3BWvnWX2eBb1RVqaiQa2jj21Ssh8Qj8_hh2b5ILMRxiQA_7Gu7NANO6GFRvnMi5GTRz4On_0kMc0pOqDXbP2sH0JW62ZGN6W8uCwPzilLLab7PDOPwCiE',
    alt: 'Crescent Culinary Cuts butcher parcel',
  },
  {
    id: 'noora-studio',
    name: 'Noora Modest Studio · Adyar',
    category: 'Clothing',
    delivery: 'Opens at 10:00 AM',
    open: false,
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrCWRRFMYVkI1ISmfxfjyjZKj2n6RfTSpors-RrcCD9HGT3EboyBufxlYihCy8nUqM3jg-JbMNHfWGWTHKS_9jG-HP5yW0CXSaV4cSjQpkipz2yLbEWh2Exldfj8bx3S2IikyYyJovkWaJni6_24HuzO4Mk6wRWOR3U50Bu-rdseL6oQmoNS9pL4PxkAjUw-5mFdy2wVLJMQJeizpQoJGzy0Vh-VQNoVNuuAPurqjFevaP5iDZrzoYS64NtYSiU',
    alt: 'Noora Modest Studio linen abaya',
  },
  {
    id: 'barakah-butcher',
    name: 'Al-Barakah Butcher · Mylapore',
    category: 'Meat',
    delivery: 'Same-day delivery',
    open: true,
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrAJOgMEJeoGSq7PPOGyOa1JS6l6vRdefdJLjZHb82kIZmv0xCbn4k_ke5FF3gmOnq-Q1dmQW8MtxlqVRAkKBEU4VLuhx6mH-3iZ-n-K5UlZcGtz67_4-UBitBd2CBoz9rui86oyhxMvCZ61RqBP98PEY0r3OD9O5LhtCOL-pA9vQozrJdMy9LodSlBfYwtxqrS40AvVXwEsYxwolXuJbCKI7JexRlXX8JgSxBsVKQtLkBGMYXX9PvX8KXEdJTI',
    alt: 'Al-Barakah Butcher counter',
  },
];

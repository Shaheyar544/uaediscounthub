export type GuideOffer = {
  name: string
  shortName: string
  slug: string
  asin: string
  model: string
  capacity: string
  pick: string
  summary: string
  reference?: { price: number; retailer: string; url: string; checkedOn?: string; note?: string }
}

export type ComparisonGuide = {
  title: string
  category: string
  intro: string
  verdict: string
  cover?: string
  coverAlt?: string
  useCover?: boolean
  offers: [GuideOffer, GuideOffer]
  specs: { title: string; values: [string, string] }[]
}

export const GUIDE_PRICE_DATE = '2026-12-18'

const comparisons: Record<string, ComparisonGuide> = {
  'nutricook-smart-pot-eko-vs-instant-pot-duo-6-uae': {
    title: 'Nutricook Eko vs Instant Pot Duo 6',
    category: 'Multicookers',
    intro: 'A 6-litre value pick and a familiar 5.7-litre favourite. Here’s what your money buys and which one fits the way you cook.',
    verdict: 'Start with the Nutricook if it still costs less with UAE warranty coverage. Consider the Duo if you already use its recipes and the delivered prices are close.',
    cover: '/blog/multicooker-weeknight.webp',
    coverAlt: 'A bowl of rice and chickpeas on a kitchen counter',
    offers: [
      { name: 'Nutricook Smart Pot Eko', shortName: 'Nutricook Eko', slug: 'nutricook-smart-pot-eko-1000-watts', asin: 'B083JFGQ25', model: 'NC-SPEK6', capacity: '6 L', pick: 'Best value', summary: 'For weeknight dal, rice and batch cooking on a tighter budget.', reference: { price: 269, retailer: 'Nutricook UAE', url: 'https://nutricookworld.com/products/eko' } },
      { name: 'Instant Pot Duo 6', shortName: 'Instant Pot Duo 6', slug: 'instant-pot-duo6-1000w-7in1-smart', asin: 'B08496LTD5', model: 'INP-112-0027-01', capacity: '5.7 L', pick: 'Best for Duo recipes', summary: 'For cooks who already use Duo recipes or want its yogurt setting.', reference: { price: 499, retailer: 'Crate & Barrel UAE', url: 'https://www.crateandbarrel.me/en-ae/product/instantpot-duo-electric-pot-cooker-6qt57l/INP-112-0027-01_CNB', note: 'Stock unconfirmed' } },
    ],
    specs: [
      { title: 'Capacity', values: ['6 L', '5.7 L'] },
      { title: 'Power & pot', values: ['1,000 W · stainless steel', '1,000 W · stainless steel'] },
      { title: 'Everyday modes', values: ['Pressure cook, sauté, steam, slow cook and rice', 'Pressure cook, sauté, steam, slow cook and rice'] },
      { title: 'Standout', values: ['Bean/lentil and biryani programs', 'Yogurt mode and Duo recipe compatibility'] },
      { title: 'Warranty to check', values: ['2 years listed by Nutricook', '12 months on the tracked UAE listing'] },
    ],
  },
  'ninja-air-fryer-pro-47l-vs-max-pro-62l-uae': {
    title: 'Ninja Air Fryer 4.7L vs 6.2L',
    category: 'Air fryers',
    intro: 'Two single-basket Ninjas. See how much extra cooking room the MAX PRO gives you, and when the smaller fryer earns its place on the counter.',
    verdict: 'Choose the 6.2L MAX PRO if it costs the same or less and fits your kitchen. Go with the 4.7L when you cook small portions and the smaller footprint or a better price matters more.',
    offers: [
      { name: 'Ninja Air Fryer PRO 4.7L', shortName: 'Ninja PRO 4.7L', slug: 'ninja-air-fryer-pro-47l-single', asin: 'B0DJF76CYV', model: 'AF140ME', capacity: '4.7 L', pick: 'For smaller portions', summary: 'An everyday fryer for one or two portions and kitchens short on counter space.' },
      { name: 'Ninja Air Fryer MAX PRO 6.2L', shortName: 'Ninja MAX PRO 6.2L', slug: 'ninja-air-fryer-max-pro-62l', asin: 'B0DJF77CTV', model: 'AF180ME', capacity: '6.2 L', pick: 'For family batches', summary: 'A larger square drawer for spreading out food, with extra cooking presets.' },
    ],
    specs: [
      { title: 'Basket', values: ['4.7 L single drawer', '6.2 L single square drawer'] },
      { title: 'Cooking modes', values: ['Air Fry, Roast, Reheat, Dehydrate', 'Air Fry, Max Crisp, Roast, Bake, Reheat, Dehydrate'] },
      { title: 'Where it fits', values: ['Side dishes, leftovers and smaller portions', 'Larger single-layer batches and shared meals'] },
      { title: 'What to check', values: ['Counter depth with the drawer open', 'Body width, rear clearance and usable basket area'] },
      { title: 'Warranty', values: ['Confirm the UAE seller’s warranty', 'Confirm the UAE seller’s warranty'] },
    ],
  },
  'hyperx-cloud-iii-wired-vs-cloud-iii-s-wireless-uae': {
    title: 'HyperX Cloud III Wired vs Cloud III S Wireless',
    category: 'Gaming headsets',
    intro: 'The cable is the obvious difference. Platform support, charging and how far you sit from the screen are the ones that decide what to buy.',
    verdict: 'Choose the wired Cloud III for Xbox or a desk setup where a cable is easy to live with. Pay extra for the Cloud III S Wireless if you actually use its dongle or Bluetooth on supported devices.',
    offers: [
      { name: 'HyperX Cloud III Wired', shortName: 'Cloud III Wired', slug: 'hyperx-cloud-iii-gaming-headset-blackred', asin: 'B0C3BV19Q3', model: '727A9AA', capacity: 'Black / Red', pick: 'For the desk or Xbox', summary: 'A straightforward wired headset with a detachable mic and no charging routine.' },
      { name: 'HyperX Cloud III S Wireless', shortName: 'Cloud III S Wireless', slug: 'hyperx-cloud-iii-s-wireless-gaming', asin: 'B0F6NYQTJP', model: 'Cloud III S', capacity: 'Black / Red', pick: 'For wireless flexibility', summary: 'Use 2.4 GHz with the USB dongle for gaming, or Bluetooth on compatible devices.' },
    ],
    specs: [
      { title: 'Connection', values: ['3.5 mm and USB adapters', '2.4 GHz USB dongle and Bluetooth'] },
      { title: 'Xbox', values: ['Use the 3.5 mm controller jack', 'Xbox is not on HyperX’s compatibility list'] },
      { title: 'Drivers & mic', values: ['53 mm angled drivers and detachable mic', '53 mm angled drivers and detachable mic'] },
      { title: 'Battery', values: ['No battery to charge', 'Up to 120 h on 2.4 GHz or 200 h on Bluetooth, per HyperX'] },
      { title: 'Best setup', values: ['Desk or controller within cable reach', 'Couch gaming and multiple supported devices'] },
    ],
  },
  'nespresso-inissia-vs-dolce-gusto-genio-s-plus-uae': {
    title: 'Nespresso Inissia vs Dolce Gusto Genio S Plus',
    category: 'Coffee machines',
    intro: 'Think about the cup you make most mornings. These machines use different pods, and the running cost can matter more than the price on the box.',
    verdict: 'Choose Inissia if you prefer Nespresso Original espresso and add your own milk. Choose Genio S Plus if you want Dolce Gusto’s broader pod menu. Price the exact capsules you’ll actually drink before choosing.',
    offers: [
      { name: 'Nespresso Inissia', shortName: 'Nespresso Inissia', slug: 'nespresso-inissia-coffee-machine-by-nespresso', asin: 'B019AW2OY8', model: 'D40', capacity: 'Black', pick: 'For espresso and lungo', summary: 'A compact machine for Nespresso Original capsules and simple black coffee.' },
      { name: 'Dolce Gusto Genio S Plus', shortName: 'Genio S Plus', slug: 'delonghi-nescafe-dolce-gusto-genio-s-plusedg315bpod-capsule-coffee-machine', asin: 'B08C7P7WLG', model: 'EDG315.B', capacity: 'Black', pick: 'For a wider pod menu', summary: 'Choose from Dolce Gusto espresso, longer coffees and milk-based recipes.' },
    ],
    specs: [
      { title: 'Pod system', values: ['Nespresso Original', 'NESCAFÉ Dolce Gusto'] },
      { title: 'Daily drink', values: ['Espresso and lungo', 'Espresso, longer drinks and compatible milk-drink pods'] },
      { title: 'Milk', values: ['Use your own milk or a separate frother', 'Some recipes use a separate milk capsule'] },
      { title: 'Example espresso pod', values: ['Volluto: AED 3.50 per capsule', 'Espresso Intenso: about AED 2.24 per capsule'] },
      { title: 'Before checkout', values: ['Check for an included frother if you want one', 'Check pack size and the number of drinks per box'] },
    ],
  },
  'ps5-digital-vs-nintendo-switch-2-mario-kart-uae': {
    title: 'PS5 Digital vs Nintendo Switch 2',
    category: 'Gaming consoles',
    intro: 'One is made for the TV, the other can leave it. Compare a UAE PS5 Digital listing and a Switch 2 Mario Kart World bundle before deciding where you want to play.',
    verdict: 'Buy the PS5 Digital if your favourite games are on PlayStation and you mostly play on a TV. Buy Switch 2 if handheld play or Mario Kart is the point. Confirm the exact bundle contents before paying.',
    offers: [
      { name: 'PlayStation 5 Digital Edition', shortName: 'PS5 Digital', slug: 'playstation-5-digital-console', asin: 'B0CS3P48C2', model: 'Slim Digital', capacity: 'UAE listing', pick: 'For TV gaming', summary: 'A digital-first PlayStation console for playing on a TV or monitor.', reference: { price: 1899, retailer: 'Virgin Megastore UAE', url: 'https://www.virginmegastore.ae/en/gaming/playstation-hardware-accessories/playstation-consoles/sony-playstation-ps5-digital-edition-slim-console---cfi-2016b01/p/356161', note: 'CFI-2016B01 reference listing. Stock unconfirmed.' } },
      { name: 'Nintendo Switch 2 + Mario Kart World', shortName: 'Switch 2 Bundle', slug: 'nintendo-switch-2-console-bundle-with', asin: 'B0FMYM4CBL', model: 'Mario Kart World bundle', capacity: 'UAE listing', pick: 'For handheld and shared play', summary: 'Play on the TV or handheld. Verify whether the included game is a download or a cartridge.', reference: { price: 2399, retailer: 'Jumbo UAE', url: 'https://www.jumbo.ae/nintendo-switch-2-gaming-console-mario-kart-world.html', note: 'Jumbo listing showed out of stock. Bundle format can vary.' } },
    ],
    specs: [
      { title: 'Play modes', values: ['TV or monitor', 'Handheld, tabletop and docked TV'] },
      { title: 'Game format', values: ['Digital games; compatible Slim drive sold separately', 'Switch 2 game cards and downloads'] },
      { title: 'Included game', values: ['No game promised with the standalone listing', 'Mario Kart World; verify download or cartridge'] },
      { title: 'Storage', values: ['Check the exact revision and capacity at checkout', '256 GB internal; microSD Express expansion'] },
      { title: 'Budget extras', values: ['Games, second DualSense, online play if needed', 'Games, extra controllers, microSD Express if needed'] },
    ],
  },
}

export function getComparisonGuide(slug: string): ComparisonGuide | undefined {
  return Object.hasOwn(comparisons, slug) ? comparisons[slug] : undefined
}

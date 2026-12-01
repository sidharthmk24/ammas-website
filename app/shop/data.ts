export type PackSize = {
  label: string;
  grams: number;
  price: number;
};

export type PantryProduct = {
  id: string;
  name: string;
  shortName: string;
  description: string;
  image: string;
  secondaryImage: string;
  images?: string[];
  imageAlt: string;
  category: string;
  label: string;
  price: number;
  packSizes: PackSize[];
  origin: string;
  ingredients: string;
  ammaTip: string;
  pairsWith: string[];
};

function sizes(priceFor500g: number): PackSize[] {
  return [
    { label: "250 g", grams: 250, price: Math.ceil(priceFor500g / 2 / 5) * 5 },
    { label: "500 g", grams: 500, price: priceFor500g },
    { label: "1 kg", grams: 1000, price: priceFor500g * 2 },
  ];
}

export const products: PantryProduct[] = [
  {
    id: "byadagi-chilli-powder",
    name: "Byadagi Chilli Powder",
    shortName: "Byadagi chilli",
    description:
      "A mellow, naturally vibrant chilli powder made for the colour and warmth of everyday coastal cooking.",
    image: "/figma/b0b3c.png",
    secondaryImage: "/home-page/chillie-powder.png",
    imageAlt: "Amma’s Recipes Byadagi chilli powder pack",
    category: "Spice Powders",
    label: "Family favourite",
    price: 125,
    packSizes: sizes(125),
    origin: "Inspired by the kitchens of coastal Karnataka",
    ingredients: "Byadagi chillies",
    ammaTip: "Bloom it gently in warm oil to bring out its colour before adding the rest of your masala.",
    pairsWith: ["Roasted Coriander Powder", "Garlic Chutney Powder"],
  },
  {
    id: "grated-coconut",
    name: "Grated Coconut",
    shortName: "Grated coconut",
    description:
      "A handy kitchen staple for chutneys, curries and the little finishing touches that make a meal feel like home.",
    image: "/figma/f8195.png",
    secondaryImage: "/figma/5b5fc.png",
    imageAlt: "Amma’s Recipes grated coconut pack",
    category: "Kitchen Staples",
    label: "Everyday essential",
    price: 100,
    packSizes: sizes(100),
    origin: "Made for everyday home cooking",
    ingredients: "Coconut",
    ammaTip: "Add a spoonful to chutney just before serving for a fresh, soft texture.",
    pairsWith: ["Byadagi Chilli Powder", "Garlic Chutney Powder"],
  },
  {
    id: "roasted-coriander-powder",
    name: "Roasted Coriander Powder",
    shortName: "Roasted coriander",
    description:
      "Aromatic coriander, roasted with care and ground for a warm, rounded flavour in curries and dry roasts.",
    image: "/figma/9e2b7.png",
    secondaryImage: "/home-page/coriander-powder.png",
    imageAlt: "Amma’s Recipes roasted coriander powder pack",
    category: "Spice Powders",
    label: "Small-batch roast",
    price: 150,
    packSizes: sizes(150),
    origin: "Inspired by the kitchens of coastal Karnataka",
    ingredients: "Roasted coriander seeds",
    ammaTip: "Stir it into the pan after the onions soften so its aroma stays gentle and full.",
    pairsWith: ["Byadagi Chilli Powder", "Garlic Chutney Powder"],
  },
  {
    id: "garlic-chutney-powder",
    name: "Garlic Chutney Powder",
    shortName: "Garlic chutney",
    description:
      "A savoury, gently fiery chutney powder for quick meals, warm dosas and the busy days in between.",
    image: "/figma/3395a.png",
    secondaryImage: "/home-page/garlic-chutney-powder.png",
    imageAlt: "Amma’s Recipes garlic chutney powder pack",
    category: "Chutney Powders",
    label: "Quick meal helper",
    price: 80,
    packSizes: sizes(80),
    origin: "Made for everyday home cooking",
    ingredients: "Garlic, chilli and carefully chosen spices",
    ammaTip: "Mix with a few drops of oil and spread over a hot dosa for a quick, flavourful bite.",
    pairsWith: ["Grated Coconut", "Byadagi Chilli Powder"],
  },
];

export const categories = [
  { name: "All the good things", slug: "all", description: "A little something for every meal." },
  { name: "Spice Powders", slug: "spice-powders", description: "Warm, familiar flavours for your everyday cooking." },
  { name: "Chutney Powders", slug: "chutney-powders", description: "Easy ways to bring a little more flavour to the table." },
  { name: "Kitchen Staples", slug: "kitchen-staples", description: "Thoughtful helpers for the home kitchen." },
];

export function productById(id: string) {
  return products.find((product) => product.id === id);
}

export function categoryBySlug(slug: string) {
  return categories.find((category) => category.slug === slug);
}

export function formatPrice(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

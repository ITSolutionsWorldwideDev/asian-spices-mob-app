import type { ImageSource } from "expo-image";

export const CATEGORY_IMAGE_ASSETS = {
  spices: require("@/assets/images/category-spices.jpg"),
  spicesAlt: require("@/assets/images/category-spices-alt.jpg"),
  spicesWide: require("@/assets/images/These-are-the-spices-used-in-Asian-cooking-01-1200x1500.jpg"),
  foods: require("@/assets/images/category-foods.jpg"),
  foodsAlt: require("@/assets/images/category-foods-alt.jpg"),
  kitchen: require("@/assets/images/category-kitchen.jpg"),
  kitchenAlt: require("@/assets/images/category-kitchen-alt.jpg"),
  supplements: require("@/assets/images/herbal-food-supplements-menu.jpg"),
  hair: require("@/assets/images/herbal-hair-products-menu.jpg"),
  skin: require("@/assets/images/herbal-skin-products-menu.jpg"),
  health: require("@/assets/images/health-benefits-menu.jpg"),
} as const;

export type CategoryMetaDefinition = {
  image: ImageSource;
  emoji: string;
  description: string;
};

// Web-aligned master category definitions matching asian-spices-web/data/categoryContent.ts
export const WEB_CATEGORY_MAP: Record<string, CategoryMetaDefinition> = {
  beverages: {
    image: { uri: "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&q=80&w=1000" },
    emoji: "☕",
    description: "Teas, coffees, juices, syrups and refreshing drinks",
  },
  biscuits: {
    image: { uri: "https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🍪",
    description: "Crispy biscuits, cookies, rusks and bakery treats",
  },
  "biscuits-cookies-rusk": {
    image: { uri: "https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🍪",
    description: "Crispy biscuits, cookies, rusks and bakery treats",
  },
  flour: {
    image: { uri: "https://images.unsplash.com/photo-1586444248902-2f64eddc13df?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🌾",
    description: "Wheat flour, gram flour, rice flour and specialty grains",
  },
  "gram-flour": {
    image: { uri: "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🌾",
    description: "Pure besan for snacks, pakoras and traditional cooking",
  },
  "wheat-flour": {
    image: { uri: "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🌾",
    description: "Freshly milled whole wheat chakki atta for soft rotis",
  },
  "other-flour-products": {
    image: { uri: "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🌾",
    description: "Corn flour, semolina, sooji and specialty flours",
  },
  "herbal-food-supplements": {
    image: CATEGORY_IMAGE_ASSETS.supplements,
    emoji: "🌿",
    description: "Traditional herbal capsules, powders and wellness teas",
  },
  supplements: {
    image: CATEGORY_IMAGE_ASSETS.supplements,
    emoji: "🌿",
    description: "Traditional herbal capsules, powders and wellness teas",
  },
  "household-care": {
    image: { uri: "https://images.unsplash.com/photo-1585421514284-efb74c2b69ba?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🧼",
    description: "Everyday cleaning, washing and household essentials",
  },
  "household-and-care": {
    image: { uri: "https://images.unsplash.com/photo-1585421514284-efb74c2b69ba?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🧼",
    description: "Everyday cleaning, washing and household essentials",
  },
  "instant-foods-mixes": {
    image: { uri: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🍜",
    description: "Quick meal mixes, noodles, soups and ready-to-cook foods",
  },
  "instant-foods-and-mixes": {
    image: { uri: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🍜",
    description: "Quick meal mixes, noodles, soups and ready-to-cook foods",
  },
  "ready-to-eat": {
    image: { uri: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🍱",
    description: "Ready-to-eat meals, packaged curries and instant delights",
  },
  "ready-to-eat-meals": {
    image: { uri: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🍱",
    description: "Ready-to-eat meals, packaged curries and instant delights",
  },
  "instant-noodles": {
    image: { uri: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🍜",
    description: "Classic Asian ramen, spicy noodles and instant cups",
  },
  "quick-meals": {
    image: { uri: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🍛",
    description: "Ready-to-eat curries, biryanis and fast meal packs",
  },
  "dessert-mix": {
    image: { uri: "https://images.unsplash.com/photo-1579372786545-d24232daf58c?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🍮",
    description: "Gulab jamun, kheer, custard and sweet dessert mixes",
  },
  "lentils-beans": {
    image: { uri: "https://images.unsplash.com/photo-1515543237350-b3eea1ec8082?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🫘",
    description: "Split dals, whole pulses, beans and protein staples",
  },
  "lentils-and-beans": {
    image: { uri: "https://images.unsplash.com/photo-1515543237350-b3eea1ec8082?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🫘",
    description: "Split dals, whole pulses, beans and protein staples",
  },
  lentils: {
    image: { uri: "https://images.unsplash.com/photo-1546549032-9571cd6b27df?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🫘",
    description: "Toor dal, masoor, moong and chana dal for daily cooking",
  },
  beans: {
    image: { uri: "https://images.unsplash.com/photo-1564894809611-1742fc40ed80?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🫘",
    description: "Rajma, chickpeas, black eyed peas and whole legumes",
  },
  "oil-ghee": {
    image: { uri: "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🧈",
    description: "Pure desi ghee, mustard oil and premium cooking oils",
  },
  "oil-and-ghee": {
    image: { uri: "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🧈",
    description: "Pure desi ghee, mustard oil and premium cooking oils",
  },
  "cooking-oil": {
    image: { uri: "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🫒",
    description: "Sunflower, mustard, sesame and daily cooking oils",
  },
  ghee: {
    image: { uri: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🧈",
    description: "Aromatic pure cow & buffalo desi ghee",
  },
  "sauces-pickles-condiments": {
    image: { uri: "https://images.unsplash.com/photo-1546549032-9571cd6b27df?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🫙",
    description: "Traditional pickles, chutneys, pastes and savory sauces",
  },
  "sauces-pickles-and-condiments": {
    image: { uri: "https://images.unsplash.com/photo-1546549032-9571cd6b27df?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🫙",
    description: "Traditional pickles, chutneys, pastes and savory sauces",
  },
  chutney: {
    image: { uri: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🫙",
    description: "Mint, mango, tamarind and spicy condiment chutneys",
  },
  pickles: {
    image: { uri: "https://images.unsplash.com/photo-1515942661994-bbf6f1712a7a?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🫙",
    description: "Mango, mixed, lime and authentic spicy achar",
  },
  pastes: {
    image: { uri: "https://images.unsplash.com/photo-1551462147-3f005f1e1f14?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🫙",
    description: "Fresh ginger-garlic, tamarind and cooking pastes",
  },
  sauces: {
    image: { uri: "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🥫",
    description: "Chili sauces, soya sauce, vinegar and meal dressings",
  },
  "snacks-sweets": {
    image: { uri: "https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🍬",
    description: "Namkeen, savory snacks, traditional mithai and treats",
  },
  "snacks-and-sweets": {
    image: { uri: "https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🍬",
    description: "Namkeen, savory snacks, traditional mithai and treats",
  },
  snacks: {
    image: { uri: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🥨",
    description: "Crispy samosas, bhujia, sev and teatime munchies",
  },
  namkeen: {
    image: { uri: "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🥨",
    description: "Spicy mixture, aloo bhujia, chana dal and salted snacks",
  },
  sweets: {
    image: { uri: "https://images.unsplash.com/photo-1734807189812-f115687a2d50?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🍬",
    description: "Authentic gulab jamun, rasgulla, barfi and festival mithai",
  },
  spices: {
    image: CATEGORY_IMAGE_ASSETS.spices,
    emoji: "🌶️",
    description: "Whole spices, ground masalas, blends and seasoning mixes",
  },
  "spices-seasoning": {
    image: CATEGORY_IMAGE_ASSETS.spices,
    emoji: "🌶️",
    description: "Whole spices, ground masalas, blends and seasoning mixes",
  },
  "asian-spices-seasoning": {
    image: CATEGORY_IMAGE_ASSETS.spices,
    emoji: "🌶️",
    description: "Whole spices, ground masalas, blends and seasoning mixes",
  },
  "whole-spices": {
    image: CATEGORY_IMAGE_ASSETS.spices,
    emoji: "🌶️",
    description: "Whole cardamom, cloves, cinnamon, cumin and pepper",
  },
  "spice-mix": {
    image: CATEGORY_IMAGE_ASSETS.spicesWide,
    emoji: "🌶️",
    description: "Biryani masala, curry powder, garam masala and spice blends",
  },
  "spice-powder": {
    image: CATEGORY_IMAGE_ASSETS.spicesAlt,
    emoji: "🌶️",
    description: "Pure turmeric, red chili, coriander and cumin powders",
  },
  salt: {
    image: { uri: "https://images.unsplash.com/photo-1546549032-9571cd6b27df?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🧂",
    description: "Pink Himalayan salt, black salt and table salt",
  },
  rice: {
    image: { uri: "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🍚",
    description: "Basmati rice, sella, sona masoori and rice varieties",
  },
  "basmati-rice": {
    image: { uri: "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🍚",
    description: "Extra long fragrant basmati rice for royal biryanis",
  },
  "brown-rice": {
    image: { uri: "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🍚",
    description: "Nutrient-rich, fiber-packed whole brown rice",
  },
  "kitchen-appliance": {
    image: CATEGORY_IMAGE_ASSETS.kitchen,
    emoji: "🔪",
    description: "Cookware, grinders, dinnerware and kitchen tools",
  },
  "kitchen-appliances": {
    image: CATEGORY_IMAGE_ASSETS.kitchen,
    emoji: "🔪",
    description: "Cookware, grinders, dinnerware and kitchen tools",
  },
  "kitchen-appliances-cooking-tools": {
    image: CATEGORY_IMAGE_ASSETS.kitchen,
    emoji: "🔪",
    description: "Cookware, grinders, dinnerware and kitchen tools",
  },
  plates: {
    image: { uri: "https://images.unsplash.com/photo-1614707267537-b85aaf00c4b7?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🍽️",
    description: "Traditional stainless steel thalis, plates and dinnerware",
  },
  religious: {
    image: { uri: "https://images.unsplash.com/photo-1577083552431-6e5fd01aa342?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🪔",
    description: "Pooja essentials, incense, diyas and devotional items",
  },
  "herbal-hair-products": {
    image: CATEGORY_IMAGE_ASSETS.hair,
    emoji: "💆",
    description: "Hair oils, shampoos, hair masks and herbal hair care",
  },
  "hair-oils": {
    image: CATEGORY_IMAGE_ASSETS.hair,
    emoji: "💆",
    description: "Amla, bhringraj and Ayurvedic hair root treatment oils",
  },
  shampoos: {
    image: { uri: "https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🧴",
    description: "Sulfate-free herbal shampoos with shikakai & reetha",
  },
  "hair-masks": {
    image: { uri: "https://images.unsplash.com/photo-1527799820374-dcf8d9d4a388?auto=format&fit=crop&q=80&w=1000" },
    emoji: "💆",
    description: "Deep-conditioning herbal hair masks and spa treatments",
  },
  "herbal-skin-products": {
    image: CATEGORY_IMAGE_ASSETS.skin,
    emoji: "🧴",
    description: "Face oils, creams, cleansers and herbal skincare",
  },
  "face-oils": {
    image: { uri: "https://images.unsplash.com/photo-1608248597359-00624d567f67?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🧴",
    description: "Kumkumadi and pure botanical nourishing face oils",
  },
  cleansers: {
    image: { uri: "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🧼",
    description: "Gentle herbal face washes and clarifying cleansers",
  },
  creams: {
    image: { uri: "https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🧴",
    description: "Hydrating herbal day & night face moisturizers",
  },
  "health-benefits": {
    image: CATEGORY_IMAGE_ASSETS.health,
    emoji: "🌿",
    description: "Holistic herbal remedies and traditional wellness guide",
  },
  "weight-loss": {
    image: { uri: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🏃",
    description: "Natural herbal teas and metabolic wellness support",
  },
  capsules: {
    image: { uri: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&q=80&w=1000" },
    emoji: "💊",
    description: "Convenient daily herbal capsules for natural vitality",
  },
  tea: {
    image: { uri: "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🍵",
    description: "Aromatic green teas, herbal infusions and spiced chai",
  },
  teas: {
    image: { uri: "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&q=80&w=1000" },
    emoji: "🍵",
    description: "Aromatic green teas, herbal infusions and spiced chai",
  },
  coffee: {
    image: { uri: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&q=80&w=1000" },
    emoji: "☕",
    description: "South Indian filter coffee, chicory and roasted beans",
  },
  other: {
    image: { uri: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&q=80&w=1000" },
    emoji: "📦",
    description: "Specialty Asian grocery imports and pantry extras",
  },
  others: {
    image: { uri: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&q=80&w=1000" },
    emoji: "📦",
    description: "Specialty Asian grocery imports and pantry extras",
  },
};

// Fallback duplicate Unsplash image to avoid
const DUPLICATE_SPICE_UNSPLASH_ID = "photo-1596040033229-a9821ebd058d";

function normalizeCategoryKey(key?: string | null): string {
  return (key ?? "")
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function getCategoryMetadata(
  slugOrId?: string | null,
  name?: string | null,
): CategoryMetaDefinition {
  const normSlug = normalizeCategoryKey(slugOrId);
  const normName = normalizeCategoryKey(name);

  // 1. Exact slug match
  if (normSlug && WEB_CATEGORY_MAP[normSlug]) {
    return WEB_CATEGORY_MAP[normSlug];
  }

  // 2. Exact name match
  if (normName && WEB_CATEGORY_MAP[normName]) {
    return WEB_CATEGORY_MAP[normName];
  }

  // 3. Keyword / partial matching
  const combined = `${normSlug} ${normName}`;

  if (combined.includes("beverage") || combined.includes("drink") || combined.includes("juice") || combined.includes("syrup")) {
    return WEB_CATEGORY_MAP["beverages"];
  }
  if (combined.includes("biscuit") || combined.includes("cookie") || combined.includes("rusk")) {
    return WEB_CATEGORY_MAP["biscuits"];
  }
  if (combined.includes("flour") || combined.includes("atta") || combined.includes("besan") || combined.includes("sooji") || combined.includes("maida")) {
    return WEB_CATEGORY_MAP["flour"];
  }
  if (combined.includes("supplement") || combined.includes("capsule")) {
    return WEB_CATEGORY_MAP["herbal-food-supplements"];
  }
  if (combined.includes("household") || combined.includes("clean") || combined.includes("detergent") || combined.includes("care") && !combined.includes("hair") && !combined.includes("skin")) {
    return WEB_CATEGORY_MAP["household-care"];
  }
  if (combined.includes("instant") || combined.includes("noodle") || combined.includes("ramen") || combined.includes("quick-meal")) {
    return WEB_CATEGORY_MAP["instant-foods-mixes"];
  }
  if (combined.includes("lentil") || combined.includes("bean") || combined.includes("dal") || combined.includes("pulse") || combined.includes("chana") || combined.includes("rajma")) {
    return WEB_CATEGORY_MAP["lentils-beans"];
  }
  if (combined.includes("oil") || combined.includes("ghee")) {
    return WEB_CATEGORY_MAP["oil-ghee"];
  }
  if (combined.includes("sauce") || combined.includes("pickle") || combined.includes("condiment") || combined.includes("chutney") || combined.includes("achar") || combined.includes("paste")) {
    return WEB_CATEGORY_MAP["sauces-pickles-condiments"];
  }
  if (combined.includes("snack") || combined.includes("sweet") || combined.includes("mithai") || combined.includes("namkeen") || combined.includes("bhujia")) {
    return WEB_CATEGORY_MAP["snacks-sweets"];
  }
  if (combined.includes("spice") || combined.includes("seasoning") || combined.includes("masala") || combined.includes("curry") || combined.includes("turmeric") || combined.includes("chili")) {
    return WEB_CATEGORY_MAP["spices"];
  }
  if (combined.includes("rice") || combined.includes("basmati")) {
    return WEB_CATEGORY_MAP["rice"];
  }
  if (combined.includes("kitchen") || combined.includes("appliance") || combined.includes("cookware") || combined.includes("knife") || combined.includes("grinder") || combined.includes("thali") || combined.includes("plate")) {
    return WEB_CATEGORY_MAP["kitchen-appliance"];
  }
  if (combined.includes("religious") || combined.includes("pooja") || combined.includes("incense") || combined.includes("agarbatti") || combined.includes("diya")) {
    return WEB_CATEGORY_MAP["religious"];
  }
  if (combined.includes("hair")) {
    return WEB_CATEGORY_MAP["herbal-hair-products"];
  }
  if (combined.includes("skin") || combined.includes("face")) {
    return WEB_CATEGORY_MAP["herbal-skin-products"];
  }
  if (combined.includes("health") || combined.includes("wellness")) {
    return WEB_CATEGORY_MAP["health-benefits"];
  }
  if (combined.includes("tea") || combined.includes("chai")) {
    return WEB_CATEGORY_MAP["tea"];
  }
  if (combined.includes("coffee")) {
    return WEB_CATEGORY_MAP["coffee"];
  }
  if (combined.includes("ready") || combined.includes("meal")) {
    return WEB_CATEGORY_MAP["ready-to-eat"];
  }
  if (combined.includes("other")) {
    return WEB_CATEGORY_MAP["other"];
  }

  // Fallback default
  return {
    image: CATEGORY_IMAGE_ASSETS.foodsAlt,
    emoji: "📦",
    description: `Browse ${name || "products"}`,
  };
}

export function resolveCategoryImage(
  slugOrId?: string | null,
  name?: string | null,
  imageUrl?: string | null,
): ImageSource {
  const meta = getCategoryMetadata(slugOrId, name);

  // If a valid non-duplicate remote imageUrl is passed, honor it
  const cleanUrl = (imageUrl ?? "").trim();
  if (cleanUrl.startsWith("http://") || cleanUrl.startsWith("https://")) {
    const isDuplicateSpiceUrl = cleanUrl.includes(DUPLICATE_SPICE_UNSPLASH_ID);
    const normSlug = normalizeCategoryKey(slugOrId);
    const normName = normalizeCategoryKey(name);
    const isSpices = normSlug.includes("spice") || normName.includes("spice");

    if (!isDuplicateSpiceUrl || isSpices) {
      return { uri: cleanUrl };
    }
  }

  return meta.image;
}

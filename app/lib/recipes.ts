export type Ingredient = {
  id: string;
  name: string;
  amount: number;
  unit: string;
};

export type Recipe = {
  id: string;
  slug: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  category: string;
  tags: string[];
  prepTime: number;
  cookTime: number;
  servings: number;
  difficulty: "Easy" | "Medium";
  featured?: boolean;
  popular?: boolean;
  ingredients: Ingredient[];
  instructions: string[];
  servingSuggestions: string;
};

export const recipes: Recipe[] = [
  {
    id: "coconut-chilli",
    slug: "coconut-chilli-chutney",
    title: "Coconut Chilli Chutney",
    description:
      "A bright, gently fiery coconut chutney made the way it is at home: fresh coconut, roasted chilli and a quick crackle of curry leaves.",
    image: "/figma/5b5fc.png",
    imageAlt: "Fresh grated coconut and coconut halves in a wooden bowl",
    category: "Chutneys & Sides",
    tags: ["Quick & Easy", "Family Favorites", "Traditional Recipes"],
    prepTime: 12,
    cookTime: 4,
    servings: 4,
    difficulty: "Easy",
    featured: true,
    popular: true,
    ingredients: [
      { id: "coconut", name: "Fresh grated coconut", amount: 1, unit: "cup" },
      { id: "chilli", name: "Dried red chillies", amount: 2, unit: "" },
      { id: "tamarind", name: "Tamarind", amount: 1, unit: "teaspoon" },
      { id: "salt", name: "Fine sea salt", amount: 0.5, unit: "teaspoon" },
      { id: "oil", name: "Coconut oil", amount: 1, unit: "teaspoon" },
      { id: "mustard", name: "Mustard seeds", amount: 0.5, unit: "teaspoon" },
      { id: "curry", name: "Curry leaves", amount: 6, unit: "" },
    ],
    instructions: [
      "Add the coconut, chillies, tamarind, salt and a splash of water to a blender. Grind to a thick, slightly textured chutney.",
      "Warm the coconut oil in a small pan. Add the mustard seeds and let them pop, then add the curry leaves.",
      "Pour the tempering over the chutney and serve fresh. Add a spoonful of water if you prefer a softer consistency.",
    ],
    servingSuggestions: "Serve alongside soft idlis, dosa or warm neer dosa.",
  },
  {
    id: "ghee-roast",
    slug: "mangalorean-chicken-ghee-roast",
    title: "Mangalorean Chicken Ghee Roast",
    description:
      "A much-loved coastal classic with toasted red chillies, a little tang and the unmistakable richness of ghee.",
    image: "/recipes/ghee-roast-curry.jpg",
    imageAlt: "Mangalorean ghee roast served in a bowl with curry leaves",
    category: "Dinner",
    tags: ["Traditional Recipes", "Family Favorites"],
    prepTime: 20,
    cookTime: 35,
    servings: 4,
    difficulty: "Medium",
    featured: true,
    popular: true,
    ingredients: [
      { id: "chicken", name: "Chicken, cut into pieces", amount: 700, unit: "g" },
      { id: "ghee", name: "Ghee", amount: 3, unit: "tablespoons" },
      { id: "chillies", name: "Byadagi chillies", amount: 8, unit: "" },
      { id: "coriander", name: "Coriander seeds", amount: 2, unit: "tablespoons" },
      { id: "garlic", name: "Garlic cloves", amount: 6, unit: "" },
      { id: "tamarind", name: "Tamarind paste", amount: 1, unit: "tablespoon" },
      { id: "jaggery", name: "Jaggery", amount: 1, unit: "teaspoon" },
      { id: "yogurt", name: "Plain yogurt", amount: 0.25, unit: "cup" },
    ],
    instructions: [
      "Marinate the chicken with yogurt and a pinch of salt for at least 20 minutes.",
      "Toast the chillies and coriander until fragrant. Grind with garlic and tamarind to a smooth paste, adding a little water as needed.",
      "Heat the ghee in a heavy pan. Add the masala and cook gently until glossy and aromatic.",
      "Add the chicken and turn to coat. Cover and cook until tender, then uncover and reduce the sauce until it clings to the chicken.",
    ],
    servingSuggestions: "Finish with curry leaves and serve with neer dosa or steamed rice.",
  },
  {
    id: "idli",
    slug: "soft-steamed-idli",
    title: "Soft Steamed Idli",
    description:
      "Pillowy fermented rice cakes, steamed until tender and ready to soak up sambar and coconut chutney.",
    image: "/recipes/steamed-idlis.jpg",
    imageAlt: "Fresh idlis steaming in a traditional idli vessel",
    category: "Breakfast",
    tags: ["Family Favorites", "Traditional Recipes"],
    prepTime: 15,
    cookTime: 12,
    servings: 4,
    difficulty: "Easy",
    popular: true,
    ingredients: [
      { id: "batter", name: "Fermented idli batter", amount: 3, unit: "cups" },
      { id: "oil", name: "Neutral oil, for greasing", amount: 1, unit: "teaspoon" },
      { id: "water", name: "Water, for steaming", amount: 2, unit: "cups" },
    ],
    instructions: [
      "Bring the water in an idli steamer to a steady simmer.",
      "Lightly oil the idli moulds and spoon in the batter, leaving a little room for it to rise.",
      "Steam, covered, for 10 to 12 minutes. Rest for 2 minutes before loosening each idli with a damp spoon.",
    ],
    servingSuggestions: "Serve hot with coconut chutney and a bowl of sambar.",
  },
  {
    id: "sambar",
    slug: "amma-style-sambar",
    title: "Amma-style Sambar",
    description:
      "A comforting pot of lentils and vegetables simmered with tamarind and a fragrant homemade sambar powder.",
    image: "/recipes/food-1.jpg",
    imageAlt: "A homestyle bowl of richly spiced Indian curry",
    category: "Lunch",
    tags: ["Traditional Recipes", "Family Favorites"],
    prepTime: 15,
    cookTime: 35,
    servings: 5,
    difficulty: "Easy",
    popular: true,
    ingredients: [
      { id: "toor", name: "Toor dal", amount: 1, unit: "cup" },
      { id: "veg", name: "Mixed vegetables", amount: 2, unit: "cups" },
      { id: "tomato", name: "Tomato, chopped", amount: 1, unit: "" },
      { id: "tamarind", name: "Tamarind pulp", amount: 2, unit: "tablespoons" },
      { id: "powder", name: "Sambar powder", amount: 2, unit: "tablespoons" },
      { id: "ghee", name: "Ghee", amount: 1, unit: "teaspoon" },
    ],
    instructions: [
      "Rinse the toor dal and pressure cook with 2½ cups of water until completely soft. Mash lightly.",
      "Simmer the vegetables with the tomato, tamarind and enough water to cover until just tender.",
      "Stir in the dal and sambar powder. Simmer for 10 minutes, adjusting the salt and thickness to taste.",
      "Finish with a spoonful of hot ghee and serve while warm.",
    ],
    servingSuggestions: "Ladle over rice or serve in small bowls with idli.",
  },
  {
    id: "neer-dosa",
    slug: "mangalorean-neer-dosa",
    title: "Mangalorean Neer Dosa",
    description:
      "Paper-thin rice crepes with delicate lacy edges. A simple batter and a very hot pan are all you need.",
    image: "/recipes/food-2.jpg",
    imageAlt: "A plate of freshly made Indian rice crepes",
    category: "Breakfast",
    tags: ["Quick & Easy", "Traditional Recipes"],
    prepTime: 10,
    cookTime: 20,
    servings: 4,
    difficulty: "Medium",
    ingredients: [
      { id: "rice", name: "Raw rice, soaked", amount: 1, unit: "cup" },
      { id: "coconut", name: "Fresh grated coconut", amount: 0.25, unit: "cup" },
      { id: "water", name: "Water, or as needed", amount: 1.5, unit: "cups" },
      { id: "salt", name: "Fine sea salt", amount: 0.75, unit: "teaspoon" },
      { id: "oil", name: "Oil, for the pan", amount: 1, unit: "tablespoon" },
    ],
    instructions: [
      "Drain the soaked rice. Blend it with coconut, salt and enough water to make a very smooth, pourable batter.",
      "Heat a seasoned dosa pan until hot and lightly brush with oil.",
      "Pour a small ladle of batter onto the pan and quickly swirl it into a thin round. Cover and cook until the edges lift.",
      "Fold into quarters and keep warm while you make the remaining dosas.",
    ],
    servingSuggestions: "Enjoy with coconut chutney, vegetable curry or chicken ghee roast.",
  },
  {
    id: "biryani",
    slug: "weekend-chicken-biryani",
    title: "Weekend Chicken Biryani",
    description:
      "Fragrant rice layered with warmly spiced chicken, herbs and crisp onions for an easy family-style weekend meal.",
    image: "/recipes/food-3.jpg",
    imageAlt: "A generous bowl of fragrant spiced rice",
    category: "Dinner",
    tags: ["Family Favorites"],
    prepTime: 25,
    cookTime: 50,
    servings: 6,
    difficulty: "Medium",
    featured: true,
    ingredients: [
      { id: "chicken", name: "Chicken pieces", amount: 750, unit: "g" },
      { id: "rice", name: "Basmati rice", amount: 2, unit: "cups" },
      { id: "onion", name: "Onions, thinly sliced", amount: 2, unit: "" },
      { id: "yogurt", name: "Plain yogurt", amount: 0.5, unit: "cup" },
      { id: "ginger", name: "Ginger-garlic paste", amount: 1, unit: "tablespoon" },
      { id: "mint", name: "Mint and coriander leaves", amount: 1, unit: "cup" },
    ],
    instructions: [
      "Rinse and soak the rice for 20 minutes. Fry the onions until golden and set half aside for serving.",
      "Marinate the chicken with yogurt, ginger-garlic paste and biryani spices while the rice soaks.",
      "Parboil the rice until just tender. In a heavy pot, cook the chicken until nearly done.",
      "Layer the rice over the chicken with herbs and fried onion. Cover tightly and steam on low until cooked through.",
    ],
    servingSuggestions: "Serve with cool cucumber raita and a wedge of lime.",
  },
  {
    id: "masala-idli",
    slug: "quick-masala-idli",
    title: "Quick Masala Idli",
    description:
      "Yesterday’s idlis get a second life in a quick pan toss with onion, tomato, curry leaves and a little chilli.",
    image: "/recipes/food-4.jpg",
    imageAlt: "A homestyle Indian dish ready to serve",
    category: "Snacks",
    tags: ["Quick & Easy", "Family Favorites"],
    prepTime: 10,
    cookTime: 15,
    servings: 3,
    difficulty: "Easy",
    ingredients: [
      { id: "idli", name: "Cooked idlis, cubed", amount: 8, unit: "" },
      { id: "onion", name: "Onion, chopped", amount: 1, unit: "" },
      { id: "tomato", name: "Tomato, chopped", amount: 1, unit: "" },
      { id: "chilli", name: "Green chilli, sliced", amount: 1, unit: "" },
      { id: "oil", name: "Oil", amount: 1, unit: "tablespoon" },
      { id: "powder", name: "Byadagi chilli powder", amount: 0.5, unit: "teaspoon" },
    ],
    instructions: [
      "Cut the idlis into bite-size cubes and set aside.",
      "Heat the oil and soften the onion with the chilli. Add the tomato and cook until jammy.",
      "Stir in the chilli powder and a pinch of salt, then toss through the idli cubes until hot and coated.",
    ],
    servingSuggestions: "Finish with chopped coriander and serve with a cup of tea.",
  },
  {
    id: "akki-rotti",
    slug: "crispy-akki-rotti",
    title: "Crispy Akki Rotti",
    description:
      "A crisp-edged rice flour flatbread with green chilli, onion and herbs, pressed by hand and cooked on a griddle.",
    image: "/recipes/food-5.jpg",
    imageAlt: "A freshly cooked Indian flatbread with toasted edges",
    category: "Breakfast",
    tags: ["Traditional Recipes", "Quick & Easy"],
    prepTime: 15,
    cookTime: 18,
    servings: 4,
    difficulty: "Easy",
    ingredients: [
      { id: "flour", name: "Rice flour", amount: 2, unit: "cups" },
      { id: "onion", name: "Onion, finely chopped", amount: 1, unit: "" },
      { id: "chilli", name: "Green chillies, chopped", amount: 2, unit: "" },
      { id: "coriander", name: "Fresh coriander", amount: 0.25, unit: "cup" },
      { id: "cumin", name: "Cumin seeds", amount: 1, unit: "teaspoon" },
      { id: "water", name: "Warm water", amount: 1, unit: "cup" },
    ],
    instructions: [
      "Mix the rice flour with onion, chillies, coriander, cumin and salt.",
      "Add warm water gradually and knead to a soft dough that holds together without sticking.",
      "Pat a portion into a thin round on a lightly oiled cold pan. Make a few small holes in the centre.",
      "Cook over medium heat until crisp and golden on both sides, then repeat with the remaining dough.",
    ],
    servingSuggestions: "Serve with coconut chutney or a spoonful of homemade butter.",
  },
  {
    id: "lemon-rice",
    slug: "amma-s-lemon-rice",
    title: "Amma’s Lemon Rice",
    description:
      "A sunny, no-fuss lunch of fluffy rice, lemon, peanuts and a fragrant mustard seed tempering.",
    image: "/recipes/food-6.jpg",
    imageAlt: "A warm bowl of home-style rice with spices",
    category: "Lunch",
    tags: ["Quick & Easy", "Family Favorites"],
    prepTime: 10,
    cookTime: 15,
    servings: 4,
    difficulty: "Easy",
    ingredients: [
      { id: "rice", name: "Cooked rice, cooled", amount: 3, unit: "cups" },
      { id: "lemon", name: "Lemon juice", amount: 2, unit: "tablespoons" },
      { id: "peanuts", name: "Roasted peanuts", amount: 0.25, unit: "cup" },
      { id: "mustard", name: "Mustard seeds", amount: 1, unit: "teaspoon" },
      { id: "chilli", name: "Dried red chilli", amount: 1, unit: "" },
      { id: "turmeric", name: "Turmeric", amount: 0.25, unit: "teaspoon" },
    ],
    instructions: [
      "Warm a little oil in a wide pan. Add mustard seeds and let them pop.",
      "Add the dried chilli, peanuts and turmeric. Stir for a few seconds until fragrant.",
      "Fold in the cooled rice, then take the pan off the heat and add the lemon juice.",
      "Taste for salt and serve at room temperature or just warm.",
    ],
    servingSuggestions: "Pack it for lunch with yogurt, pickle and a few slices of cucumber.",
  },
];

export type RecipeCategory = {
  slug: string;
  name: string;
  description: string;
  image: string;
};

export const categories: RecipeCategory[] = [
  { slug: "breakfast", name: "Breakfast", description: "Slow mornings, warm idlis and crisp dosa from Amma’s kitchen.", image: "/figma/32357.svg" },
  { slug: "lunch", name: "Lunch", description: "Comforting rice, lentils and simple everyday meals.", image: "/recipes/food-6.jpg" },
  { slug: "dinner", name: "Dinner", description: "Family-style favourites for a table full of stories.", image: "/recipes/mangalorean-egg-roast.jpg" },
  { slug: "snacks", name: "Snacks", description: "Little bites and quick tiffin-time treats.", image: "/recipes/food-4.jpg" },
  { slug: "chutneys-and-sides", name: "Chutneys & Sides", description: "The bright, lively things that make a meal feel complete.", image: "/figma/5b5fc.png" },
  { slug: "traditional-recipes", name: "Traditional Recipes", description: "Coastal family recipes, passed along and cooked again.", image: "/recipes/steamed-idlis.jpg" },
  { slug: "quick-and-easy", name: "Quick & Easy", description: "Lovely home cooking for the days that move quickly.", image: "/recipes/food-2.jpg" },
  { slug: "family-favorites", name: "Family Favorites", description: "The well-loved recipes everyone asks for again.", image: "/recipes/food-3.jpg" },
];

export function findRecipe(slug: string) {
  return recipes.find((recipe) => recipe.slug === slug);
}

export function recipesForCategory(slug: string) {
  const category = categories.find((item) => item.slug === slug);
  if (!category) return [];
  return recipes.filter((recipe) => {
    const values = [recipe.category, ...recipe.tags].map((value) => value.toLowerCase());
    return values.some((value) => value.replaceAll("&", "and").replaceAll(" ", "-") === slug.replaceAll("&", "and"));
  });
}

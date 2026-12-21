export interface DishExtra {
  id: string
  label: string
  price: number
}

export interface DishSize {
  id: string
  label: string
  priceDelta: number
  description?: string
}

export interface Dish {
  id: string
  name: string
  description: string
  price: number
  image: string
  placeName: string
  placeId: string
  categoryId?: string
  popular?: boolean
  vegetarian?: boolean
  vegan?: boolean
  glutenFree?: boolean
  halal?: boolean
  kosher?: boolean
  spicy?: boolean
  discount?: string
  href?: string
  // Detail-page extras (optional so list-view data still works)
  longDescription?: string
  calories?: number
  prepTime?: string
  rating?: number
  reviewCount?: number
  ingredients?: string[]
  allergens?: string[]
  sizes?: DishSize[]
  extras?: DishExtra[]
  comparePrice?: number
  status?: "ACTIVE" | "OUT_OF_STOCK" | "SEASONAL"
  isAvailable?: boolean
}

export const allDishes: Dish[] = [
  {
    id: "jollof-chicken",
    name: "Jollof Rice with Chicken",
    description: "Smoky, flavorful Nigerian jollof rice served with perfectly grilled chicken",
    price: 3500,
    image: "https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?w=500&h=500&fit=crop",
    placeName: "Mama Put Kitchen",
    placeId: "mama-put",
    popular: true,
    spicy: true,
  },
  {
    id: "suya-platter",
    name: "Suya Platter",
    description: "Spicy grilled beef skewers with onions, tomatoes, and suya spice",
    price: 4000,
    image: "https://images.unsplash.com/photo-1544025162-d76978e5de16?w=500&h=500&fit=crop",
    placeName: "Suya Express",
    placeId: "suya-express",
    popular: true,
    spicy: true,
  },
  {
    id: "egusi-pounded-yam",
    name: "Egusi Soup & Pounded Yam",
    description: "Rich melon seed soup with assorted meat and smooth pounded yam",
    price: 4500,
    image: "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=500&h=500&fit=crop",
    placeName: "Iya Basira Foods",
    placeId: "iya-basira",
    popular: true,
  },
  {
    id: "grilled-fish-plantain",
    name: "Grilled Fish & Plantain",
    description: "Fresh tilapia grilled to perfection with fried plantain and pepper sauce",
    price: 5500,
    image: "https://images.unsplash.com/photo-1580476262798-bddd9f4b7369?w=500&h=500&fit=crop",
    placeName: "Mama Put Kitchen",
    placeId: "mama-put",
    spicy: true,
  },
  {
    id: "power-salad",
    name: "Power Salad Bowl",
    description: "Fresh greens, grilled chicken, avocado, and house dressing",
    price: 3000,
    image: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=500&h=500&fit=crop",
    placeName: "The Green Table",
    placeId: "green-table",
  },
  {
    id: "fried-rice-special",
    name: "Fried Rice Special",
    description: "Chinese-style fried rice with prawns, chicken, and vegetables",
    price: 3800,
    image: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=500&h=500&fit=crop",
    placeName: "Noodle House",
    placeId: "noodle-house",
    popular: true,
  },
  {
    id: "asun",
    name: "Asun (Spicy Goat Meat)",
    description: "Tender goat meat grilled and tossed in spicy pepper sauce",
    price: 4200,
    image: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=500&h=500&fit=crop",
    placeName: "Suya Express",
    placeId: "suya-express",
    popular: true,
    spicy: true,
  },
  {
    id: "veggie-stir-fry",
    name: "Vegetable Stir Fry",
    description: "Fresh seasonal vegetables stir-fried with ginger and soy sauce",
    price: 2500,
    image: "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=500&h=500&fit=crop",
    placeName: "The Green Table",
    placeId: "green-table",
    vegetarian: true,
  },
]

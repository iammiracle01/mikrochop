import { FoodItemCard } from "./food-item-card"
import { ChevronRight } from "lucide-react"
import Link from "next/link"

const popularItems = [
  {
    id: "1",
    name: "Jollof Rice with Chicken",
    description: "Smoky, flavorful Nigerian jollof rice served with perfectly grilled chicken",
    price: 3500,
    image: "https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?w=400&h=400&fit=crop",
    vendorName: "Mama Put Kitchen",
    popular: true,
  },
  {
    id: "2",
    name: "Suya Platter",
    description: "Spicy grilled beef skewers with onions, tomatoes, and suya spice",
    price: 4000,
    image: "https://images.unsplash.com/photo-1544025162-d76978e5de16?w=400&h=400&fit=crop",
    vendorName: "Suya Express",
    popular: true,
  },
  {
    id: "3",
    name: "Egusi Soup with Pounded Yam",
    description: "Rich melon seed soup with assorted meat, served with smooth pounded yam",
    price: 4500,
    image: "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=400&h=400&fit=crop",
    vendorName: "Iya Basira Foods",
  },
  {
    id: "4",
    name: "Grilled Fish with Plantain",
    description: "Fresh tilapia grilled to perfection with fried plantain and pepper sauce",
    price: 5500,
    image: "https://images.unsplash.com/photo-1580476262798-bddd9f4b7369?w=400&h=400&fit=crop",
    vendorName: "Mama Put Kitchen",
  },
  {
    id: "5",
    name: "Power Salad Bowl",
    description: "Fresh greens, grilled chicken, avocado, and house dressing",
    price: 3000,
    image: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400&h=400&fit=crop",
    vendorName: "The Green Table",
    vegetarian: false,
  },
  {
    id: "6",
    name: "Fried Rice Special",
    description: "Chinese-style fried rice with prawns, chicken, and vegetables",
    price: 3800,
    image: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=400&h=400&fit=crop",
    vendorName: "Mama Put Kitchen",
  },
  {
    id: "7",
    name: "Asun (Spicy Goat Meat)",
    description: "Tender goat meat grilled and tossed in spicy pepper sauce",
    price: 4200,
    image: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&h=400&fit=crop",
    vendorName: "Suya Express",
    popular: true,
  },
  {
    id: "8",
    name: "Vegetable Stir Fry",
    description: "Fresh seasonal vegetables stir-fried with ginger and soy sauce",
    price: 2500,
    image: "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=400&h=400&fit=crop",
    vendorName: "The Green Table",
    vegetarian: true,
  },
]

export function PopularItems() {
  return (
    <section className="py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold text-foreground">Popular Right Now</h2>
          <p className="text-sm text-muted-foreground">What everyone is ordering</p>
        </div>
        <Link
          href="#"
          className="hidden items-center gap-1 text-sm font-medium text-primary hover:underline sm:flex"
        >
          View All
          <ChevronRight className="h-4 w-4" />
        </Link>
      </div>
      <div className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {popularItems.map((item) => (
          <FoodItemCard key={item.id} item={item} />
        ))}
      </div>
    </section>
  )
}

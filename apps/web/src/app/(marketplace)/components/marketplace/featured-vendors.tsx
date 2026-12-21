import { VendorCard } from "./vendor-card"
import { ChevronRight } from "lucide-react"
import Link from "next/link"

const featuredVendors = [
  {
    id: "1",
    name: "Mama Put Kitchen",
    image: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&h=300&fit=crop",
    rating: 4.8,
    reviewCount: 234,
    prepTime: null,
    deliveryFee: "₦500",
    cuisine: ["Nigerian", "Local Dishes"],
    promoted: true,
  },
  {
    id: "2",
    name: "Suya Express",
    image: "https://images.unsplash.com/photo-1544025162-d76978e5de16?w=400&h=300&fit=crop",
    rating: 4.6,
    reviewCount: 189,
    prepTime: null,
    deliveryFee: "₦400",
    cuisine: ["Grills", "BBQ", "Suya"],
    discount: "20% OFF",
  },
  {
    id: "3",
    name: "The Green Table",
    image: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&h=300&fit=crop",
    rating: 4.7,
    reviewCount: 156,
    prepTime: null,
    deliveryFee: "₦600",
    cuisine: ["Healthy", "Salads", "Smoothies"],
  },
  {
    id: "4",
    name: "Iya Basira Foods",
    image: "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=400&h=300&fit=crop",
    rating: 4.9,
    reviewCount: 412,
    prepTime: null,
    deliveryFee: "₦350",
    cuisine: ["Nigerian", "Swallow", "Soups"],
    promoted: true,
  },
]

export function FeaturedVendors() {
  return (
    <section className="py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold text-foreground">Featured Vendors</h2>
          <p className="text-sm text-muted-foreground">Top-rated restaurants near you</p>
        </div>
        <Link
          href="#"
          className="hidden items-center gap-1 text-sm font-medium text-primary hover:underline sm:flex"
        >
          View All
          <ChevronRight className="h-4 w-4" />
        </Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {featuredVendors.map((vendor) => (
          <VendorCard key={vendor.id} vendor={vendor} />
        ))}
      </div>
    </section>
  )
}

import { Star, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"

interface VendorCardProps {
  vendor: {
    id: string
    name: string
    image: string
    rating: number
    reviewCount: number
    prepTime?: string | null
    deliveryFee: string
    cuisine: string[]
    promoted?: boolean
    discount?: string
  }
}

export function VendorCard({ vendor }: VendorCardProps) {
  return (
    <Card className="group cursor-pointer overflow-hidden transition-all hover:shadow-lg">
      <div className="relative aspect-[4/3] overflow-hidden">
        <img
          src={vendor.image}
          alt={vendor.name}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        {vendor.promoted && (
          <Badge className="absolute left-3 top-3 bg-foreground/80 text-background">
            Promoted
          </Badge>
        )}
        {vendor.discount && (
          <Badge className="absolute right-3 top-3 bg-accent text-accent-foreground">
            {vendor.discount}
          </Badge>
        )}
      </div>
      <CardContent className="p-4">
        <div className="mb-2 flex items-start justify-between gap-2">
          <h3 className="font-semibold text-foreground line-clamp-1 text-balance">{vendor.name}</h3>
          <div className="flex items-center gap-1 rounded bg-secondary px-2 py-0.5">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <span className="text-sm font-medium">{vendor.rating}</span>
          </div>
        </div>
        <p className="mb-3 text-sm text-muted-foreground line-clamp-1">
          {vendor.cuisine.join(" • ")}
        </p>
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          {vendor.prepTime && (
            <div className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              <span>{vendor.prepTime}</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

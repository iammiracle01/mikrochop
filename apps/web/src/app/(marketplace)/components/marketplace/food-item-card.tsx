"use client"

import { Plus, Heart } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useState } from "react"

interface FoodItemCardProps {
  item: {
    id: string
    name: string
    description: string
    price: number
    image: string
    vendorName: string
    popular?: boolean
    vegetarian?: boolean
  }
}

export function FoodItemCard({ item }: FoodItemCardProps) {
  const [isLiked, setIsLiked] = useState(false)

  return (
    <Card className="group cursor-pointer overflow-hidden transition-all hover:shadow-lg">
      <div className="relative aspect-square overflow-hidden">
        <img
          src={item.image}
          alt={item.name}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <button
          onClick={(e) => {
            e.stopPropagation()
            setIsLiked(!isLiked)
          }}
          className="absolute right-3 top-3 rounded-full bg-card/90 p-2 backdrop-blur transition-colors hover:bg-card"
        >
          <Heart
            className={`h-4 w-4 transition-colors ${
              isLiked ? "fill-destructive text-destructive" : "text-muted-foreground"
            }`}
          />
        </button>
        {item.popular && (
          <Badge className="absolute left-3 top-3 bg-foreground/80 text-background">
            Popular
          </Badge>
        )}
        {item.vegetarian && (
          <Badge variant="secondary" className="absolute left-3 bottom-3">
            Vegetarian
          </Badge>
        )}
      </div>
      <CardContent className="p-4">
        <p className="mb-1 text-xs text-muted-foreground">{item.vendorName}</p>
        <h3 className="mb-1 font-semibold text-foreground line-clamp-1 text-pretty">{item.name}</h3>
        <p className="mb-3 text-sm text-muted-foreground line-clamp-2">{item.description}</p>
        <div className="flex items-center justify-between">
          <span className="text-lg font-bold text-foreground">
            ₦{item.price.toLocaleString()}
          </span>
          <Button size="sm" className="h-9 w-9 rounded-full p-0">
            <Plus className="h-4 w-4" />
            <span className="sr-only">Add to cart</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

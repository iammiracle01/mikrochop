"use client"

import { use, useMemo } from "react"
import Link from "next/link"
import { AlertCircle, Loader2 } from "lucide-react"
import { Navbar } from "../../components/navbar"
import { Footer } from "../../components/marketplace/footer"
import { PlaceDetailHero } from "./_components/place-detail-hero"
import { PlaceMenu } from "./_components/place-menu"
import { PlaceAbout } from "./_components/place-about"
import { useStoreMenu } from "@/lib/hooks/use-store"
import {
  publicProductToDish,
  publicTenantToPlace,
} from "@/lib/api/store-adapter"

export default function PlaceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id: slug } = use(params)
  const { data: menu, loaded, error } = useStoreMenu(slug)

  const place = useMemo(
    () => (menu ? publicTenantToPlace(menu.tenant) : null),
    [menu],
  )
  const dishes = useMemo(
    () =>
      menu
        ? menu.products
            .filter((p) => p.status !== "INACTIVE")
            .map((p) => publicProductToDish(p, menu.tenant))
        : [],
    [menu],
  )

  const categories = useMemo(
    () => (menu ? menu.categories.filter((c) => c.isActive) : []),
    [menu],
  )

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="pt-14">
        <main className="flex-1">
          <div className="mx-auto max-w-7xl px-4 lg:px-6">
            {!loaded ? (
              <CenteredState>
                <Loader2 size={22} className="animate-spin text-foreground/55" />
                <p className="mt-3 text-sm font-semibold text-foreground">
                  Loading place…
                </p>
              </CenteredState>
            ) : error || !place || !menu ? (
              <CenteredState>
                <AlertCircle size={22} className="text-destructive" />
                <h2 className="mt-3 font-display text-lg font-bold tracking-tight text-foreground">
                  Place not found
                </h2>
                <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                  {error ?? "We couldn't load this place. It may be offline or the link is wrong."}
                </p>
                <Link
                  href="/"
                  className="mt-4 inline-flex items-center gap-1 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
                >
                  Browse other places
                </Link>
              </CenteredState>
            ) : (
              <>
                <PlaceDetailHero place={place} />

                <div className="grid gap-8 py-6 md:py-8 lg:grid-cols-[1fr_300px] lg:gap-10">
                  <PlaceMenu place={place} dishes={dishes} categories={categories} />
                  <PlaceAbout place={place} />
                </div>
              </>
            )}
          </div>
        </main>
        <Footer />
      </div>
    </div>
  )
}

function CenteredState({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center text-center px-4">
      {children}
    </div>
  )
}

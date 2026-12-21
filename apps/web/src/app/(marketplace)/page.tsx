import { FiltersProvider } from "./components/marketplace/filters-sidebar"
import { PromoStrip } from "./components/marketplace/promo-strip";
import { HeroBanner } from "./components/marketplace/hero-banner";
import { FiltersSidebar } from "./components/marketplace/filters-sidebar";
import { PlacesNearYou } from "./components/marketplace/places-near-you";
import { OnSale } from "./components/marketplace/on-sale";
import { PopularDishes } from "./components/marketplace/popular-dishes";
import { ExplorePlaceMenus } from "./components/marketplace/explore-place-menus";
import { Under30Min } from "./components/marketplace/under-30-min";
import { NewOnMikrochop } from "./components/marketplace/new-on-mikrochop";
import { BrowseAllPlaces } from "./components/marketplace/browse-all-places";
import { Footer } from "./components/marketplace/footer";
import { Navbar } from "./components/navbar";

export default function MarketplacePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="pt-14">
        <HeroBanner />
        <PromoStrip />

        <main className="flex-1">
          <FiltersProvider>
            <div className="mx-auto max-w-7xl px-4 lg:px-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:gap-8">
                <FiltersSidebar />
                <div className="flex-1 min-w-0">
                  <PlacesNearYou />
                  <OnSale />
                  <PopularDishes />
                  <ExplorePlaceMenus />
                  <Under30Min />
                  <NewOnMikrochop />
                  <BrowseAllPlaces />
                </div>
              </div>
            </div>
          </FiltersProvider>
        </main>

        <Footer />
      </div>
    </div>
  );
}

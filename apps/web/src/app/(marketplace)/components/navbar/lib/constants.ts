import {
  Utensils,
  Flame,
  Soup,
  Fish,
  Beef,
  Salad,
  Compass,
  Store,
  Heart,
  User,
  ShoppingBasket,
  Clock,
  MapPin,
  Sparkles,
  TrendingUp,
  Handshake,
  LayoutDashboard,
  HelpCircle,
  Package,
} from "lucide-react";
import type { DropdownItem, MobileTab } from "./types";

export const NAV_EXPLORE: DropdownItem[] = [
  {
    label: "Stores",
    description: "Visit vendor pages and shops",
    href: "/stores",
    icon: Store,
  },
  {
    label: "Categories",
    description: "Browse by food type",
    href: "/categories",
    icon: Utensils,
  },
  {
    label: "Products",
    description: "Browse all available dishes",
    href: "/products",
    icon: Package,
  },
  {
    label: "Near You",
    description: "Discover food close by",
    href: "/nearby",
    icon: MapPin,
  },
  {
    label: "Trending",
    description: "Popular right now",
    href: "/trending",
    icon: TrendingUp,
  },
];

export const NAV_CATEGORIES: DropdownItem[] = [
  {
    label: "Rice & Grains",
    description: "Jollof, fried rice, and more",
    href: "/categories/rice",
    icon: Utensils,
  },
  {
    label: "Swallow & Soups",
    description: "Pounded yam, eba, amala",
    href: "/categories/swallow",
    icon: Soup,
  },
  {
    label: "Grills & BBQ",
    description: "Suya, asun, grilled fish",
    href: "/categories/grills",
    icon: Flame,
  },
  {
    label: "Seafood",
    description: "Fresh fish, prawns, and more",
    href: "/categories/seafood",
    icon: Fish,
  },
  {
    label: "Protein & Meats",
    description: "Beef, chicken, goat meat",
    href: "/categories/protein",
    icon: Beef,
  },
  {
    label: "Healthy Options",
    description: "Salads, smoothies, light meals",
    href: "/categories/healthy",
    icon: Salad,
  },
];

export const NAV_BUSINESS: DropdownItem[] = [
  {
    label: "Become a vendor",
    description: "Join the Mikrochop network",
    href: "/business",
    icon: Handshake,
  },
  {
    label: "Vendor dashboard",
    description: "Manage your store",
    href: "/business#preview",
    icon: LayoutDashboard,
  },
  {
    label: "Grow your business",
    description: "Marketing & analytics tools",
    href: "/business#features",
    icon: TrendingUp,
  },
  {
    label: "Pricing",
    description: "Plans for every size",
    href: "/business#pricing",
    icon: HelpCircle,
  },
];

export const MOBILE_TABS: MobileTab[] = [
  {
    key: "discover",
    label: "DISCOVER",
    links: [
      {
        label: "Explore",
        description: "Discover new food experiences",
        href: "/explore",
        icon: Sparkles,
      },
      {
        label: "Marketplace",
        description: "Browse all vendors and dishes",
        href: "/",
        icon: Compass,
      },
      {
        label: "Categories",
        description: "Browse by food type",
        href: "/categories",
        icon: Utensils,
      },
      {
        label: "Stores",
        description: "Visit vendor pages and shops",
        href: "/stores",
        icon: Store,
      },
      {
        label: "Near You",
        description: "Discover food close by",
        href: "/nearby",
        icon: MapPin,
      },
    ],
  },
  {
    key: "navigate",
    label: "FOR BUSINESS",
    links: [
      {
        label: "Become a vendor",
        description: "Join the Mikrochop network",
        href: "/business",
        icon: Handshake,
      },
      {
        label: "Vendor dashboard",
        description: "Manage your store",
        href: "/business#preview",
        icon: LayoutDashboard,
      },
      {
        label: "Grow your business",
        description: "Marketing & analytics tools",
        href: "/business#features",
        icon: TrendingUp,
      },
      {
        label: "Pricing",
        description: "Plans for every size",
        href: "/business#pricing",
        icon: HelpCircle,
      },
    ],
  },
  {
    key: "navigate",
    label: "YOUR ACCOUNT",
    links: [
      {
        label: "My Orders",
        description: "Track your current orders",
        href: "/orders",
        icon: Clock,
      },
      {
        label: "Favorites",
        description: "Your saved dishes and vendors",
        href: "/favorites",
        icon: Heart,
      },
      {
        label: "Cart",
        description: "View items in your cart",
        href: "/cart",
        icon: ShoppingBasket,
      },
      {
        label: "Profile",
        description: "Manage your account",
        href: "/profile",
        icon: User,
      },
    ],
  },
];

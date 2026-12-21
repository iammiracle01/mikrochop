import {
  FaXTwitter,
  FaLinkedinIn,
  FaInstagram,
  FaFacebookF,
} from "react-icons/fa6";
import { Mail } from "lucide-react";

export interface FooterLink {
  label: string;
  href: string;
  badge?: string;
  status?: boolean;
}

export const FOOTER_LINKS: { title: string; links: FooterLink[] }[] = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "#features" },
      { label: "Changelog", href: "#changelog" },
      { label: "Roadmap", href: "#roadmap" },
    ],
  },
  {
    title: "Solutions",
    links: [
      { label: "Restaurants", href: "#solutions/restaurants" },
      { label: "Cafes & Coffee", href: "#solutions/cafes" },
      { label: "Bars & Lounges", href: "#solutions/bars" },
      { label: "Catering", href: "#solutions/catering" },
      { label: "Multi-location", href: "#solutions/multi-location" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About us", href: "#about" },
      { label: "Careers", href: "#careers", badge: "Hiring" },
      { label: "Blog", href: "#blog" },
      { label: "Press", href: "#press" },
      { label: "Partners", href: "#partners" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Help center", href: "#help" },
      { label: "API docs", href: "#docs" },
      { label: "Community", href: "#community" },
      { label: "System status", href: "#status", status: true },
      { label: "Contact us", href: "mailto:hello@mikrochop.com" },
    ],
  },
];

export const SOCIALS = [
  { icon: FaXTwitter, href: "#", label: "X (Twitter)" },
  { icon: FaLinkedinIn, href: "#", label: "LinkedIn" },
  { icon: FaInstagram, href: "#", label: "Instagram" },
  { icon: FaFacebookF, href: "#", label: "Facebook" },
  { icon: Mail, href: "mailto:hello@mikrochop.com", label: "Email" },
];

export const CITIES = [
  "Lagos",
  "Abuja",
  "Port Harcourt",
  "Ibadan",
  "Kano",
  "Enugu",
  "Benin City",
  "Calabar",
] as const;

export const LEGAL_LINKS: FooterLink[] = [
  { label: "Privacy policy", href: "#legal/privacy" },
  { label: "Terms of service", href: "#legal/terms" },
  { label: "Cookies", href: "#legal/cookies" },
  { label: "Accessibility", href: "#legal/accessibility" },
];

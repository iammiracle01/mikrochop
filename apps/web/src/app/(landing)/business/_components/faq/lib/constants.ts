export const FAQS = [
  {
    category: "Setup & Onboarding",
    items: [
      {
        q: "How long does it take to get set up?",
        a: "Most operators are live within 24 hours. You'll set up your menu, terminals, and staff accounts through a guided onboarding flow. If you need help, our team is available via chat to walk you through it.",
      },
      {
        q: "Do I need any special hardware?",
        a: "Mikrochop runs on any Android tablet or smartphone — no proprietary hardware required. You can also use it on a laptop or desktop via the web app. A receipt printer and cash drawer are optional and connect via Bluetooth or USB.",
      },
      {
        q: "Can I import my existing menu and inventory?",
        a: "Yes. You can import your menu items, categories, and stock quantities via a CSV file. Our onboarding team can help map your existing data if you're migrating from another system.",
      },
    ],
  },
  {
    category: "Features & Integrations",
    items: [
      {
        q: "Does Mikrochop work without internet?",
        a: "Yes. Mikrochop has a full offline mode — orders, payments, and kitchen tickets all work without an internet connection. Data syncs automatically when you're back online.",
      },
      {
        q: "What payment methods does Mikrochop support?",
        a: "Cash, card (via Paystack or Flutterwave terminal integrations), bank transfer, and mobile money. You can enable or disable payment methods per location from your dashboard.",
      },
      {
        q: "Can I manage multiple locations from one account?",
        a: "Yes. You get a central dashboard showing revenue, inventory, and staff performance across all locations. Menu changes can be pushed to all or specific locations with one click.",
      },
      {
        q: "Does Mikrochop integrate with accounting software?",
        a: "We currently support exports to Excel and CSV for accounting. Native integrations with QuickBooks and Sage are on the roadmap for Q3 2025. You can also use our API to connect any third-party tool.",
      },
    ],
  },
] as const;

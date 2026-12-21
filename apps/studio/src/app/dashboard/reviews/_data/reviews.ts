export interface Review {
  id: string;
  // Reviewer
  reviewerName: string;
  reviewerEmail: string;
  reviewerId: string;
  // Target
  tenantId: string;
  tenantName: string;
  productId: string | null;
  productName: string | null;
  orderId: string | null;
  orderNumber: string | null;
  // Content
  rating: number;
  title: string;
  comment: string;
  // Moderation
  status: "published" | "pending" | "flagged" | "hidden";
  flagReason: string | null;
  // Dates
  createdAt: string;
  createdDate: string;
}

export const reviews: Review[] = [
  {
    id: "rev_001", reviewerName: "Blessing Eze", reviewerEmail: "blessing@gmail.com", reviewerId: "6",
    tenantId: "1", tenantName: "Mama Put Express", productId: "prod_001", productName: "Jollof Rice & Chicken",
    orderId: "ord_1", orderNumber: "#1842",
    rating: 5, title: "Best jollof in Lagos!", comment: "The jollof rice was absolutely delicious. Perfectly seasoned and the chicken was tender. Will definitely order again. Delivery was also very fast!",
    status: "published", flagReason: null,
    createdAt: "Today", createdDate: "2026-04-25",
  },
  {
    id: "rev_002", reviewerName: "Tunde Bakare", reviewerEmail: "tunde.b@yahoo.com", reviewerId: "7",
    tenantId: "2", tenantName: "Suya Republic", productId: "prod_002", productName: "Suya Platter (Large)",
    orderId: "ord_2", orderNumber: "#3201",
    rating: 5, title: "Suya perfection", comment: "The suya is always perfect here. Great spice mix, tender meat, and generous portions. Best suya spot on the platform.",
    status: "published", flagReason: null,
    createdAt: "Today", createdDate: "2026-04-25",
  },
  {
    id: "rev_003", reviewerName: "Damilola Ogun", reviewerEmail: "dami.ogun@gmail.com", reviewerId: "13",
    tenantId: "4", tenantName: "Pepper Dem Grill", productId: "prod_004", productName: "Peppered Goat Meat",
    orderId: "ord_4", orderNumber: "#1456",
    rating: 4, title: "Very good but could be spicier", comment: "The goat meat was well cooked and flavorful. I expected more heat based on the restaurant name though. Still a solid 4 stars!",
    status: "published", flagReason: null,
    createdAt: "Yesterday", createdDate: "2026-04-24",
  },
  {
    id: "rev_004", reviewerName: "Chika Nwosu", reviewerEmail: "chika@gmail.com", reviewerId: "cust_010",
    tenantId: "10", tenantName: "The Food Court", productId: "prod_010", productName: "Seafood Fried Rice (Family)",
    orderId: "ord_15", orderNumber: "#2568",
    rating: 1, title: "Terrible experience - food was cold", comment: "Waited over 2 hours for delivery. Food arrived completely cold. The fried rice was soggy and the seafood smelled off. Requested a refund. Never ordering from here again.",
    status: "flagged", flagReason: "Negative review with health concern mention",
    createdAt: "Yesterday", createdDate: "2026-04-24",
  },
  {
    id: "rev_005", reviewerName: "Funke Akindele", reviewerEmail: "funke.a@gmail.com", reviewerId: "14",
    tenantId: "1", tenantName: "Mama Put Express", productId: null, productName: null,
    orderId: null, orderNumber: null,
    rating: 4, title: "Consistent quality", comment: "I've been ordering from Mama Put for months now. The quality is always consistent. Sometimes delivery takes a bit longer during rush hours but the food makes up for it.",
    status: "published", flagReason: null,
    createdAt: "2 days ago", createdDate: "2026-04-23",
  },
  {
    id: "rev_006", reviewerName: "Rotimi Adeleke", reviewerEmail: "rotimi@gmail.com", reviewerId: "cust_003",
    tenantId: "6", tenantName: "Eko Street Food", productId: "prod_006", productName: "Bole & Fish",
    orderId: "ord_6", orderNumber: "#2890",
    rating: 5, title: "Street food at its finest", comment: "The bole and fish is incredible. Tastes exactly like the best roadside vendors but with the convenience of delivery. Highly recommended!",
    status: "published", flagReason: null,
    createdAt: "2 days ago", createdDate: "2026-04-23",
  },
  {
    id: "rev_007", reviewerName: "Anonymous User", reviewerEmail: "fake@spam.com", reviewerId: "cust_fake",
    tenantId: "2", tenantName: "Suya Republic", productId: null, productName: null,
    orderId: null, orderNumber: null,
    rating: 1, title: "THIS IS A SCAM!!!", comment: "DONT ORDER FROM HERE THEY WILL STEAL YOUR MONEY. SCAM SCAM SCAM. Click here for free food: bit.ly/free-food",
    status: "flagged", flagReason: "Spam / suspicious content with external links",
    createdAt: "3 days ago", createdDate: "2026-04-22",
  },
  {
    id: "rev_008", reviewerName: "Ngozi Eze", reviewerEmail: "ngozi@email.com", reviewerId: "cust_004",
    tenantId: "7", tenantName: "Buka Central", productId: "prod_007", productName: "Egusi Soup with Pounded Yam",
    orderId: "ord_7", orderNumber: "#0920",
    rating: 4, title: "Home-style cooking", comment: "The egusi soup reminds me of my grandmother's cooking. Rich, thick, and full of flavor. The pounded yam was smooth too. Only minus is the small portion size.",
    status: "published", flagReason: null,
    createdAt: "3 days ago", createdDate: "2026-04-22",
  },
  {
    id: "rev_009", reviewerName: "Edet Bassey", reviewerEmail: "edet@email.com", reviewerId: "cust_008",
    tenantId: "12", tenantName: "Calabar Kitchen", productId: null, productName: null,
    orderId: "ord_12", orderNumber: "#0190",
    rating: 5, title: "Authentic Calabar flavors!", comment: "Finally found authentic Calabar food on this platform. The edikang ikong was on point and the afang soup was heavenly. Please add more Calabar dishes to the menu!",
    status: "pending", flagReason: null,
    createdAt: "3 days ago", createdDate: "2026-04-22",
  },
  {
    id: "rev_010", reviewerName: "Seun Adeyemi", reviewerEmail: "seun.ade@gmail.com", reviewerId: "cust_007",
    tenantId: "11", tenantName: "Ofada Boy", productId: "prod_011", productName: "Ofada Rice Special",
    orderId: "ord_11", orderNumber: "#0780",
    rating: 3, title: "Decent but not special", comment: "The ofada rice was okay. Nothing particularly wrong with it but nothing that stood out either. The sauce could use more palm oil and locust beans.",
    status: "published", flagReason: null,
    createdAt: "5 days ago", createdDate: "2026-04-20",
  },
  {
    id: "rev_011", reviewerName: "Competitor Account", reviewerEmail: "rival@competitor.com", reviewerId: "cust_rival",
    tenantId: "1", tenantName: "Mama Put Express", productId: null, productName: null,
    orderId: null, orderNumber: null,
    rating: 1, title: "Overpriced garbage", comment: "This restaurant charges too much for mediocre food. Go to [competitor name] instead, they are much better and cheaper. Mama Put is going downhill.",
    status: "hidden", flagReason: "Competitor defamation / promoting rival business",
    createdAt: "5 days ago", createdDate: "2026-04-20",
  },
  {
    id: "rev_012", reviewerName: "Amaka Okonkwo", reviewerEmail: "amaka@yahoo.com", reviewerId: "cust_006",
    tenantId: "9", tenantName: "Naija Bites", productId: "prod_009", productName: "Small Chops Box (50pcs)",
    orderId: "ord_9", orderNumber: "#0145",
    rating: 4, title: "Perfect for parties", comment: "Ordered the 50-piece small chops box for a birthday party. Everyone loved it! The puff puff and samosa were the favorites. Only issue was a few spring rolls were a bit soggy.",
    status: "pending", flagReason: null,
    createdAt: "5 days ago", createdDate: "2026-04-20",
  },
];
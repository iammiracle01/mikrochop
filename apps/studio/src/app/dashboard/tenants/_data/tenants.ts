// Type definition only — data comes from the API via useTenants()
export interface Tenant {
  id:              string;
  name:            string;
  slug:            string;
  email?:          string;
  phone:           string;
  city:            string;
  state?:          string;
  country?:        string;
  status:          string;
  businessType:    string;
  plan:            string;
  revenue:         string;
  revenueNum:      number;
  members:         number;
  products?:       number;
  menuItems?:      number;
  orders:          number;
  owner:           string;
  ownerId?:        string;
  ownerEmail:      string;
  joined:          string;
  joinedDate:      string;
  logo?:           string;
  description:     string;
  website:         string;
  customers:       number;
  avgRating:       number;
  totalReviews:    number;
  lastActive:      string;
  currency?:       string;
  timezone?:       string;
  enableDineIn?:   boolean;
  enableTakeaway?: boolean;
  enableDelivery?: boolean;
  enablePickup?:   boolean;
}

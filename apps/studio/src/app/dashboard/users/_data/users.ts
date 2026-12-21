// Type definition only — data comes from the API via usePlatformUsers()
export interface User {
  id:            string;
  name:          string;
  firstName:     string;
  lastName:      string;
  email:         string;
  username:      string;
  avatar:        string;
  phone:         string;
  location:      string;
  role:          string;
  status:        string;
  provider:      string;
  emailVerified: boolean;
  tenant:        string;
  tenantId:      string;
  tenantRole:    string;
  position:      string;
  orders:        number;
  spent:         string;
  spentNum:      number;
  lastLogin:     string;
  joined:        string;
  joinedDate:    string;
}

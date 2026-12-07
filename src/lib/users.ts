export type UserRole = "admin-manager" | "manager" | "employee";

export interface AppUser {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  department: string;
}

export const DEMO_USERS: AppUser[] = [
  // 1 admin-manager
  {
    id: "00000000-0000-4000-8000-000000000001",
    name: "Rajesh Kulkarni",
    email: "rajesh.kulkarni@crystalgroup.in",
    password: "crystal123",
    role: "admin-manager",
    department: "Operations",
  },
  // 2 managers
  {
    id: "00000000-0000-4000-8000-000000000002",
    name: "Meera Nair",
    email: "meera.nair@crystalgroup.in",
    password: "crystal123",
    role: "manager",
    department: "Engineering",
  },
  {
    id: "00000000-0000-4000-8000-000000000003",
    name: "Vikramaditya Joshi",
    email: "vikram.joshi@crystalgroup.in",
    password: "crystal123",
    role: "manager",
    department: "Sales & Support",
  },
  // 20 employees
  {
    id: "00000000-0000-4000-8000-000000000101",
    name: "Aarav Sharma",
    email: "aarav.sharma@crystalgroup.in",
    password: "crystal123",
    role: "employee",
    department: "Engineering",
  },
  {
    id: "00000000-0000-4000-8000-000000000102",
    name: "Ananya Iyer",
    email: "ananya.iyer@crystalgroup.in",
    password: "crystal123",
    role: "employee",
    department: "Engineering",
  },
  {
    id: "00000000-0000-4000-8000-000000000103",
    name: "Rohan Deshmukh",
    email: "rohan.deshmukh@crystalgroup.in",
    password: "crystal123",
    role: "employee",
    department: "Engineering",
  },
  {
    id: "00000000-0000-4000-8000-000000000104",
    name: "Priya Menon",
    email: "priya.menon@crystalgroup.in",
    password: "crystal123",
    role: "employee",
    department: "Product",
  },
  {
    id: "00000000-0000-4000-8000-000000000105",
    name: "Karthik Subramanian",
    email: "karthik.s@crystalgroup.in",
    password: "crystal123",
    role: "employee",
    department: "Engineering",
  },
  {
    id: "00000000-0000-4000-8000-000000000106",
    name: "Sneha Patel",
    email: "sneha.patel@crystalgroup.in",
    password: "crystal123",
    role: "employee",
    department: "Operations",
  },
  {
    id: "00000000-0000-4000-8000-000000000107",
    name: "Arjun Verma",
    email: "arjun.verma@crystalgroup.in",
    password: "crystal123",
    role: "employee",
    department: "Sales & Support",
  },
  {
    id: "00000000-0000-4000-8000-000000000108",
    name: "Divya Krishnan",
    email: "divya.krishnan@crystalgroup.in",
    password: "crystal123",
    role: "employee",
    department: "Product",
  },
  {
    id: "00000000-0000-4000-8000-000000000109",
    name: "Siddharth Rao",
    email: "siddharth.rao@crystalgroup.in",
    password: "crystal123",
    role: "employee",
    department: "Engineering",
  },
  {
    id: "00000000-0000-4000-8000-000000000110",
    name: "Neha Gupta",
    email: "neha.gupta@crystalgroup.in",
    password: "crystal123",
    role: "employee",
    department: "Sales & Support",
  },
  {
    id: "00000000-0000-4000-8000-000000000111",
    name: "Aditya Malhotra",
    email: "aditya.malhotra@crystalgroup.in",
    password: "crystal123",
    role: "employee",
    department: "Operations",
  },
  {
    id: "00000000-0000-4000-8000-000000000112",
    name: "Pooja Chawla",
    email: "pooja.chawla@crystalgroup.in",
    password: "crystal123",
    role: "employee",
    department: "Sales & Support",
  },
  {
    id: "00000000-0000-4000-8000-000000000113",
    name: "Nikhil Agarwal",
    email: "nikhil.agarwal@crystalgroup.in",
    password: "crystal123",
    role: "employee",
    department: "Finance",
  },
  {
    id: "00000000-0000-4000-8000-000000000114",
    name: "Kavya Reddy",
    email: "kavya.reddy@crystalgroup.in",
    password: "crystal123",
    role: "employee",
    department: "Engineering",
  },
  {
    id: "00000000-0000-4000-8000-000000000115",
    name: "Manish Tiwari",
    email: "manish.tiwari@crystalgroup.in",
    password: "crystal123",
    role: "employee",
    department: "Operations",
  },
  {
    id: "00000000-0000-4000-8000-000000000116",
    name: "Ritu Sengupta",
    email: "ritu.sengupta@crystalgroup.in",
    password: "crystal123",
    role: "employee",
    department: "Product",
  },
  {
    id: "00000000-0000-4000-8000-000000000117",
    name: "Varun Kapoor",
    email: "varun.kapoor@crystalgroup.in",
    password: "crystal123",
    role: "employee",
    department: "Sales & Support",
  },
  {
    id: "00000000-0000-4000-8000-000000000118",
    name: "Shruti Kulkarni",
    email: "shruti.kulkarni@crystalgroup.in",
    password: "crystal123",
    role: "employee",
    department: "Finance",
  },
  {
    id: "00000000-0000-4000-8000-000000000119",
    name: "Deepak Yadav",
    email: "deepak.yadav@crystalgroup.in",
    password: "crystal123",
    role: "employee",
    department: "Operations",
  },
  {
    id: "00000000-0000-4000-8000-000000000120",
    name: "Ishita Banerjee",
    email: "ishita.banerjee@crystalgroup.in",
    password: "crystal123",
    role: "employee",
    department: "Engineering",
  },
];

export function findUserByEmail(email: string): AppUser | undefined {
  const normalized = email.trim().toLowerCase();
  return DEMO_USERS.find((u) => u.email.toLowerCase() === normalized);
}

export function findUserById(id: string): AppUser | undefined {
  return DEMO_USERS.find((u) => u.id === id);
}

export function isManagerRole(role: UserRole): boolean {
  return role === "admin-manager" || role === "manager";
}

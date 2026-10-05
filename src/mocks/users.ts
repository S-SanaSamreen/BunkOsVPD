import { UserProfile } from "@/types/user";

export const mockUsers: UserProfile[] = [
  {
    id: "usr-01",
    fullName: "Vikramaditya Rao",
    email: "vikram@highwayfuels.com",
    phone: "+91 98765 43210",
    role: "DEALER_OWNER",
    status: "Active",
    createdAt: "2026-01-15T08:00:00Z",
  },
  {
    id: "usr-02",
    fullName: "Rajesh Kumar",
    email: "rajesh.k@highwayfuels.com",
    phone: "+91 98480 12345",
    role: "STATION_MANAGER",
    status: "Active",
    stationId: "stn-01",
    stationName: "Highway Super Fuels",
    createdAt: "2026-02-01T09:30:00Z",
  },
  {
    id: "usr-03",
    fullName: "Ramesh Kannan",
    email: "ramesh.pump@highwayfuels.com",
    phone: "+91 91234 56789",
    role: "PUMP_OPERATOR",
    status: "Active",
    stationId: "stn-01",
    stationName: "Highway Super Fuels",
    createdAt: "2026-02-10T06:00:00Z",
  },
];

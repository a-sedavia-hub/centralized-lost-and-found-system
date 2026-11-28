// src/services/adminApi.js
// All admin data access lives here so the pages never talk to axios directly.
//
// USE_MOCK = true  -> in-memory sample data (works with no backend).
// USE_MOCK = false -> real requests through your axios instance in ./api.
//
// The ENDPOINTS and response shapes below are ASSUMPTIONS. Match them to your
// backend before turning the mock off.
import api from "../api/axios";


const USE_MOCK = true;

const ENDPOINTS = {
  items: "/api/items",
  adminclaims: "/api/admin/claims",
};

const delay = (ms = 250) => new Promise((r) => setTimeout(r, ms));

// Backend row -> the shape the Claim Requests page uses
const toClaim = (row) => ({
  id: row.claim_id,
  status: row.claim_status,
  date: row.date_filed,
  item: row.item_name,
  itemType: row.item_type,
  location: row.item_location,
  claimedBy: row.claimant_name,
  claimedByEmail: row.claimant_email,
  proof: row.proof_details,
});


let mockItems = [
  {
    id: 1042,
    code: "#ITM-1042",
    name: "Casio Scientific Calculator",
    detail: "FX-991ES PLUS (Black)",
    category: "Electronics",
    location: "Near ComLab 2, 2nd Floor",
    status: "Found",
    reportedBy: "Juan Dela Cruz",
    date: "2026-09-14",
  },
  {
    id: 1041,
    code: "#ITM-1041",
    name: "Blue Umbrella",
    detail: "Foldable, white strap",
    category: "Personal Items",
    location: "Main Library Entrance",
    status: "Lost",
    reportedBy: "Maria Santos",
    date: "2026-09-13",
  },
  {
    id: 1040,
    code: "#ITM-1040",
    name: "Student ID Holder",
    detail: "Brown leather",
    category: "Documents / IDs",
    location: "Canteen, Table 6",
    status: "Claimed",
    reportedBy: "Pedro Reyes",
    date: "2026-09-12",
  },
  {
    id: 1039,
    code: "#ITM-1039",
    name: "Water Bottle",
    detail: "Green, 750ml",
    category: "Personal Items",
    location: "Gymnasium",
    status: "Found",
    reportedBy: "Ana Lopez",
    date: "2026-09-11",
  },
  {
    id: 1038,
    code: "#ITM-1038",
    name: "USB Flash Drive",
    detail: "32GB, black",
    category: "Electronics",
    location: "Room 304",
    status: "Lost",
    reportedBy: "Mark Cruz",
    date: "2026-09-10",
  },
  {
    id: 1037,
    code: "#ITM-1037",
    name: "Prescription Glasses",
    detail: "Black frame, hard case",
    category: "Personal Items",
    location: "Admin Building Lobby",
    status: "Found",
    reportedBy: "Liza Ramos",
    date: "2026-09-09",
  },
  {
    id: 1036,
    code: "#ITM-1036",
    name: "Notebook",
    detail: "Blue cover, Math 101",
    category: "School Supplies",
    location: "Room 210",
    status: "Found",
    reportedBy: "Carlo Diaz",
    date: "2026-09-08",
  },
];

let mockClaims = [
  {
    id: 1,
    item: "Casio Scientific Calculator",
    claimedBy: "Maria Santos (BSCS 3-4)",
    date: "2026-09-13",
    proof:
      "I left it at table 4 inside the lab. Tiny scratch near battery cover.",
    status: "Pending",
  },
];

export async function getItems() {
  if (USE_MOCK) {
    await delay();
    return [...mockItems];
  }
  const { data } = await api.get(ENDPOINTS.items);
  return data;
}

export async function deleteItem(id) {
  if (USE_MOCK) {
    await delay();
    mockItems = mockItems.filter((i) => i.id !== id);
    return;
  }
  await api.delete(`${ENDPOINTS.items}/${id}`);
}

export async function getClaims() {
  if (USE_MOCK) {
    await delay();
    return [...mockClaims];
  }
  const { data } = await api.get("/claims");
  const rows = Array.isArray(data) ? data : (data?.claims ?? []);
  return rows.map(toClaim);
}

export async function decideClaim(id, status) {
  if (USE_MOCK) {
    await delay();
    mockClaims = mockClaims.map((c) => (c.id === id ? { ...c, status } : c));
    return;
  }
  
    const { data } = await api.patch(`/claims/${id}`, { claim_status: status });
  return data;
}

export async function getPendingClaimsCount() {
  const claims = await getClaims();
  return claims.filter((c) => c.status === "Pending").length;
}
// PUT /api/items/:id  (admin only) -> returns { message, item }
export async function updateItem(id, values) {
  const { data } = await api.put(`/items/${id}`, values);
  return data;
}
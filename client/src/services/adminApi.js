// USE_MOCK = true  -> in-memory sample data (works with no backend).
// USE_MOCK = false -> real requests through your axios instance in ./api.
// The ENDPOINTS and response shapes below are ASSUMPTIONS. Match them to your backend before turning the mock off.

// Remove Mock_items before finalizing
import api from "./api";

const USE_MOCK = false;

const ENDPOINTS = {
  items: "/items",
  claims: "/admin/claims",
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

// Normalized Item
function normalizeItem(row) {
  return {
    ...row,
    id: row.id ?? row.item_id,
    name: row.name ?? row.item_name ?? "",
    category: row.category ?? "",
    location: row.location ?? row.item_location ?? "",
    type: row.type ?? row.item_type ?? "",
    status: row.status ?? row.item_status ?? row.item_type ?? "",
    reportedBy:
      row.reportedBy ??
      row.reporter_name ??
      (row.reporter_id ? `User #${row.reporter_id}` : "-"),
    date:
      row.date ??
      (row.date_reported ? String(row.date_reported).slice(0, 10) : "-"),
  };
}
export async function getItems() {
  if (USE_MOCK) {
    await delay();
    return [...mockItems];
  }
  const { data } = await api.get(ENDPOINTS.items, {
    params: { item_status: "all" },
  });
  const list = Array.isArray(data) ? data : (data?.items ?? []);
  return list.map(normalizeItem);
}

export async function deleteItem(id) {
  if (USE_MOCK) {
    await delay();
    mockItems = mockItems.filter((i) => i.id !== id);
    return;
  }
  await api.delete(`${ENDPOINTS.items}/${id}`);
}

// Normalized Claims
function normalizeClaim(row) {
  return {
    ...row,
    id: row.id ?? row.claim_id,
    status: row.status ?? row.claim_status ?? "Pending",
    item: row.item ?? row.item_name ?? "",
    claimedBy:
      row.claimedBy ??
      row.claimant_name ??
      (row.claimant_id ? `User #${row.claimant_id}` : "-"),
    proof: row.proof ?? row.proof_details ?? "",
    date:
      row.date ?? (row.date_filed ? String(row.date_filed).slice(0, 10) : ""),
  };
}
export async function getClaims(status) {
  if (USE_MOCK) {
    await delay();
    return status
      ? mockClaims.filter((c) => c.status === status)
      : [...mockClaims];
  }
  const { data } = await api.get(ENDPOINTS.claims, {
    params: status ? { status } : undefined,
  });
  const list = Array.isArray(data) ? data : (data?.claims ?? []);
  return list.map(normalizeClaim);
}

export async function decideClaim(id, status) {
  if (USE_MOCK) {
    await delay();
    mockClaims = mockClaims.map((c) => (c.id === id ? { ...c, status } : c));
    return;
  }
  const action = status === "Approved" ? "approve" : "reject";
  await api.post(`${ENDPOINTS.claims}/${id}/${action}`);
}

export async function getPendingClaimsCount() {
  const claims = await getClaims("Pending");
  return claims.length;
}
// PUT /api/items/:id  (admin only) -> returns { message, item }
export async function updateItem(id, values) {
  const { data } = await api.put(`/items/${id}`, values);
  return data;
}
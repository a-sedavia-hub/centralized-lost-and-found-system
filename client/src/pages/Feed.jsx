
import { useState } from "react";
import ItemCard from "../components/ItemCard";

function Feed() {

  // Sample campus item data
  const [items] = useState([
    {
      id: 1,
      name: "CASIO SCIENTIFIC CALCULATOR",
      status: "Found",
      location: "Near COLLAB 2, 2nd Floor",
      description:
        "Found a black FX-991ES Plus calculator left on desk after morning lecture.",
      date: "SEP 14, 2026",
      actionLabel: "Claim / Inquire",
      image: null,
    },
    {
      id: 2,
      name: "CVSU STUDENT ID LACE",
      status: "Lost",
      location: "Canteen Area",
      description:
        "Green CvSU lanyard with BSCS Department ID tag attached. Has a small metal ring.",
      date: "SEP 13, 2026",
      actionLabel: "View Details",
      image: null,
    },
    {
      id: 3,
      name: "HYDRO FLASK TUMBLER",
      status: "Found",
      location: "Gymnasium Bleachers",
      description:
        "Black 32oz insulated water bottle with various tech stickers on it.",
      date: "SEP 12, 2026",
      actionLabel: "Claim / Inquire",
      image: null,
    },
  ]);

  // Search and filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("All");

  // Filter items based on search and status
  const filteredItems = items.filter((item) => {

    const matchesSearch =
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.description.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      selectedStatus === "All" ||
      item.status === selectedStatus;

    return matchesSearch && matchesStatus;
  });

  // Temporary action handler
  const handleItemAction = (item) => {
    alert(`${item.actionLabel}: ${item.name}`);
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">

      {/* Page Heading */}
      <div>
        <h1 className="text-2xl font-bold text-brand">
          Campus Item Feed
        </h1>

        <p className="mt-1 text-sm text-muted">
          Browse recently lost or found items across campus.
        </p>
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

        {/* Search Bar */}
        <input
          type="text"
          placeholder="Search items (name, location, description)..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full rounded-md border border-line bg-surface px-4 py-2 text-sm outline-none transition focus:border-brand sm:max-w-md"
        />

        {/* Status Filter */}
        <select
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
          className="rounded-md border border-line bg-surface px-4 py-2 text-sm outline-none focus:border-brand"
        >
          <option value="All">All Status</option>
          <option value="Lost">Lost</option>
          <option value="Found">Found</option>
        </select>

      </div>

      {/* Item Cards */}
      {filteredItems.length > 0 ? (

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">

          {filteredItems.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              onAction={handleItemAction}
            />
          ))}

        </div>

      ) : (

        <div className="rounded-lg border border-line bg-surface p-10 text-center">
          <h2 className="font-semibold text-ink">
            No items found
          </h2>

          <p className="mt-2 text-sm text-muted">
            Try changing your search or selected status.
          </p>
        </div>

      )}

    </div>
  );
}

export default Feed;

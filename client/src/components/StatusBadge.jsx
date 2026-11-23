
const STYLES = {
  Found: "bg-green-100 text-green-800",
  Lost: "bg-red-100 text-red-800",
  Claimed: "bg-gray-200 text-gray-800",
  Pending: "bg-amber-100 text-amber-800",
  Approved: "bg-green-100 text-green-800",
  Rejected: "bg-red-100 text-red-800",
};

export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        STYLES[status] || "bg-gray-100 text-gray-800"
      }`}
    >
      {status}
    </span>
  );
}

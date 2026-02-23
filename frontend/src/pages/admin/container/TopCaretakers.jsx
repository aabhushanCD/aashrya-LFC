import React from "react";

const demoCaretakers = [
  { name: "John Doe", rating: 4.9, status: "Verified" },
  { name: "Mary Smith", rating: 4.7, status: "Verified" },
  { name: "David Lee", rating: 4.6, status: "Pending" },
];

function TopCaretakers() {
  return (
    <div className="bg-white rounded-lg shadow-lg p-4">
      <h4 className="font-semibold text-gray-800 mb-3">Top Caretakers</h4>
      <ul className="space-y-2">
        {demoCaretakers.map((c, idx) => (
          <li
            key={idx}
            className="flex justify-between p-2 hover:bg-gray-50 rounded-md transition-colors"
          >
            <span>{c.name}</span>
            <span className="font-medium text-blue-600">
              {c.rating} ⭐ | {c.status}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default TopCaretakers;

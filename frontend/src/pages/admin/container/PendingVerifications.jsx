import React from "react";

const pendingDocs = [
  { name: "David Lee", type: "ID Proof" },
  { name: "Sara White", type: "Certificate" },
  { name: "Tom Hardy", type: "Address Proof" },
];

function PendingVerifications() {
  return (
    <div className="bg-white rounded-lg shadow-lg p-4">
      <h4 className="font-semibold text-gray-800 mb-3">
        Pending Verifications
      </h4>
      <ul className="space-y-2">
        {pendingDocs.map((p, idx) => (
          <li
            key={idx}
            className="flex justify-between p-2 hover:bg-gray-50 rounded-md transition-colors"
          >
            <span>{p.name}</span>
            <span className="font-medium text-red-600">{p.type}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default PendingVerifications;

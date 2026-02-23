import React from "react";

const demoCareseekers = [
  { name: "Alice Walker", requests: 5 },
  { name: "Bob Brown", requests: 3 },
  { name: "Cathy Green", requests: 7 },
];

function TopCareseekers() {
  return (
    <div className="bg-white rounded-lg shadow-lg p-4">
      <h4 className="font-semibold text-gray-800 mb-3">Top Careseekers</h4>
      <ul className="space-y-2">
        {demoCareseekers.map((cs, idx) => (
          <li
            key={idx}
            className="flex justify-between p-2 hover:bg-gray-50 rounded-md transition-colors"
          >
            <span>{cs.name}</span>
            <span className="font-medium text-green-600">
              {cs.requests} requests
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default TopCareseekers;

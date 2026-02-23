import React, { useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";

const demoData = {
  daily: [
    { period: "Mon", bookings: 8, income: 8000 },
    { period: "Tue", bookings: 12, income: 12000 },
    { period: "Wed", bookings: 5, income: 5000 },
    { period: "Thu", bookings: 15, income: 15000 },
    { period: "Fri", bookings: 10, income: 10000 },
    { period: "Sat", bookings: 18, income: 18000 },
    { period: "Sun", bookings: 20, income: 20000 },
  ],
  weekly: [
    { period: "Week 1", bookings: 50, income: 50000 },
    { period: "Week 2", bookings: 65, income: 65000 },
    { period: "Week 3", bookings: 80, income: 80000 },
    { period: "Week 4", bookings: 70, income: 70000 },
  ],
  monthly: [
    { period: "Jan", bookings: 200, income: 200000 },
    { period: "Feb", bookings: 180, income: 180000 },
    { period: "Mar", bookings: 220, income: 220000 },
    { period: "Apr", bookings: 250, income: 250000 },
  ],
};

function CaretakerChart() {
  const [timePeriod, setTimePeriod] = useState("daily");

  const getButtonClasses = (period) =>
    `px-4 py-2 rounded-md text-sm font-medium transition-colors ${
      timePeriod === period
        ? "bg-blue-500 text-white shadow-sm"
        : "text-gray-600 hover:text-gray-800 hover:bg-gray-200"
    }`;

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-xl font-semibold text-gray-800">
          Platform Activity
        </h3>
        <div className="flex bg-gray-100 rounded-lg p-1">
          {["daily", "weekly", "monthly"].map((period) => (
            <button
              key={period}
              onClick={() => setTimePeriod(period)}
              className={getButtonClasses(period)}
            >
              {period.charAt(0).toUpperCase() + period.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div style={{ width: "100%", height: 350 }}>
        <ResponsiveContainer>
          <LineChart
            data={demoData[timePeriod]}
            margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
          >
            <XAxis
              dataKey="period"
              tick={{ fontSize: 12 }}
              axisLine={{ stroke: "#e5e7eb" }}
            />
            <YAxis
              tick={{ fontSize: 12 }}
              axisLine={{ stroke: "#e5e7eb" }}
              tickFormatter={(value) => `Rs.${value.toLocaleString()}`}
            />
            <Tooltip
              formatter={(value, name) =>
                name === "income"
                  ? [`Rs.${value.toLocaleString()}`, "Income"]
                  : [value, "Bookings"]
              }
              labelStyle={{ color: "#374151" }}
              contentStyle={{
                backgroundColor: "#f9fafb",
                border: "1px solid #e5e7eb",
                borderRadius: "8px",
                boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
              }}
            />
            <CartesianGrid stroke="#f3f4f6" strokeDasharray="3 3" />
            <Line
              type="monotone"
              dataKey="income"
              stroke="#3b82f6"
              strokeWidth={3}
              dot={{ fill: "#3b82f6", r: 5 }}
            />
            <Line
              type="monotone"
              dataKey="bookings"
              stroke="#10b981"
              strokeWidth={3}
              dot={{ fill: "#10b981", r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default CaretakerChart;

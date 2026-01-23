import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import React, { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
 // your table component
import axiosInstance from "../../utils/axiosInstance";
import API_PATHS from "../../utils/apiPaths";
import CareReqDataTable from "./CareReqDataTable";
// already configured axios instance

function CareRequests() {
  const [allRequests, setAllRequests] = useState([]); // store care requests
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(false);

  // Fetch care requests on mount

  useEffect(() => {
    const fetchRequests = async () => {
      try {
        setLoading(true);
        const res = await axiosInstance.get(API_PATHS.admin.document);
        // use 'documents' instead of 'requests'
        setAllRequests(res?.data?.documents || []);
      } catch (error) {
        console.error("Failed to fetch documents:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchRequests();
  }, []);

  // Filter requests based on status
  const filteredRequests =
    statusFilter === "all"
      ? allRequests
      : allRequests.filter((r) => r.status === statusFilter);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64 text-gray-500">
        <Loader2 className="animate-spin h-6 w-6 mr-2" /> Loading requests...
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-4">
      <h1 className="text-3xl font-bold mb-6">All Care Requests</h1>

      {/* Status Filter */}
      <div className="mb-6 flex flex-wrap items-center gap-5">
        <h2 className="font-semibold text-lg">Filter by Status:</h2>
        <RadioGroup
          defaultValue="all"
          onValueChange={setStatusFilter}
          className="flex gap-6"
        >
          {["all", "approved", "pending", "rejected"].map((status) => (
            <div key={status} className="flex items-center space-x-2">
              <RadioGroupItem value={status} id={status} />
              <label htmlFor={status} className="capitalize">
                {status}
              </label>
            </div>
          ))}
        </RadioGroup>
      </div>

      {/* Requests Table */}
      <div className="bg-white rounded-lg shadow-sm p-4">
        {filteredRequests.length > 0 ? (
          <CareReqDataTable data={filteredRequests}  />
        ) : (
          <p className="text-gray-500 text-center py-10">
            No care requests found.
          </p>
        )}
      </div>
    </div>
  );
}

export default CareRequests;

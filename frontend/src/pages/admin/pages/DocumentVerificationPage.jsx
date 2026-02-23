import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import React, { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
// your table component
import axiosInstance from "../../../utils/axiosInstance";
import API_PATHS from "../../../utils/apiPaths";
import CareReqDataTable from "../components/UserRequestVerify";
// already configured axios instance

function UserRequestContainer() {
  const [documents, setDocuments] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchDocuments = async () => {
      try {
        setLoading(true);
        const res = await axiosInstance.get(API_PATHS.admin.document);
        setDocuments(res?.data?.documents || []);
      } catch (error) {
        console.error("Failed to fetch documents:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchDocuments();
  }, []);

  const filteredDocuments =
    statusFilter === "all"
      ? documents
      : documents.filter((d) => d.document.status === statusFilter);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64 text-gray-500">
        <Loader2 className="animate-spin h-6 w-6 mr-2" />
        Loading documents...
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Document Verification</h1>

      {/* Filter */}
      <div className="mb-6 flex flex-wrap items-center gap-5">
        <h2 className="font-semibold text-lg">Filter by Status:</h2>
        <RadioGroup
          defaultValue="all"
          onValueChange={setStatusFilter}
          className="flex gap-6"
        >
          {["all", "pending", "approved", "rejected"].map((status) => (
            <div key={status} className="flex items-center space-x-2">
              <RadioGroupItem value={status} id={status} />
              <label htmlFor={status} className="capitalize">
                {status}
              </label>
            </div>
          ))}
        </RadioGroup>
      </div>

      <CareReqDataTable data={filteredDocuments} />
    </div>
  );
}

export default UserRequestContainer;

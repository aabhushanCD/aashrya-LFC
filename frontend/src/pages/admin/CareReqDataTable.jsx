import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import React, { useState } from "react";
import { toast } from "react-toastify";
import axiosInstance from "../../utils/axiosInstance";

function CareReqDataTable({ data }) {
  const [docs, setDocs] = useState(data || []);

  // Approve/Reject document
  const handleVerify = async (documentId, status) => {
    try {
      await axiosInstance.patch(
        `http://localhost:8000/api/document/admin/documents/${documentId}/verify/`,
        { status },
        {
          withCredentials: true,
        },
      );
      toast.success(`Document ${status} successfully`);
      // Update local state
      setDocs((prev) =>
        prev.map((doc) =>
          doc.document_id === documentId ? { ...doc, status } : doc,
        ),
      );
    } catch (error) {
      toast.error(error.response?.data?.error || "Action failed");
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6 bg-white dark:bg-gray-800 rounded shadow">
      <h1 className="text-2xl font-bold mb-6">Care Request Documents</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {docs.map((doc) => (
          <div key={doc.document_id} className="p-4 border rounded">
            <h2 className="mb-2 font-semibold capitalize">
              {doc.document_type}
            </h2>

            {/* Check if PDF */}
            {doc.file_url?.endsWith(".pdf") ? (
              <a
                href={doc.file_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline"
              >
                View {doc.document_type} PDF
              </a>
            ) : (
              <a href={doc.file_url} target="_blank" rel="noopener noreferrer">
                <img
                  src={doc.file_url}
                  alt={doc.document_type}
                  className="w-full h-64 object-cover rounded border cursor-pointer"
                />
              </a>
            )}

            {/* Status & Action Buttons */}
            <div className="mt-4 flex items-center gap-2">
              <span
                className={`px-2 py-1 rounded text-sm font-medium ${
                  doc.status === "approved"
                    ? "bg-green-100 text-green-800"
                    : doc.status === "rejected"
                      ? "bg-red-100 text-red-800"
                      : "bg-yellow-100 text-yellow-800"
                }`}
              >
                {doc.status || "pending"}
              </span>

              {/* Show approve/reject if role is enrollee and pending */}
              {doc.role === "careseeker" && doc.status === "pending" && (
                <>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button className="bg-green-600 hover:bg-green-700 cursor-pointer">
                        Approve
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Approve Document</AlertDialogTitle>
                        <AlertDialogDescription>
                          Are you sure you want to approve this document?
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() =>
                            handleVerify(doc.document_id, "approved")
                          }
                          className="bg-green-600 hover:bg-green-700 cursor-pointer"
                        >
                          Approve
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>

                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button className="bg-red-600 hover:bg-red-700 cursor-pointer">
                        Reject
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Reject Document</AlertDialogTitle>
                        <AlertDialogDescription>
                          Are you sure you want to reject this document?
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() =>
                            handleVerify(doc.document_id, "rejected")
                          }
                          className="bg-red-600 hover:bg-red-700 cursor-pointer"
                        >
                          Reject
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default CareReqDataTable;

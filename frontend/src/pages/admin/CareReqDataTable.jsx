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

  const handleVerify = async (documentId, status) => {
    try {
      await axiosInstance.patch(
        `/api/document/admin/documents/${documentId}/verify/`,
        { status },
        { withCredentials: true },
      );

      toast.success(`Document ${status} successfully`);

      setDocs((prev) =>
        prev.map((d) =>
          d.document.id === documentId
            ? {
                ...d,
                document: { ...d.document, status },
              }
            : d,
        ),
      );
    } catch (error) {
      toast.error(error.response?.data?.error || "Action failed");
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {docs.map((doc) => (
        <div
          key={doc.document.id}
          className="bg-white border rounded-xl shadow-sm p-5 space-y-4"
        >
          {/* USER INFO */}
          <div className="flex justify-between items-start">
            <div>
              <h3 className="font-semibold text-lg">{doc.user.name}</h3>
              <p className="text-sm text-gray-500">{doc.user.email}</p>
              <p className="text-xs mt-1">
                Role:
                <span className="ml-1 px-2 py-0.5 rounded bg-blue-100 text-blue-700">
                  {doc.user.role}
                </span>
              </p>
            </div>

            <span
              className={`px-3 py-1 rounded-full text-sm font-medium ${
                doc.document.status === "approved"
                  ? "bg-green-100 text-green-700"
                  : doc.document.status === "rejected"
                    ? "bg-red-100 text-red-700"
                    : "bg-yellow-100 text-yellow-700"
              }`}
            >
              {doc.document.status}
            </span>
          </div>

          {/* DOCUMENT INFO */}
          <div>
            <p className="font-medium">{doc.document.type.label}</p>
            <p className="text-xs text-gray-500">
              Uploaded:{" "}
              {new Date(doc.document.uploaded_at).toLocaleDateString()}
            </p>
          </div>

          {/* PREVIEW */}
          {doc.document.file_url.endsWith(".pdf") ? (
            <a
              href={doc.document.file_url}
              target="_blank"
              rel="noreferrer"
              className="text-blue-600 underline text-sm"
            >
              View PDF
            </a>
          ) : (
            <img
              src={doc.document.file_url}
              alt="document"
              className="w-full h-56 object-cover rounded border"
            />
          )}

          {/* ACTIONS */}
          {doc.document.status === "pending" && (
            <div className="flex gap-3 pt-2">
              <Button
                className="bg-green-600 hover:bg-green-700"
                onClick={() => handleVerify(doc.document.id, "approved")}
              >
                Approve
              </Button>

              <Button
                className="bg-red-600 hover:bg-red-700"
                onClick={() => handleVerify(doc.document.id, "rejected")}
              >
                Reject
              </Button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export default CareReqDataTable;

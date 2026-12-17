import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import {
  Check,
  ExternalLink,
  FileCheck2,
  FileText,
  Mail,
  Phone,
  X,
} from "lucide-react";
import {
  Avatar,
  EmptyState,
  ErrorState,
  Field,
  LoadingState,
  Modal,
  PageHeader,
} from "@/shared/components/ui";
import { adminService } from "@/features/admin/services/adminService";
import type { PendingDocumentItem } from "@/features/documents/types/document";
import { formatDateTime, roleLabel } from "@/shared/utils/format";
import { getErrorMessage } from "@/shared/utils/errors";

function DocumentReviewPage() {
  const queryClient = useQueryClient();
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<PendingDocumentItem | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [rejecting, setRejecting] = useState(false);

  const documentsQuery = useQuery({
    queryKey: ["admin-pending-documents"],
    queryFn: adminService.pendingDocuments,
  });

  const refreshQueues = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin-pending-documents"] }),
      queryClient.invalidateQueries({ queryKey: ["admin-users"] }),
    ]);

  const handleApprove = async (item: PendingDocumentItem) => {
    setApprovingId(item.document.id);
    try {
      await adminService.verifyDocument(item.document.id, "approved");
      await refreshQueues();
      toast.success(`${item.document.type.label} approved for ${item.user.name}.`);
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not approve the document."));
    } finally {
      setApprovingId(null);
    }
  };

  const handleReject = async () => {
    if (!rejectTarget) return;
    if (!rejectionReason.trim()) {
      toast.error("Add a short reason so the caretaker knows what to fix.");
      return;
    }
    setRejecting(true);
    try {
      await adminService.verifyDocument(rejectTarget.document.id, "rejected", rejectionReason.trim());
      await refreshQueues();
      toast.success("Document rejected with feedback.");
      setRejectTarget(null);
      setRejectionReason("");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not reject the document."));
    } finally {
      setRejecting(false);
    }
  };

  if (documentsQuery.isLoading) return <LoadingState label="Loading document queue..." />;
  if (documentsQuery.isError) {
    return <ErrorState message={getErrorMessage(documentsQuery.error, "Document queue could not be loaded.")} onRetry={documentsQuery.refetch} />;
  }

  const documents = documentsQuery.data || [];

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Document reviews"
        description="Review pending identity and qualification documents. Approved documents are marked verified immediately."
      />

      {documents.length === 0 ? (
        <EmptyState
          icon={FileCheck2}
          title="No documents waiting for review"
          description="New uploads from caretakers will appear here. Check back later."
        />
      ) : (
        <div className="space-y-5">
          {documents.map((item) => {
            const isPdf = item.document.file_url.toLowerCase().includes(".pdf");
            return (
              <article key={item.document.id} className="card overflow-hidden">
                <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar name={item.user.name} />
                    <div>
                      <p className="font-semibold text-slate-900">{item.user.name}</p>
                      <p className="text-xs text-slate-500">
                        {roleLabel(item.user.role)} · {item.user.email}
                      </p>
                      <Link to={`/admin/view-user/${item.user.id}`} className="mt-1 inline-block text-xs font-semibold text-blue-600 hover:text-blue-700">
                        View user detail
                      </Link>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="rounded-lg bg-amber-50 px-2.5 py-1 font-semibold text-amber-700">Pending review</span>
                    <span>Uploaded {formatDateTime(item.document.uploaded_at)}</span>
                  </div>
                </div>

                <div className="grid gap-6 p-5 lg:grid-cols-[1fr_320px]">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                      <FileText size={17} className="text-slate-400" /> {item.document.type.label}
                    </div>
                    <p className="mt-1 text-xs text-slate-500">Submitted by {item.user.name}</p>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="btn-success"
                        onClick={() => handleApprove(item)}
                        disabled={approvingId === item.document.id}
                      >
                        <Check size={16} /> {approvingId === item.document.id ? "Approving..." : "Approve"}
                      </button>
                      <button
                        type="button"
                        className="btn-secondary text-rose-600 hover:bg-rose-50"
                        onClick={() => { setRejectTarget(item); setRejectionReason(""); }}
                      >
                        <X size={16} /> Reject
                      </button>
                    </div>

                    <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
                      <p className="inline-flex items-center gap-2"><Mail size={14} /> {item.user.email}</p>
                      <p className="inline-flex items-center gap-2"><Phone size={14} /> {item.user.phone}</p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    {isPdf ? (
                      <div className="flex h-44 flex-col items-center justify-center text-center">
                        <FileText size={34} className="text-slate-400" />
                        <p className="mt-2 text-sm font-medium text-slate-700">PDF document</p>
                        <a
                          href={item.document.file_url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700"
                        >
                          Open document <ExternalLink size={14} />
                        </a>
                      </div>
                    ) : (
                      <a href={item.document.file_url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-lg">
                        <img
                          src={item.document.file_url}
                          alt={`${item.document.type.label} uploaded by ${item.user.name}`}
                          className="h-44 w-full rounded-lg object-contain"
                        />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => !rejecting && setRejectTarget(null)}
        title="Reject this document?"
        description={rejectTarget ? `${rejectTarget.document.type.label} from ${rejectTarget.user.name} will be marked rejected.` : ""}
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setRejectTarget(null)} disabled={rejecting}>
              Cancel
            </button>
            <button type="button" className="btn-danger" onClick={handleReject} disabled={rejecting}>
              {rejecting ? "Rejecting..." : "Reject document"}
            </button>
          </>
        }
      >
        <Field label="Reason for rejection" htmlFor="rejection-reason" hint="This is shown to the caretaker so they can upload a better document.">
          <textarea
            id="rejection-reason"
            rows={3}
            className="textarea"
            placeholder="e.g. The image is blurry and the document number is unreadable."
            value={rejectionReason}
            onChange={(event) => setRejectionReason(event.target.value)}
          />
        </Field>
      </Modal>
    </div>
  );
}

export default DocumentReviewPage;

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { MessageSquare, Send } from "lucide-react";
import { ErrorState, LoadingState } from "@/shared/components/ui";
import { useAuth } from "@/features/auth/context/AuthContext";
import { messageService } from "@/features/messages/services/messageService";
import { API_BASE } from "@/shared/services/apiEndpoints";
import { formatDateTime } from "@/shared/utils/format";
import { getErrorMessage } from "@/shared/utils/errors";

interface AgreementChatProps {
  agreementId: string;
  counterpartyName: string;
}

function AgreementChat({ agreementId, counterpartyName }: AgreementChatProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);
  const listRef = useRef<HTMLDivElement | null>(null);

  const messagesQuery = useQuery({
    queryKey: ["agreement-messages", agreementId],
    queryFn: () => messageService.thread(agreementId),
    refetchInterval: 30_000,
  });

  useEffect(() => {
    if (messagesQuery.data) {
      const node = listRef.current;
      if (node) node.scrollTop = node.scrollHeight;
    }
  }, [messagesQuery.data]);

  useEffect(() => {
    if (typeof EventSource === "undefined") return;
    const source = new EventSource(`${API_BASE}messages/agreement/${agreementId}/stream/`, {
      withCredentials: true,
    });
    const handleUpdate = () => {
      void queryClient.invalidateQueries({ queryKey: ["agreement-messages", agreementId] });
    };
    source.addEventListener("update", handleUpdate);
    return () => {
      source.removeEventListener("update", handleUpdate);
      source.close();
    };
  }, [agreementId, queryClient]);

  const handleSend = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = content.trim();
    if (!trimmed || sending) return;

    setSending(true);
    try {
      await messageService.send(agreementId, trimmed);
      setContent("");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["agreement-messages", agreementId] }),
        queryClient.invalidateQueries({ queryKey: ["notifications-unread-count"] }),
      ]);
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not send your message."));
    } finally {
      setSending(false);
    }
  };

  const messages = messagesQuery.data || [];

  return (
    <section className="card p-6">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          <MessageSquare size={19} />
        </span>
        <div>
          <h2 className="font-semibold text-slate-900">Messages</h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Chat with {counterpartyName} about this agreement. New messages are delivered to notifications.
          </p>
        </div>
      </div>

      <div className="mt-5">
        {messagesQuery.isLoading ? (
          <LoadingState label="Loading messages..." />
        ) : messagesQuery.isError ? (
          <ErrorState
            message={getErrorMessage(messagesQuery.error, "Messages could not be loaded.")}
            onRetry={messagesQuery.refetch}
          />
        ) : (
          <div
            ref={listRef}
            className="max-h-96 space-y-3 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-4"
          >
            {messages.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                No messages yet. Send the first message to {counterpartyName}.
              </p>
            ) : (
              messages.map((message) => {
                const mine = message.sender === user?.id;
                return (
                  <div
                    key={message.message_id}
                    className={`flex flex-col ${mine ? "items-end" : "items-start"}`}
                  >
                    {!mine && (
                      <span className="mb-1 text-xs font-medium text-slate-500">
                        {message.sender_name}
                      </span>
                    )}
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                        mine
                          ? "rounded-br-sm bg-blue-600 text-white"
                          : "rounded-bl-sm border border-slate-200 bg-white text-slate-700"
                      }`}
                    >
                      <p className="whitespace-pre-line break-words leading-relaxed">
                        {message.content}
                      </p>
                    </div>
                    <span className="mt-1 text-[11px] text-slate-400">
                      {formatDateTime(message.sent_at)}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        )}

        <form onSubmit={handleSend} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <label htmlFor={`chat-message-${agreementId}`} className="sr-only">
            Message {counterpartyName}
          </label>
          <input
            id={`chat-message-${agreementId}`}
            className="input flex-1"
            placeholder={`Write a message to ${counterpartyName}...`}
            maxLength={4000}
            value={content}
            onChange={(event) => setContent(event.target.value)}
            disabled={sending}
          />
          <button type="submit" className="btn-primary" disabled={sending || !content.trim()}>
            <Send size={16} /> {sending ? "Sending..." : "Send"}
          </button>
        </form>
      </div>
    </section>
  );
}

export default AgreementChat;

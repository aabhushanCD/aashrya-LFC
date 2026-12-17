export interface ChatMessage {
  message_id: string;
  agreement: string;
  sender: number;
  sender_name: string;
  receiver: number;
  receiver_name: string;
  content: string;
  is_read: boolean;
  sent_at: string;
}

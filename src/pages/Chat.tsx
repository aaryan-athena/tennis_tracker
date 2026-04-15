import DashboardLayout from "@/components/DashboardLayout";
import { motion } from "framer-motion";
import { Send, Loader2, MessageSquare } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import {
  subscribeToConversations,
  subscribeToMessages,
  sendMessage,
  Conversation,
  Message,
} from "@/lib/firestore";
import { useToast } from "@/hooks/use-toast";

function formatTime(ts: any): string {
  if (!ts) return "";
  const date = ts.toDate ? ts.toDate() : new Date(ts);
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function Chat() {
  const { currentUser, userProfile } = useAuth();
  const { toast } = useToast();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [loadingConvs, setLoadingConvs] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Subscribe to conversations
  useEffect(() => {
    if (!currentUser) return;
    const unsub = subscribeToConversations(currentUser.uid, (convs) => {
      setConversations(convs);
      setLoadingConvs(false);
      // Auto-select first conversation
      if (!selectedId && convs.length > 0) {
        setSelectedId(convs[0].id!);
      }
    });
    return unsub;
  }, [currentUser]);

  // Subscribe to messages for selected conversation
  useEffect(() => {
    if (!selectedId) return;
    const unsub = subscribeToMessages(selectedId, (msgs) => {
      setMessages(msgs);
    });
    return unsub;
  }, [selectedId]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || !selectedId || !currentUser || !userProfile) return;
    setSending(true);
    try {
      await sendMessage(selectedId, currentUser.uid, userProfile.displayName, input.trim());
      setInput("");
    } catch {
      toast({ title: "Failed to send message", variant: "destructive" });
    } finally {
      setSending(false);
    }
  }

  const selectedConv = conversations.find((c) => c.id === selectedId);
  const otherParticipantName = selectedConv
    ? Object.entries(selectedConv.participantNames).find(
        ([uid]) => uid !== currentUser?.uid
      )?.[1] ?? "Unknown"
    : "";

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl font-display font-bold text-foreground mb-6">Messages</h1>

        <div
          className="grid md:grid-cols-12 gap-0 rounded-xl bg-card border border-border overflow-hidden"
          style={{ height: "calc(100vh - 200px)" }}
        >
          {/* Conversation List */}
          <div className="md:col-span-4 border-r border-border overflow-auto">
            {loadingConvs ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
              </div>
            ) : conversations.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-3 p-6 text-center text-muted-foreground">
                <MessageSquare className="w-10 h-10 opacity-30" />
                <p className="text-sm">No conversations yet.</p>
                <p className="text-xs">Challenge a player to start chatting!</p>
              </div>
            ) : (
              conversations.map((c) => {
                const otherName = Object.entries(c.participantNames).find(
                  ([uid]) => uid !== currentUser?.uid
                )?.[1] ?? "Unknown";
                return (
                  <button
                    key={c.id}
                    onClick={() => setSelectedId(c.id!)}
                    className={`w-full flex items-center gap-3 p-4 text-left transition-colors border-b border-border/50 ${
                      selectedId === c.id ? "bg-secondary/50" : "hover:bg-secondary/20"
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <span className="text-primary font-display font-bold text-sm">
                        {otherName.charAt(0)}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-foreground text-sm truncate">{otherName}</span>
                        {c.lastMessageAt && (
                          <span className="text-xs text-muted-foreground ml-1 flex-shrink-0">
                            {formatTime(c.lastMessageAt)}
                          </span>
                        )}
                      </div>
                      {c.lastMessage && (
                        <p className="text-xs text-muted-foreground truncate">{c.lastMessage}</p>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Chat Area */}
          <div className="md:col-span-8 flex flex-col">
            {!selectedId || !selectedConv ? (
              <div className="flex-1 flex items-center justify-center text-muted-foreground">
                <p className="text-sm">Select a conversation</p>
              </div>
            ) : (
              <>
                {/* Header */}
                <div className="p-4 border-b border-border flex items-center gap-3 flex-shrink-0">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <span className="text-primary font-display font-bold text-xs">
                      {otherParticipantName.charAt(0)}
                    </span>
                  </div>
                  <p className="font-medium text-foreground text-sm">{otherParticipantName}</p>
                </div>

                {/* Messages */}
                <div className="flex-1 p-4 space-y-3 overflow-auto">
                  {messages.map((m) => {
                    const isMe = m.senderId === currentUser?.uid;
                    return (
                      <motion.div
                        key={m.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`flex ${isMe ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-xs lg:max-w-sm px-4 py-2.5 rounded-2xl text-sm ${
                            isMe
                              ? "bg-primary text-primary-foreground rounded-br-md"
                              : "bg-secondary text-secondary-foreground rounded-bl-md"
                          }`}
                        >
                          <p>{m.text}</p>
                          <p
                            className={`text-xs mt-1 ${
                              isMe ? "text-primary-foreground/60" : "text-muted-foreground"
                            }`}
                          >
                            {formatTime(m.timestamp)}
                          </p>
                        </div>
                      </motion.div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input */}
                <form onSubmit={handleSend} className="p-4 border-t border-border flex-shrink-0">
                  <div className="flex gap-2">
                    <input
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder="Type a message..."
                      className="flex-1 px-4 py-2.5 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                    <button
                      type="submit"
                      disabled={sending || !input.trim()}
                      className="px-4 py-2.5 rounded-lg bg-primary text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50"
                    >
                      {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

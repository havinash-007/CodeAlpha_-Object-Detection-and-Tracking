import { Sidebar } from "@/components/sidebar";
import { ChatInterface } from "@/components/chat-interface";

export default function Home() {
  return (
    <div className="min-h-screen flex bg-background">
      <Sidebar />
      <ChatInterface />
    </div>
  );
}

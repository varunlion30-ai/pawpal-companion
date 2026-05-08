import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Download, FileText, File, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface ExportChatHistoryProps {
  messages: Message[];
  conversationTitle?: string | null;
}

export function ExportChatHistory({ messages, conversationTitle }: ExportChatHistoryProps) {
  const [exporting, setExporting] = useState(false);

  const formatMessagesAsText = (): string => {
    const title = conversationTitle || "Chat Conversation";
    const timestamp = format(new Date(), "MMMM d, yyyy 'at' h:mm a");
    
    let content = `${title}\n`;
    content += `Exported on ${timestamp}\n`;
    content += "─".repeat(50) + "\n\n";
    
    messages.forEach((msg) => {
      const role = msg.role === "user" ? "You" : "KIZUNA AI";
      content += `[${role}]\n${msg.content}\n\n`;
    });
    
    return content;
  };

  const exportAsText = () => {
    setExporting(true);
    try {
      const content = formatMessagesAsText();
      const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      
      const filename = `kizuna-chat-${format(new Date(), "yyyy-MM-dd-HHmm")}.txt`;
      
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      toast.success("Chat exported as text file");
    } catch (error) {
      console.error("Export error:", error);
      toast.error("Failed to export chat");
    } finally {
      setExporting(false);
    }
  };

  const exportAsPDF = async () => {
    setExporting(true);
    try {
      const title = conversationTitle || "Chat Conversation";
      const timestamp = format(new Date(), "MMMM d, yyyy 'at' h:mm a");
      
      // Create HTML content for PDF
      let htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>${title}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 40px; max-width: 800px; margin: 0 auto; }
            h1 { color: #7c3aed; margin-bottom: 8px; }
            .timestamp { color: #666; font-size: 14px; margin-bottom: 24px; }
            .message { margin-bottom: 16px; padding: 16px; border-radius: 12px; }
            .user { background: #7c3aed; color: white; margin-left: 60px; }
            .assistant { background: #f3f4f6; margin-right: 60px; }
            .role { font-weight: bold; margin-bottom: 8px; font-size: 12px; text-transform: uppercase; }
            .content { white-space: pre-wrap; line-height: 1.6; }
            .footer { margin-top: 40px; text-align: center; color: #999; font-size: 12px; }
          </style>
        </head>
        <body>
          <h1>🐾 ${title}</h1>
          <p class="timestamp">Exported on ${timestamp}</p>
      `;
      
      messages.forEach((msg) => {
        const role = msg.role === "user" ? "You" : "KIZUNA AI";
        htmlContent += `
          <div class="message ${msg.role}">
            <div class="role">${role}</div>
            <div class="content">${msg.content.replace(/\n/g, "<br>")}</div>
          </div>
        `;
      });
      
      htmlContent += `
          <div class="footer">Exported from KIZUNA - Your AI Pet Companion</div>
        </body>
        </html>
      `;
      
      // Open in new window for printing as PDF
      const printWindow = window.open("", "_blank");
      if (printWindow) {
        printWindow.document.write(htmlContent);
        printWindow.document.close();
        
        // Wait for content to load then trigger print
        printWindow.onload = () => {
          printWindow.print();
        };
        
        toast.success("PDF ready - use Print dialog to save");
      } else {
        toast.error("Please allow popups to export as PDF");
      }
    } catch (error) {
      console.error("Export error:", error);
      toast.error("Failed to export chat");
    } finally {
      setExporting(false);
    }
  };

  if (messages.length === 0) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" disabled={exporting}>
          {exporting ? (
            <Loader2 className="animate-spin" size={14} />
          ) : (
            <Download size={14} />
          )}
          Export
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={exportAsText}>
          <FileText size={14} />
          Export as Text (.txt)
        </DropdownMenuItem>
        <DropdownMenuItem onClick={exportAsPDF}>
          <File size={14} />
          Export as PDF
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

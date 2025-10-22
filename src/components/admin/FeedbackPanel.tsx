import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Trash2, Bug, Lightbulb, MessageSquare } from "lucide-react";

interface FeedbackItem {
  id: string;
  type: string;
  title: string;
  description: string;
  status: string;
  user_email?: string;
  created_at: string;
  metadata?: any;
}

interface FeedbackPanelProps {
  feedback: FeedbackItem[];
  onUpdateStatus: (id: string, status: string) => void;
  onDelete: (id: string) => void;
}

export const FeedbackPanel = ({ feedback, onUpdateStatus, onDelete }: FeedbackPanelProps) => {
  const getTypeIcon = (type: string) => {
    switch (type) {
      case "bug": return <Bug className="w-4 h-4" />;
      case "feature": return <Lightbulb className="w-4 h-4" />;
      default: return <MessageSquare className="w-4 h-4" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "bug": return "destructive";
      case "feature": return "default";
      default: return "secondary";
    }
  };

  return (
    <div className="space-y-4">
      {feedback.length === 0 ? (
        <p className="text-center text-muted-foreground py-8">No feedback yet</p>
      ) : (
        feedback.map((item) => (
          <Card key={item.id} className="p-4 bg-evening-navy/30 border-border/50">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant={getTypeColor(item.type) as any} className="flex items-center gap-1">
                      {getTypeIcon(item.type)}
                      {item.type}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {new Date(item.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <h3 className="font-semibold text-premium-cream">{item.title}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{item.description}</p>
                  {item.user_email && (
                    <p className="text-xs text-muted-foreground mt-2">
                      From: {item.user_email}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Select
                    value={item.status}
                    onValueChange={(value) => onUpdateStatus(item.id, value)}
                  >
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="open">Open</SelectItem>
                      <SelectItem value="working">Working</SelectItem>
                      <SelectItem value="resolved">Resolved</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onDelete(item.id)}
                    className="text-sunset-amber hover:text-sunset-amber/80"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        ))
      )}
    </div>
  );
};

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, Play, CheckCircle, AlertTriangle, XCircle, Copy } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface TestCategory {
  name: string;
  score: number;
  issues: (string | { description: string; priority?: string })[];
  recommendations: (string | { description: string; priority?: string })[];
  priority: "low" | "medium" | "high";
}

export const QATestPanel = () => {
  const [testing, setTesting] = useState(false);
  const [results, setResults] = useState<TestCategory[]>([]);
  const { toast } = useToast();

  const runComprehensiveTest = async () => {
    setTesting(true);
    setResults([]);

    try {
      // Gather system metrics
      const projectMetrics = {
        timestamp: new Date().toISOString(),
        userAgent: navigator.userAgent,
        viewport: {
          width: window.innerWidth,
          height: window.innerHeight
        },
        performance: {
          memory: (performance as any).memory ? {
            usedJSHeapSize: (performance as any).memory.usedJSHeapSize,
            totalJSHeapSize: (performance as any).memory.totalJSHeapSize,
          } : null,
          navigation: performance.getEntriesByType("navigation")[0],
        },
        connection: (navigator as any).connection ? {
          effectiveType: (navigator as any).connection.effectiveType,
          downlink: (navigator as any).connection.downlink,
        } : null,
      };

      const { data, error } = await supabase.functions.invoke('comprehensive-qa-test', {
        body: { projectMetrics }
      });

      if (error) throw error;

      // Parse AI response
      try {
        const analysisText = data.analysis;
        const jsonMatch = analysisText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsedResults = JSON.parse(jsonMatch[0]);
          const categories = Object.entries(parsedResults).map(([key, value]: [string, any]) => ({
            name: key.replace(/_/g, ' ').toUpperCase(),
            score: value.score || 0,
            issues: value.issues || [],
            recommendations: value.recommendations || [],
            priority: value.priority || "medium"
          }));
          setResults(categories);
        } else {
          throw new Error("Unable to parse AI response");
        }
      } catch (parseError) {
        console.error("Parse error:", parseError);
        toast({
          title: "Analysis Complete",
          description: "Raw analysis received but couldn't parse structured data. Check console for details.",
          variant: "destructive"
        });
      }

      toast({
        title: "QA Test Complete",
        description: "Comprehensive analysis finished",
      });
    } catch (error: any) {
      console.error("QA test error:", error);
      toast({
        variant: "destructive",
        title: "Test Failed",
        description: error.message || "Failed to run comprehensive test",
      });
    } finally {
      setTesting(false);
    }
  };

  const copyReportToClipboard = () => {
    if (results.length === 0) return;

    const report = results.map(category => {
      const issues = category.issues.map(issue => 
        typeof issue === 'string' ? issue : issue.description || JSON.stringify(issue)
      ).join('\n');
      
      const recommendations = category.recommendations.map(rec =>
        typeof rec === 'string' ? rec : rec.description || JSON.stringify(rec)
      ).join('\n');

      return `
${category.name}
Score: ${category.score}/100
Priority: ${category.priority}

Issues Found:
${issues}

Recommendations:
${recommendations}
`.trim();
    }).join('\n\n' + '='.repeat(80) + '\n\n');

    const fullReport = `
9-HOLE COMPREHENSIVE QA TEST REPORT
Generated: ${new Date().toLocaleString()}
${'='.repeat(80)}

${report}
`.trim();

    navigator.clipboard.writeText(fullReport).then(() => {
      toast({
        title: "Report Copied!",
        description: "QA test report copied to clipboard",
      });
    }).catch(() => {
      toast({
        variant: "destructive",
        title: "Copy Failed",
        description: "Could not copy report to clipboard",
      });
    });
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high": return "destructive";
      case "medium": return "default";
      case "low": return "secondary";
      default: return "secondary";
    }
  };

  const getScoreIcon = (score: number) => {
    if (score >= 80) return <CheckCircle className="w-5 h-5 text-green-500" />;
    if (score >= 50) return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
    return <XCircle className="w-5 h-5 text-red-500" />;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Comprehensive System Analysis</h3>
          <p className="text-sm text-muted-foreground">AI-powered deep testing for performance, security, and optimization</p>
        </div>
        <div className="flex gap-2">
          {results.length > 0 && (
            <Button
              onClick={copyReportToClipboard}
              variant="outline"
              className="touch-target"
            >
              <Copy className="w-4 h-4 mr-2" />
              Copy Report
            </Button>
          )}
          <Button
            onClick={runComprehensiveTest}
            disabled={testing}
            className="bg-clubhouse-gold hover:bg-clubhouse-gold/90 text-evening-navy"
          >
            {testing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <Play className="w-4 h-4 mr-2" />
                Run Full QA Test
              </>
            )}
          </Button>
        </div>
      </div>

      {results.length > 0 && (
        <ScrollArea className="h-[600px]">
          <div className="space-y-4">
            {results.map((category, idx) => (
              <Card key={idx} className="p-4 border-border/50">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {getScoreIcon(category.score)}
                      <h4 className="font-semibold">{category.name}</h4>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">Score: {category.score}/100</span>
                      <Badge variant={getPriorityColor(category.priority) as any}>
                        {category.priority}
                      </Badge>
                    </div>
                  </div>

                  {category.issues.length > 0 && (
                    <div>
                      <p className="text-sm font-medium text-sunset-amber dark:text-sunset-amber mb-1">Issues Found:</p>
                      <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                        {category.issues.map((issue, i) => (
                          <li key={i}>
                            {typeof issue === 'string' ? issue : issue.description || JSON.stringify(issue)}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {category.recommendations.length > 0 && (
                    <div>
                      <p className="text-sm font-medium text-fairway-green dark:text-fairway-green mb-1">Recommendations:</p>
                      <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                        {category.recommendations.map((rec, i) => (
                          <li key={i}>
                            {typeof rec === 'string' ? rec : rec.description || JSON.stringify(rec)}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </Card>
            ))}
          </div>
        </ScrollArea>
      )}
    </div>
  );
};

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import "https://deno.land/x/xhr@0.1.0/mod.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const startTime = performance.now();
    
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    const { projectMetrics } = await req.json();

    const systemPrompt = `You are an expert QA engineer analyzing a multiplayer golf card game application. 
Provide a comprehensive analysis covering:
1. Performance bottlenecks and optimization opportunities
2. Security vulnerabilities and recommendations
3. Code quality and architectural improvements
4. UX/UI enhancement suggestions
5. Database efficiency and query optimization
6. Real-time functionality reliability
7. Mobile responsiveness and cross-browser compatibility

Return a detailed JSON report with categories: performance, security, code_quality, ux_ui, database, realtime, mobile.
Each category should have: score (0-100), issues (array), recommendations (array), priority (low/medium/high).`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { 
            role: "user", 
            content: `Analyze this application with the following metrics: ${JSON.stringify(projectMetrics, null, 2)}`
          }
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Payment required. Please add credits to your workspace." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error(`AI Gateway error: ${response.status}`);
    }

    const data = await response.json();
    const analysis = data.choices[0].message.content;
    
    const totalTime = performance.now() - startTime;

    return new Response(JSON.stringify({ analysis }), {
      headers: { 
        ...corsHeaders, 
        'Content-Type': 'application/json',
        'Server-Timing': `total;dur=${totalTime.toFixed(2)}, ai-processing;dur=${totalTime.toFixed(2)}`
      },
    });
  } catch (error) {
    console.error('Error in comprehensive-qa-test:', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

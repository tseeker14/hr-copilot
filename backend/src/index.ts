export interface Env {
  DB: D1Database;
  ANALYTICS: KVNamespace;
  DOCUMENTS: R2Bucket;
  RAG_API_URL: string;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
  timestamp?: number;
}

export interface Source {
  source: string;
  text: string;
  chunk_id: number;
  score: number;
}

export interface ChatRequest {
  message: string;
  history?: ChatMessage[];
}

export interface ChatResponse {
  answer: string;
  sources: Source[];
  done: boolean;
}

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: CORS_HEADERS });
    }

    try {
      if (path === "/api/chat" && request.method === "POST") {
        return await handleChat(request, env);
      }

      if (path === "/api/search" && request.method === "POST") {
        return await handleSearch(request, env);
      }

      if (path === "/api/analytics" && request.method === "GET") {
        return await handleAnalytics(request, env);
      }

      if (path === "/api/health" && request.method === "GET") {
        return new Response(
          JSON.stringify({ status: "healthy", timestamp: Date.now() }),
          { headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
        );
      }

      return new Response("Not Found", { status: 404, headers: CORS_HEADERS });
    } catch (error) {
      console.error("Error:", error);
      return new Response(
        JSON.stringify({ error: "Internal server error" }),
        { status: 500, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
      );
    }
  },
};

async function handleChat(request: Request, env: Env): Promise<Response> {
  const body: ChatRequest = await request.json();
  const { message, history } = body;

  if (!message) {
    return new Response(
      JSON.stringify({ error: "Message is required" }),
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const ragApiUrl = env.RAG_API_URL || "http://localhost:8000";

  const searchResponse = await fetch(`${ragApiUrl}/search`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query: message, top_k: 5 }),
  });

  if (!searchResponse.ok) {
    return new Response(
      JSON.stringify({ error: "RAG service unavailable" }),
      { status: 503, headers: CORS_HEADERS }
    );
  }

  const ragResult = await searchResponse.json();
  
  await logQuery(env, message, ragResult.sources);

  const response: ChatResponse = {
    answer: ragResult.answer || generateMockAnswer(message, ragResult.sources),
    sources: ragResult.sources,
    done: true,
  };

  return new Response(JSON.stringify(response), {
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  });
}

async function handleSearch(request: Request, env: Env): Promise<Response> {
  const body = await request.json();
  const { query } = body;

  if (!query) {
    return new Response(
      JSON.stringify({ error: "Query is required" }),
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const ragApiUrl = env.RAG_API_URL || "http://localhost:8000";
  const response = await fetch(`${ragApiUrl}/search`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, top_k: 5 }),
  });

  const result = await response.json();
  return new Response(JSON.stringify(result), {
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  });
}

async function handleAnalytics(request: Request, env: Env): Promise<Response> {
  const analyticsData = await env.ANALYTICS.get("query_log", "json");
  
  return new Response(
    JSON.stringify({ queries: analyticsData || [] }),
    { headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
  );
}

async function logQuery(env: Env, query: string, sources: Source[]): Promise<void> {
  const logEntry = {
    query,
    sources: sources.map(s => s.source),
    timestamp: new Date().toISOString(),
  };

  try {
    const existing = await env.ANALYTICS.get("query_log", "json") as any[] || [];
    const updated = [...existing.slice(-99), logEntry];
    await env.ANALYTICS.put("query_log", JSON.stringify(updated));
  } catch (e) {
    console.error("Failed to log query:", e);
  }

  try {
    await env.DB.prepare(
      "INSERT INTO query_log (query, sources, timestamp) VALUES (?, ?, ?)"
    ).bind(query, JSON.stringify(sources), new Date().toISOString()).run();
  } catch (e) {
    console.error("D1 logging not available:", e);
  }
}

function generateMockAnswer(query: string, sources: Source[]): string {
  const queryLower = query.toLowerCase();
  
  if (queryLower.includes("401k") || queryLower.includes("retirement")) {
    return `Based on the benefits policy, we offer a 401(k) plan with immediate eligibility. The company matches 100% of your first 3% contribution plus 50% of the next 2%. You can choose between traditional and Roth options.`;
  }
  
  if (queryLower.includes("pto") || queryLower.includes("vacation") || queryLower.includes("leave")) {
    return `Our leave policy provides PTO based on tenure: 15 days for 0-2 years, 20 days for 3-5 years, 25 days for 6-10 years, and 30 days for 10+ years. PTO accrues monthly and you can carry over up to 5 days per year.`;
  }
  
  if (queryLower.includes("remote") || queryLower.includes("work from home")) {
    return `Our remote work policy allows eligible employees to work from home after a 90-day probation period with manager approval. We offer fully remote, hybrid, and flexible hour options. You'll receive a $500 home office stipend.`;
  }
  
  if (queryLower.includes("health") || queryLower.includes("insurance") || queryLower.includes("medical")) {
    return `We offer comprehensive health insurance including PPO, HMO, and HDHP plans. PPO premiums are $150/month individual or $400/month for family. Dental and vision coverage is also included.`;
  }
  
  if (queryLower.includes("parental") || queryLower.includes("pregnancy") || queryLower.includes("birth")) {
    return `Our parental leave policy provides 12 weeks paid leave for primary caregivers and 4 weeks for secondary caregivers. You must have 12 months of employment and 1,250 hours worked in the past year to qualify.`;
  }
  
  if (sources.length > 0) {
    const sourceNames = [...new Set(sources.map(s => s.source))].join(", ");
    return `Based on the ${sourceNames}, I found relevant information. However, I'm currently running in demo mode with mock responses. Connect an LLM API for full AI-powered answers with citations.`;
  }
  
  return `I don't have enough information in the policy documents to answer that question accurately. Please contact HR at hr@company.com for specific inquiries.`;
}

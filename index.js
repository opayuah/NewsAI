import fetch from "node-fetch";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

// Use NEWS_API_KEY from environment variables for security
const NEWS_API_KEY = process.env.NEWS_API_KEY;

if (!NEWS_API_KEY) {
  console.error("ERROR: Please set the NEWS_API_KEY environment variable.");
  process.exit(1);
}

const TOP_HEADLINES_URL = `https://newsapi.org/v2/top-headlines?country=us&pageSize=5&apiKey=${NEWS_API_KEY}`;

const server = new McpServer({
  name: "AI News MCP Server",
  version: "1.1.0",
});

// Tool to get latest top headlines
server.tool("get-latest-news", {}, async () => {
  try {
    const response = await fetch(TOP_HEADLINES_URL);
    const data = await response.json();

    if (data.status !== "ok") {
      return {
        content: [{ type: "text", text: "Sorry, unable to fetch news right now." }],
      };
    }

    const headlines = data.articles
      .map((a, i) => `${i + 1}. ${a.title}`)
      .join("\n");

    return {
      content: [{ type: "text", text: `Latest Headlines:\n${headlines}` }],
    };
  } catch (error) {
    console.error("Error fetching latest news:", error);
    return {
      content: [{ type: "text", text: "Oops! Something went wrong fetching news." }],
    };
  }
});

// Tool to search news by keyword
server.tool(
  "search-news",
  { query: z.string().min(1) },
  async ({ query }) => {
    try {
      const searchUrl = `https://newsapi.org/v2/everything?q=${encodeURIComponent(
        query
      )}&pageSize=5&apiKey=${NEWS_API_KEY}`;

      const response = await fetch(searchUrl);
      const data = await response.json();

      if (data.status !== "ok") {
        return {
          content: [{ type: "text", text: "Sorry, unable to search news right now." }],
        };
      }

      if (data.articles.length === 0) {
        return {
          content: [{ type: "text", text: `No news found for "${query}".` }],
        };
      }

      const results = data.articles
        .map((a, i) => `${i + 1}. ${a.title} (${a.source.name})`)
        .join("\n");

      return {
        content: [{ type: "text", text: `Search results for "${query}":\n${results}` }],
      };
    } catch (error) {
      console.error("Error searching news:", error);
      return {
        content: [{ type: "text", text: "Oops! Something went wrong searching news." }],
      };
    }
  }
);

console.log("Starting AI News MCP Server...");

await server.connect(new StdioServerTransport());
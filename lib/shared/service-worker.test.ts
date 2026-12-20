import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

type FetchHandler = (event: { request: Request; respondWith: (response: Promise<Response>) => void }) => void;

function createWorker() {
  const handlers = new Map<string, FetchHandler>();
  const entries = new Map<string, Response>();
  const cache = {
    match: vi.fn(async (request: Request) => entries.get(request.url)?.clone()),
    put: vi.fn(async (request: Request, response: Response) => {
      entries.set(request.url, response.clone());
    }),
  };
  const fetch = vi.fn<(request: Request, init?: RequestInit) => Promise<Response>>();

  runInNewContext(readFileSync(new URL("../../public/sw.js", import.meta.url), "utf8"), {
    self: {
      location: { origin: "http://localhost:3000" },
      addEventListener: (type: string, handler: FetchHandler) => handlers.set(type, handler),
    },
    caches: { open: vi.fn(async () => cache) },
    fetch,
    URL,
    Set,
    Error,
  });

  async function request(url: string) {
    let response: Promise<Response> | undefined;
    handlers.get("fetch")!({
      request: new Request(url),
      respondWith: (result) => { response = result; },
    });
    if (!response) throw new Error("The service worker did not handle the request");
    return response;
  }

  return { cache, entries, fetch, request };
}

describe("offline Next.js assets", () => {
  const url = "http://localhost:3000/_next/static/chunks/app_page_module.css";

  it("revalidates cached styles and replaces stale content", async () => {
    const worker = createWorker();
    worker.entries.set(url, new Response("old styles"));
    worker.fetch.mockResolvedValue(new Response("new styles"));

    expect(await (await worker.request(url)).text()).toBe("new styles");
    expect(worker.fetch).toHaveBeenCalledWith(expect.any(Request), { cache: "no-cache" });
    expect(await (await worker.cache.match(new Request(url)))?.text()).toBe("new styles");
  });

  it("uses the cached asset when the network is unavailable", async () => {
    const worker = createWorker();
    worker.entries.set(url, new Response("offline styles"));
    worker.fetch.mockRejectedValue(new TypeError("Network unavailable"));

    expect(await (await worker.request(url)).text()).toBe("offline styles");
  });

  it("reports an unavailable asset when there is no offline copy", async () => {
    const worker = createWorker();
    worker.fetch.mockRejectedValue(new TypeError("Network unavailable"));

    await expect(worker.request(url)).rejects.toThrow("No offline asset is available");
  });
});

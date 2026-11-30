import { expect, it, vi } from "vitest";
import { createEspnSource } from "./sources/espn";
import { espnResponses } from "./sources/fixtures/espn/responses";
import { cacheSource } from "./cache";

it("caches inside the live window and separates arguments", async () => {
  let now = 0;
  const fetcher = vi.fn(async () => Response.json(espnResponses.summary));
  const stored = new Map<string, { response: Response; expires: number }>();
  const cache = {
    async match(key: string) {
      const entry = stored.get(key);
      return entry && now < entry.expires ? entry.response.clone() : undefined;
    },
    async put(key: string, response: Response) {
      const seconds = Number(response.headers.get("Cache-Control")?.split("=")[1]);
      stored.set(key, { response: response.clone(), expires: now + seconds });
    },
  };
  const source = cacheSource(createEspnSource(fetcher), cache, "https://example.com");
  expect(await source.game("101")).toMatchObject({ kind: "available" });
  now = 9;
  await source.game("101");
  expect(fetcher).toHaveBeenCalledTimes(1);
  await source.game("102");
  expect(fetcher).toHaveBeenCalledTimes(2);
  now = 10;
  await source.game("101");
  expect(fetcher).toHaveBeenCalledTimes(3);
});

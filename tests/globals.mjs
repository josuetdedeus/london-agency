// The few browser things the site's modules touch, so they can run in Node.
import { readFileSync } from "node:fs";

const shelf = () => {
  const items = new Map();
  return { getItem: key => items.get(key) ?? null, setItem: (key, value) => items.set(key, String(value)), removeItem: key => items.delete(key), items };
};
globalThis.localStorage = shelf();
globalThis.sessionStorage = shelf();
globalThis.location ??= { origin: "http://localhost:4173", href: "http://localhost:4173/", host: "localhost:4173" };
globalThis.document ??= { querySelector: () => null, querySelectorAll: () => [], documentElement: { dataset: { take: "london" } }, addEventListener() {} };
export const site = path => new URL(`../site/${path}`, import.meta.url);
export const read = path => readFileSync(site(path), "utf8");
const net = globalThis.fetch;
globalThis.fetch = async (input, options) => {
  const url = String(input?.url ?? input);
  if (url.endsWith("houses.json")) {
    return new Response(read("houses.json"), { headers: { "Content-Type": "application/json" } });
  }
  return net(input, options);
};

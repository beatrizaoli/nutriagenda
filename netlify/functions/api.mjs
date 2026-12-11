import { getStore } from "@netlify/blobs";
import { criarApp } from "../lib/app.mjs";

const app = criarApp((nome) => getStore({ name: nome, consistency: "strong" }));

export default (req) => app(req);

export const config = { path: "/api/*" };

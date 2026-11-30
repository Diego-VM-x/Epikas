import path from "node:path";
import { fileURLToPath } from "node:url";

const directorio = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Hay dos lockfiles (app Vite y esta app): indicamos explícitamente la raíz.
  outputFileTracingRoot: path.join(directorio, ".."),
};

export default nextConfig;

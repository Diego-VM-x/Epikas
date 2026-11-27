import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

describe("política de scripts de instalación", () => {
  it("declara explícitamente los tres postinstall pendientes", () => {
    const pkg = JSON.parse(readFileSync("package.json", "utf8")) as {
      allowScripts?: Record<string, boolean>;
    };
    const claves = Object.keys(pkg.allowScripts ?? {});
    const cubre = (nombre: string) =>
      claves.some((k) => k === nombre || k.startsWith(`${nombre}@`));

    expect(cubre("esbuild")).toBe(true);
    expect(cubre("protobufjs")).toBe(true);
    expect(cubre("@firebase/util")).toBe(true);
  });
});

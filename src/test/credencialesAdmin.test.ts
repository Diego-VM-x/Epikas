import { describe, expect, it } from "vitest";
import { createPrivateKey } from "node:crypto";
import { cuentaDesde, normalizarPem } from "../../api/_firebaseAdmin";

const buena = [
  "-----BEGIN PRIVATE KEY-----",
  "MIIEvwIBADANBgkqhkiG9w0BAQEFAASCBKkwggSlAgEAAoIBAQC+08uqac4L60mx",
  "AHxmYq9otRywPvbczIj7FUp1ao0Ae2XDcJaTpxif0qiIVaXm/E4KUEKgf97epya9",
  "PW5PV4UqhUAMNyBurpD1k2NEthBVJ6KmwZXCjpuT8QVZv+YCr8D735HfDSd1dYOp",
  "ZHvp74n9w2I2BxdKxZyENKeR1cCUoTu4OHtrSXe/FlgZGL9T/u/x4moII6LSyZ6y",
  "STtjFIF5W6M+PMU6yhBSdSx6qdR6Bj15FrdblDZAMBi9UF6HklCuDmBQ+Ul3nwl5",
  "yid37YvOA+UGjf3nxbLgCESmIsa/UuR6i7n8G5w8ZsJEJJrO9oeJgrYjNUJ0YNPp",
  "6bIir3MhAgMBAAECggEAA1feNSgtQ6bRs8HbnBbZpkDJjdItlKbZ9cWsyDe3nJD8",
  "4n6fCbtTRm4MNTbEbUKBesNnFm0lFkMpDebVD1tr/ienXIts9Fl3OVE1q5URvk8v",
  "ZaLlvPrPAZmW95iBxu1luPf01BrEtKVsWwfzVpDzesRc/K+1PhJuHIAYaTj8qrHs",
  "dJqHJmTWfO2ux9aGB2FE5wmOx/A5xHbR4nURyXHSzjVauBpti/hpw+wV1Fy+paCd",
  "aYQwaISFAiiFRxaIrrkutv7NgvvPYT5NA07GFzpmyvWSUHZDK2EeBdPjaYZQeFqx",
  "GpvIeuHI4rwnsHPTgv8R943IMVxCZUBt1GMkd3aWMQKBgQDjrgHrIKxRiWEHCPzd",
  "arjDJ3fforrSDjMnJvwI2OfgXmOhSZWw3uHqieqRQyn8aoiSKVR3iJzIqjhjZ+Pd",
  "3I0dbsVzdAEpeoHaEi/dQ+qY7eOlqXXOcsb4uYKmcdqMhl7ObElhqBPpEKwUtCU1",
  "FuBSUcJ/p7b09dldfYz8UcL8kQKBgQDWkEyp6+LrmHSZATbZOS5BWJ4rIyWheNTf",
  "sDYxKDNYkQhFoi4sgNDPRQ5gFpwzHMvSYkigoFQwBeo7yEMuRMubTVPSJEI4Tq1X",
  "Zt6xCwfHjgJkutiVpxG6e7ZoHS7hfRLO6AE/sjaoK/T/uilZhhHXKB2wiQVfl+bw",
  "6UD/iV6VkQKBgQDV7Qesb7S5oAVk4NMHEGGuLIV7waEcAW+a2Ax0G6ozrTybrVJT",
  "L/jBsPiPqLXokAjmnKLa9aeq/BWjgVgffD2zbANmqZb17D/aMMB8fHYPX2ZIn+Mr",
  "Kbk+tr/FuLCK3S5zcle4xH6AvMOTaHiVW3tGnb/Mxj8oB2BHcdJoukIloQKBgQCs",
  "qR4oNvw6XkqlvYZns033o9pUGEp18AhNoT1avWDkSoF/l4zUnyxpPsbcqBU2RFv4",
  "hsKvD5XvtzLQvMzi9NVrugRTvH3VVerDxLI7ggbWnP5sFLepZfIsQNV+Xs2VAtMZ",
  "0TUADudQ2V6kUyhnNC4zF8MchobecByVjP6TI/YLIQKBgQDT6sPG1hQaQKZsqvMY",
  "JvLq6vlNUmE038xKMxNUQy4cd5BuBQ2LOuxPEPmdqFRnDjsQOODV16Cx2zzmBmQS",
  "ba0VkNTs+c5SiyhVM4j8XZbSitFXn2E54k6VlmD/WDrtwFFu6kHo7sT60dwjo03v",
  "gDNxGPyXt91dwRk1KvhZ+/QsPQ==",
  "-----END PRIVATE KEY-----",
  "",
].join("\n");

function legible(valor: string): boolean {
  try {
    createPrivateKey({ key: normalizarPem(valor), format: "pem" });
    return true;
  } catch {
    return false;
  }
}

describe("normalizarPem", () => {
  it("acepta el PEM original y sus variantes mal pegadas", () => {
    expect(legible(buena)).toBe(true);
    expect(legible(buena.replace(/\n/g, "\r\n"))).toBe(true);
    expect(legible(buena.replace(/\n/g, ""))).toBe(true);
    expect(legible(buena.replace(/\n/g, "\\n"))).toBe(true);
    expect(legible(buena.replace(/\n/g, "\\\\n"))).toBe(true);
    expect(legible(buena.replace(/\n/g, " \t\r\n"))).toBe(true);
  });
});

describe("cuentaDesde", () => {
  it("reconstruye la credencial desde base64 igual que desde el JSON", () => {
    const crudo = JSON.stringify({
      type: "service_account",
      project_id: "epikas-accesorios",
      private_key: buena,
    });
    const b64 = Buffer.from(crudo, "utf8").toString("base64");
    const desdeBase64 = cuentaDesde(Buffer.from(b64, "base64").toString("utf8"));
    const desdeJson = cuentaDesde(crudo);
    expect(desdeBase64).toEqual(desdeJson);
    expect(() =>
      createPrivateKey({
        key: (desdeBase64 as { private_key: string }).private_key,
        format: "pem",
      }),
    ).not.toThrow();
  });
});

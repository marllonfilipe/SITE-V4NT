export const cleanText = (value, max = 200) => String(value || "").trim().slice(0, max);

export const validId = (value) => /^[A-Za-z0-9_-]{1,80}$/.test(String(value || ""));

export const validUid = (value) =>
  typeof value === "string" && value.length > 0 && value.length <= 128 && !value.includes("/");

export const nowDate = () =>
  new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });

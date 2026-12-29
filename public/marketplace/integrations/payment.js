(function () {
  "use strict";

  let sdkPromise;
  let controller;

  function newAttemptId() {
    if (window.crypto?.randomUUID) return window.crypto.randomUUID();
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = [...bytes].map((value) => value.toString(16).padStart(2, "0")).join("");
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }

  function loadSdk() {
    if (window.MercadoPago) return Promise.resolve();
    if (!sdkPromise) sdkPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://sdk.mercadopago.com/js/v2";
      script.async = true;
      script.onload = resolve;
      script.onerror = () => reject(new Error("Não foi possível carregar o checkout seguro."));
      document.head.appendChild(script);
    });
    return sdkPromise;
  }

  async function unmount() {
    if (controller) {
      try { await controller.unmount(); } catch { /* already unmounted */ }
      controller = null;
    }
  }

  function sanitizeResult(value) {
    const result = value && typeof value === "object" ? value : {};
    return {
      orderId: String(result.orderId || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80),
      status: ["approved", "pending", "in_process", "rejected", "cancelled"].includes(result.status) ? result.status : "rejected",
      statusDetail: String(result.statusDetail || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80),
      qrCode: String(result.qrCode || "").slice(0, 1500),
      qrCodeBase64: /^[A-Za-z0-9+/=]{1,200000}$/.test(String(result.qrCodeBase64 || "")) ? String(result.qrCodeBase64) : "",
      ticketUrl: String(result.ticketUrl || "").slice(0, 500),
    };
  }

  async function mount({ adapter, config, amount, payer, courseId, expertId = "", productType = "course", coupon, includeBump, onResult, onError }) {
    await unmount();
    const attemptId = newAttemptId();
    const target = document.getElementById("paymentBrick_container");
    if (!target) return;
    const publicKey = config?.payments?.mercadoPago?.publicKey;
    if (!publicKey) {
      target.innerHTML = '<div class="demo-note"><span aria-hidden="true">◈</span><span><b>Pagamento temporariamente indisponível.</b> Tente novamente mais tarde.</span></div>';
      return;
    }
    await loadSdk();
    const mp = new window.MercadoPago(publicKey, { locale: "pt-BR" });
    const bricks = mp.bricks({ theme: "dark" });
    controller = await bricks.create("payment", "paymentBrick_container", {
      initialization: {
        amount: Number(amount),
        payer: { email: payer?.email || "" },
      },
      customization: {
        visual: { style: { theme: "dark" } },
        paymentMethods: {
          bankTransfer: "all",
          ticket: "all",
          creditCard: "all",
          debitCard: "all",
          prepaidCard: "all",
        },
      },
      callbacks: {
        onReady: () => target.removeAttribute("aria-busy"),
        onSubmit: async ({ formData }) => {
          try {
            const result = await adapter.processPayment({ attemptId, courseId, expertId, productType, coupon, includeBump, formData });
            await onResult(sanitizeResult(result));
          } catch (error) {
            onError(error);
            throw error;
          } finally {
            if (formData && typeof formData === "object") {
              Object.keys(formData).forEach((key) => { formData[key] = undefined; });
            }
          }
        },
        onError: (error) => onError(error),
      },
    });
  }

  async function mountSubscription({ adapter, config, amount, payer, planId, isMiniExpert = false, onResult, onError }) {
    await unmount();
    const attemptId = newAttemptId();
    const target = document.getElementById("subscriptionBrick_container");
    if (!target) return;
    const publicKey = config?.payments?.mercadoPago?.publicKey;
    if (!publicKey) throw new Error("Assinaturas temporariamente indisponíveis.");
    await loadSdk();
    const mp = new window.MercadoPago(publicKey, { locale: "pt-BR" });
    const bricks = mp.bricks({ theme: "dark" });
    controller = await bricks.create("payment", "subscriptionBrick_container", {
      initialization: { amount: Number(amount), payer: { email: payer?.email || "" } },
      customization: {
        visual: { style: { theme: "dark" } },
        paymentMethods: { creditCard: "all" },
      },
      callbacks: {
        onReady: () => target.removeAttribute("aria-busy"),
        onSubmit: async ({ formData }) => {
          try {
            const result = isMiniExpert
              ? await adapter.processMiniExpertSubscription({ attemptId, planId, formData })
              : await adapter.processSubscription({ attemptId, planId, formData });
            await onResult(result);
          } catch (error) {
            onError(error);
            throw error;
          } finally {
            if (formData && typeof formData === "object") Object.keys(formData).forEach((key) => { formData[key] = undefined; });
          }
        },
        onError,
      },
    });
  }

  window.VantPayments = { mount, mountSubscription, unmount, sanitizeResult };
}());

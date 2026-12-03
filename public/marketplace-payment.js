(function () {
  "use strict";

  let sdkPromise;
  let controller;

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

  async function mount({ adapter, config, amount, payer, courseId, coupon, includeBump, onResult, onError }) {
    await unmount();
    const target = document.getElementById("paymentBrick_container");
    if (!target) return;
    const publicKey = config?.payments?.mercadoPago?.publicKey;
    if (!publicKey) {
      target.innerHTML = '<div class="demo-note"><span aria-hidden="true">◈</span><span><b>Checkout nativo preparado.</b> Informe a Public Key do Mercado Pago no ambiente de implantação para ativar Pix, boleto e cartão tokenizado.</span></div>';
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
            const result = await adapter.processPayment({ courseId, coupon, includeBump, formData });
            await onResult(result);
          } catch (error) {
            onError(error);
            throw error;
          }
        },
        onError: (error) => onError(error),
      },
    });
  }

  window.VantPayments = { mount, unmount };
}());

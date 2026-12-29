const assert = require("node:assert/strict");
const test = require("node:test");

const axios = require("axios");
const {
  normalizePhoneNumber,
  sendOrderConfirmation,
} = require("../services/whatsappService");

const environmentKeys = [
  "WHATSAPP_ACCESS_TOKEN",
  "WHATSAPP_PHONE_NUMBER_ID",
  "WHATSAPP_TEMPLATE_NAME",
  "WHATSAPP_TEMPLATE_LANGUAGE",
  "WHATSAPP_GRAPH_API_VERSION",
  "WHATSAPP_DEFAULT_COUNTRY_CODE",
];

const captureEnvironment = () =>
  Object.fromEntries(
    environmentKeys.map((key) => [key, process.env[key]])
  );

const restoreEnvironment = (originalEnvironment) => {
  environmentKeys.forEach((key) => {
    if (originalEnvironment[key] === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = originalEnvironment[key];
    }
  });
};

const configureWhatsApp = () => {
  process.env.WHATSAPP_ACCESS_TOKEN = "test-access-token";
  process.env.WHATSAPP_PHONE_NUMBER_ID = "test-phone-number-id";
  process.env.WHATSAPP_TEMPLATE_NAME = "restaurant_order_confirmation";
  process.env.WHATSAPP_TEMPLATE_LANGUAGE = "en_US";
  process.env.WHATSAPP_GRAPH_API_VERSION = "v27.0";
  process.env.WHATSAPP_DEFAULT_COUNTRY_CODE = "91";
};

test("does not send a message without explicit customer consent", async () => {
  const originalPost = axios.post;
  let requestCount = 0;
  axios.post = async () => {
    requestCount += 1;
  };

  try {
    const result = await sendOrderConfirmation({
      whatsappOptIn: false,
    });

    assert.deepEqual(result, { status: "not_requested" });
    assert.equal(requestCount, 0);
  } finally {
    axios.post = originalPost;
  }
});

test("reports missing WhatsApp configuration without sending a request", async () => {
  const originalEnvironment = captureEnvironment();
  const originalPost = axios.post;
  const originalConsoleError = console.error;
  let requestCount = 0;
  environmentKeys.forEach((key) => delete process.env[key]);
  axios.post = async () => {
    requestCount += 1;
  };
  console.error = () => {};

  try {
    const result = await sendOrderConfirmation({
      whatsappOptIn: true,
      phone: "9876543210",
    });

    assert.deepEqual(result, {
      status: "not_configured",
      errorCode: "missing_configuration",
    });
    assert.equal(requestCount, 0);
  } finally {
    axios.post = originalPost;
    console.error = originalConsoleError;
    restoreEnvironment(originalEnvironment);
  }
});

test("sends the approved template to the normalized customer number", async () => {
  const originalEnvironment = captureEnvironment();
  const originalPost = axios.post;
  let request;
  configureWhatsApp();
  axios.post = async (url, payload, options) => {
    request = { url, payload, options };
    return { data: { messages: [{ id: "wamid.test-message" }] } };
  };

  try {
    const result = await sendOrderConfirmation({
      whatsappOptIn: true,
      phone: "9876543210",
      customerName: "Test Customer",
      orderId: "ORD-123",
      items: [{ name: "Chicken Biryani", quantity: 2 }],
      total: 500,
      tableNumber: "04",
    });

    assert.deepEqual(result, {
      status: "accepted",
      messageId: "wamid.test-message",
    });
    assert.equal(
      request.url,
      "https://graph.facebook.com/v27.0/test-phone-number-id/messages"
    );
    assert.equal(request.payload.to, "919876543210");
    assert.equal(
      request.payload.template.name,
      "restaurant_order_confirmation"
    );
    assert.deepEqual(
      request.payload.template.components[0].parameters.map(
        (parameter) => parameter.text
      ),
      [
        "Test Customer",
        "ORD-123",
        "Chicken Biryani x2",
        "₹500.00",
        "04",
      ]
    );
    assert.equal(
      request.options.headers.Authorization,
      "Bearer test-access-token"
    );
  } finally {
    axios.post = originalPost;
    restoreEnvironment(originalEnvironment);
  }
});

test("reports Meta API failures without throwing", async () => {
  const originalEnvironment = captureEnvironment();
  const originalPost = axios.post;
  const originalConsoleError = console.error;
  configureWhatsApp();
  axios.post = async () => {
    const error = new Error("Meta rejected the request");
    error.response = {
      status: 400,
      data: { error: { code: 131026 } },
    };
    throw error;
  };
  console.error = () => {};

  try {
    const result = await sendOrderConfirmation({
      whatsappOptIn: true,
      phone: "9876543210",
      customerName: "Test Customer",
      orderId: "ORD-123",
      items: [],
      total: 0,
      tableNumber: "04",
    });

    assert.deepEqual(result, {
      status: "failed",
      errorCode: "131026",
    });
  } finally {
    axios.post = originalPost;
    console.error = originalConsoleError;
    restoreEnvironment(originalEnvironment);
  }
});

test("normalizes Indian and international phone numbers", () => {
  assert.equal(normalizePhoneNumber("9876543210", "91"), "919876543210");
  assert.equal(normalizePhoneNumber("+1 (650) 555-1234", "91"), "16505551234");
  assert.equal(normalizePhoneNumber("123", "91"), "");
});

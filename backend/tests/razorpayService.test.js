const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const test = require("node:test");

const axios = require("axios");
const razorpayService = require("../services/razorpayService");

const environmentKeys = [
  "RAZORPAY_KEY_ID",
  "RAZORPAY_KEY_SECRET",
  "RAZORPAY_WEBHOOK_SECRET",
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

test("creates Razorpay orders in INR paise using backend credentials", async () => {
  const originalEnvironment = captureEnvironment();
  const originalPost = axios.post;
  process.env.RAZORPAY_KEY_ID = "rzp_test_key";
  process.env.RAZORPAY_KEY_SECRET = "test_secret";
  let request;
  axios.post = async (url, payload, options) => {
    request = { url, payload, options };
    return {
      data: {
        id: "order_test",
        amount: 12500,
        currency: "INR",
      },
    };
  };

  try {
    const order = await razorpayService.createOrder({
      amount: 12500,
      receipt: "ORD-test",
      notes: { tableNumber: "04" },
    });

    assert.equal(order.id, "order_test");
    assert.equal(request.url, "https://api.razorpay.com/v1/orders");
    assert.deepEqual(request.payload, {
      amount: 12500,
      currency: "INR",
      receipt: "ORD-test",
      notes: { tableNumber: "04" },
    });
    assert.deepEqual(request.options.auth, {
      username: "rzp_test_key",
      password: "test_secret",
    });
  } finally {
    axios.post = originalPost;
    restoreEnvironment(originalEnvironment);
  }
});

test("validates checkout and webhook signatures and rejects mismatches", () => {
  const originalEnvironment = captureEnvironment();
  process.env.RAZORPAY_KEY_ID = "rzp_test_key";
  process.env.RAZORPAY_KEY_SECRET = "test_secret";
  process.env.RAZORPAY_WEBHOOK_SECRET = "webhook_secret";

  try {
    const checkoutSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update("order_test|payment_test")
      .digest("hex");

    assert.equal(
      razorpayService.verifyCheckoutSignature({
        orderId: "order_test",
        paymentId: "payment_test",
        signature: checkoutSignature,
      }),
      true
    );
    assert.equal(
      razorpayService.verifyCheckoutSignature({
        orderId: "order_test",
        paymentId: "payment_test",
        signature: "invalid",
      }),
      false
    );

    const rawBody = Buffer.from('{"event":"payment.captured"}');
    const webhookSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET)
      .update(rawBody)
      .digest("hex");

    assert.equal(
      razorpayService.verifyWebhookSignature(
        rawBody,
        webhookSignature
      ),
      true
    );
    assert.equal(
      razorpayService.verifyWebhookSignature(rawBody, "invalid"),
      false
    );
  } finally {
    restoreEnvironment(originalEnvironment);
  }
});

test("requires Razorpay API credentials before creating an order", async () => {
  const originalEnvironment = captureEnvironment();
  environmentKeys.forEach((key) => delete process.env[key]);

  try {
    assert.equal(razorpayService.isConfigured(), false);
    await assert.rejects(
      razorpayService.createOrder({
        amount: 100,
        receipt: "ORD-test",
      }),
      /Razorpay is not configured/
    );
  } finally {
    restoreEnvironment(originalEnvironment);
  }
});

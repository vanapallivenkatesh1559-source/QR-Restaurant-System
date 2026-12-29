const crypto = require("crypto");
const axios = require("axios");

const RAZORPAY_API_URL = "https://api.razorpay.com/v1";

const getCredentials = () => ({
  keyId: process.env.RAZORPAY_KEY_ID?.trim(),
  keySecret: process.env.RAZORPAY_KEY_SECRET?.trim(),
});

const isConfigured = () => {
  const { keyId, keySecret } = getCredentials();
  return Boolean(keyId && keySecret);
};

const requireCredentials = () => {
  const credentials = getCredentials();

  if (!credentials.keyId || !credentials.keySecret) {
    throw new Error("Razorpay is not configured.");
  }

  return credentials;
};

const createOrder = async ({ amount, receipt, notes = {} }) => {
  const credentials = requireCredentials();

  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new Error("Razorpay order amount must be a positive integer in paise.");
  }

  const response = await axios.post(
    `${RAZORPAY_API_URL}/orders`,
    {
      amount,
      currency: "INR",
      receipt,
      notes,
    },
    {
      auth: {
        username: credentials.keyId,
        password: credentials.keySecret,
      },
      timeout: 15000,
    }
  );

  return response.data;
};

const fetchPayment = async (paymentId) => {
  const credentials = requireCredentials();

  if (typeof paymentId !== "string" || !paymentId.trim()) {
    throw new Error("Razorpay payment ID is required.");
  }

  const response = await axios.get(
    `${RAZORPAY_API_URL}/payments/${encodeURIComponent(paymentId)}`,
    {
      auth: {
        username: credentials.keyId,
        password: credentials.keySecret,
      },
      timeout: 15000,
    }
  );

  return response.data;
};

const matchesSignature = (message, signature, secret) => {
  if (
    typeof message !== "string" ||
    typeof signature !== "string" ||
    !/^[a-f0-9]{64}$/i.test(signature) ||
    !secret
  ) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", secret)
    .update(message)
    .digest();

  const received = Buffer.from(signature, "hex");

  return (
    received.length === expected.length &&
    crypto.timingSafeEqual(received, expected)
  );
};

const verifyCheckoutSignature = ({
  orderId,
  paymentId,
  signature,
}) => {
  const { keySecret } = requireCredentials();

  return matchesSignature(
    `${orderId}|${paymentId}`,
    signature,
    keySecret
  );
};

const verifyWebhookSignature = (rawBody, signature) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();

  if (!secret || !Buffer.isBuffer(rawBody)) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest();

  if (
    typeof signature !== "string" ||
    !/^[a-f0-9]{64}$/i.test(signature)
  ) {
    return false;
  }

  const received = Buffer.from(signature, "hex");

  return (
    received.length === expected.length &&
    crypto.timingSafeEqual(received, expected)
  );
};

module.exports = {
  createOrder,
  fetchPayment,
  isConfigured,
  verifyCheckoutSignature,
  verifyWebhookSignature,
};

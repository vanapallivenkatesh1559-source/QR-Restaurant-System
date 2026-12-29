const axios = require("axios");

const DEFAULT_GRAPH_API_VERSION = "v27.0";
const DEFAULT_COUNTRY_CODE = "91";

const normalizePhoneNumber = (phone, countryCode) => {
  const input = String(phone || "").trim();
  const digits = input.replace(/\D/g, "");
  const defaultCountryCode = String(countryCode || DEFAULT_COUNTRY_CODE)
    .replace(/\D/g, "");

  if (!digits || !defaultCountryCode) {
    return "";
  }

  const number = input.startsWith("+")
    ? digits
    : digits.length === 10
      ? `${defaultCountryCode}${digits}`
      : digits.startsWith(defaultCountryCode)
        ? digits
        : "";

  return number.length >= 8 && number.length <= 15
    ? number
    : "";
};

const getConfiguration = () => {
  const configuration = {
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN?.trim(),
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID?.trim(),
    templateName: process.env.WHATSAPP_TEMPLATE_NAME?.trim(),
    templateLanguage:
      process.env.WHATSAPP_TEMPLATE_LANGUAGE?.trim() || "en_US",
    graphApiVersion:
      process.env.WHATSAPP_GRAPH_API_VERSION?.trim() ||
      DEFAULT_GRAPH_API_VERSION,
    countryCode:
      process.env.WHATSAPP_DEFAULT_COUNTRY_CODE?.trim() ||
      DEFAULT_COUNTRY_CODE,
  };
  const missingVariables = [];

  if (!configuration.accessToken) {
    missingVariables.push("WHATSAPP_ACCESS_TOKEN");
  }
  if (!configuration.phoneNumberId) {
    missingVariables.push("WHATSAPP_PHONE_NUMBER_ID");
  }
  if (!configuration.templateName) {
    missingVariables.push("WHATSAPP_TEMPLATE_NAME");
  }
  if (!/^v\d+\.\d+$/.test(configuration.graphApiVersion)) {
    missingVariables.push("WHATSAPP_GRAPH_API_VERSION");
  }

  return { configuration, missingVariables };
};

const getTemplateParameters = (order) => {
  const items = (order.items || [])
    .map((item) => `${item.name} x${item.quantity}`)
    .join(", ");
  const amount = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(order.total));

  return [
    order.customerName,
    order.orderId,
    items.slice(0, 900),
    amount,
    order.tableNumber || "N/A",
  ].map((text) => ({
    type: "text",
    text: String(text || ""),
  }));
};

const sendOrderConfirmation = async (order) => {
  if (!order.whatsappOptIn) {
    return { status: "not_requested" };
  }

  const { configuration, missingVariables } = getConfiguration();
  if (missingVariables.length) {
    console.error(
      "WhatsApp order confirmation is not configured:",
      missingVariables.join(", ")
    );
    return {
      status: "not_configured",
      errorCode: "missing_configuration",
    };
  }

  const recipient = normalizePhoneNumber(
    order.phone,
    configuration.countryCode
  );
  if (!recipient) {
    return {
      status: "failed",
      errorCode: "invalid_recipient_number",
    };
  }

  const url =
    `https://graph.facebook.com/${configuration.graphApiVersion}/` +
    `${encodeURIComponent(configuration.phoneNumberId)}/messages`;
  const payload = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: recipient,
    type: "template",
    template: {
      name: configuration.templateName,
      language: { code: configuration.templateLanguage },
      components: [
        {
          type: "body",
          parameters: getTemplateParameters(order),
        },
      ],
    },
  };

  try {
    const response = await axios.post(url, payload, {
      headers: {
        Authorization: `Bearer ${configuration.accessToken}`,
        "Content-Type": "application/json",
      },
      timeout: 10000,
    });
    const messageId = response.data?.messages?.[0]?.id;

    if (!messageId) {
      return {
        status: "failed",
        errorCode: "missing_message_id",
      };
    }

    return { status: "accepted", messageId };
  } catch (error) {
    const apiErrorCode = error.response?.data?.error?.code;
    console.error("WhatsApp order confirmation failed.", {
      httpStatus: error.response?.status || null,
      errorCode: apiErrorCode || error.code || "request_failed",
    });

    return {
      status: "failed",
      errorCode: String(apiErrorCode || error.code || "request_failed"),
    };
  }
};

module.exports = {
  normalizePhoneNumber,
  sendOrderConfirmation,
};

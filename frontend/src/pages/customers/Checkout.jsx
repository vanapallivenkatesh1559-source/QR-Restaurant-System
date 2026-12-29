
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  ShoppingBag,
  User,
  MapPin,
  CreditCard,
  CheckCircle,
} from "lucide-react";

import {
  createQrCustomerOrder,
  getQrPaymentConfig,
  verifyQrCustomerOrderPayment,
} from "../../services/orderService";

import "./Checkout.css";

const EMPTY_CART = [];
const RAZORPAY_SCRIPT_URL =
  "https://checkout.razorpay.com/v1/checkout.js";
const wait = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

const loadRazorpayScript = () =>
  new Promise((resolve, reject) => {
    if (window.Razorpay) {
      resolve();
      return;
    }

    const script = document.createElement("script");
    script.src = RAZORPAY_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () =>
      reject(new Error("Unable to load Razorpay checkout."));
    document.body.appendChild(script);
  });

const openRazorpayCheckout = ({ order, customer }) =>
  new Promise((resolve, reject) => {
    let settled = false;
    const fail = (error) => {
      if (settled) return;
      settled = true;
      reject(error);
    };

    const checkout = new window.Razorpay({
      key: order.razorpay.keyId,
      amount: order.razorpay.amount,
      currency: order.razorpay.currency,
      order_id: order.razorpay.orderId,
      name: order.restaurantName || "Restaurant",
      description: `Order ${order.orderId}`,
      prefill: {
        name: customer.name,
        contact: `+91${customer.phone}`,
      },
      handler: (response) => {
        if (settled) return;
        settled = true;
        resolve(response);
      },
      modal: {
        ondismiss: () =>
          fail(
            new Error(
              "Payment was cancelled. You can retry without placing the order again."
            )
          ),
      },
    });

    checkout.on("payment.failed", (response) =>
      fail(
        new Error(
          response.error?.description ||
            "Razorpay could not complete this payment."
        )
      )
    );
    checkout.open();
  });

const Checkout = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const cart = Array.isArray(location.state?.cart)
    ? location.state.cart
    : EMPTY_CART;

  const tableNumber = location.state?.tableNumber || "T01";
  const restaurantId = location.state?.restaurantId || "";
  const qrToken = location.state?.qrToken || "";

  const [customer, setCustomer] = useState({
    name: "",
    phone: "",
    notes: "",
  });

  const [paymentMethod, setPaymentMethod] = useState("COD");
  const [onlinePaymentEnabled, setOnlinePaymentEnabled] = useState(false);
  const [paymentConfigLoading, setPaymentConfigLoading] = useState(true);
  const [paymentConfigError, setPaymentConfigError] = useState("");
  const [pendingOnlineOrder, setPendingOnlineOrder] = useState(null);
  const [whatsappOptIn, setWhatsappOptIn] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    getQrPaymentConfig()
      .then((config) => {
        if (active) {
          setOnlinePaymentEnabled(config.onlinePaymentEnabled);
        }
      })
      .catch((configError) => {
        console.error("Payment configuration error:", configError);
        if (active) {
          setPaymentConfigError(
            "Online payment availability could not be checked."
          );
        }
      })
      .finally(() => {
        if (active) setPaymentConfigLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const total = useMemo(() => {
    return cart.reduce(
      (sum, item) =>
        sum +
        Number(item.price || 0) * Number(item.quantity || 0),
      0
    );
  }, [cart]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setCustomer((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
  };

  const handlePhoneChange = (e) => {
    const value = e.target.value.replace(/\D/g, "").slice(0, 10);

    setCustomer((previous) => ({
      ...previous,
      phone: value,
    }));
    setWhatsappOptIn(false);

    setError("");
  };

  const handleBackToMenu = () => {
    const params = new URLSearchParams({
      table: tableNumber,
      restaurant: restaurantId,
      qr: qrToken,
    });
    navigate(`/menu?${params.toString()}`);
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();

    if (isSubmitting) return;

    setError("");

    if (cart.length === 0) {
      setError("Your cart is empty. Please add food items first.");
      return;
    }

    if (!qrToken || !restaurantId) {
      setError("QR code information is missing. Please scan the table QR code again.");
      return;
    }

    if (!customer.name.trim()) {
      setError("Please enter your full name.");
      return;
    }

    const phone = customer.phone.trim();

    if (!/^[6-9]\d{9}$/.test(phone)) {
      setError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }

    if (total <= 0) {
      setError("Your order total must be greater than zero.");
      return;
    }

    setIsSubmitting(true);

    try {
      let savedOrder = pendingOnlineOrder;

      if (!savedOrder) {
        const orderData = {
          customerName: customer.name.trim(),
          phone,
          notes: customer.notes.trim(),
          whatsappOptIn,
          items: cart.map((item) => ({
            id: item.id,
            quantity: Number(item.quantity),
          })),
          paymentMethod,
        };

        savedOrder = await createQrCustomerOrder(qrToken, orderData);
        if (paymentMethod === "Online") {
          setPendingOnlineOrder(savedOrder);
        }
      }

      if (!savedOrder) {
        throw new Error("Order could not be saved.");
      }

      if (paymentMethod === "Online") {
        if (!onlinePaymentEnabled || !savedOrder.razorpay) {
          throw new Error("Razorpay online payment is not available.");
        }

        await loadRazorpayScript();
        const paymentDetails = await openRazorpayCheckout({
          order: savedOrder,
          customer: {
            name: customer.name.trim(),
            phone,
          },
        });

        let verifiedOrder;
        for (let attempt = 0; attempt < 5; attempt += 1) {
          verifiedOrder = await verifyQrCustomerOrderPayment(
            qrToken,
            savedOrder.id,
            paymentDetails
          );

          if (
            verifiedOrder.paymentStatus !== "Pending" ||
            attempt === 4
          ) {
            break;
          }

          await wait(1500);
        }
        savedOrder = verifiedOrder;

        if (savedOrder.paymentStatus !== "Paid") {
          throw new Error(
            savedOrder.paymentStatus === "Failed"
              ? "Razorpay could not complete this payment. You can retry the same order."
              : "Payment is awaiting capture. Please wait for confirmation before placing another order."
          );
        }

        setPendingOnlineOrder(null);
      }

      // Navigate only after backend confirms successful order
      navigate("/order-success", {
        state: {
          qrToken,
          order: {
            ...savedOrder,
            customer: {
              name: customer.name.trim(),
              phone,
              notes: customer.notes.trim(),
            },
          },
        },
        replace: true,
      });
    } catch (orderError) {
      console.error("Order creation error:", orderError);

      setError(
        orderError.message ||
        "Unable to place your order. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="checkout-page">
      <header className="checkout-header">
        <button type="button" onClick={handleBackToMenu}>
          <ArrowLeft size={18} />
          Back to Menu
        </button>

        <h2>Checkout</h2>

        <span>
          Table: <strong>{tableNumber}</strong>
        </span>
      </header>

      <main className="checkout-container">
        <div className="checkout-title">
          <span>ORDER DETAILS</span>

          <h1>Complete Your Order</h1>

          <p>
            Enter your details and confirm your food order.
          </p>
        </div>

        <div className="checkout-layout">
          <form
            className="checkout-form"
            onSubmit={handlePlaceOrder}
          >
            <section className="checkout-card">
              <h3>
                <User size={19} />
                Customer Information
              </h3>

              <label htmlFor="customer-name">
                Full Name *
              </label>

              <input
                id="customer-name"
                name="name"
                type="text"
                value={customer.name}
                onChange={handleChange}
                disabled={isSubmitting || Boolean(pendingOnlineOrder)}
                placeholder="Enter your full name"
                maxLength={80}
                autoComplete="name"
                required
              />

              <label htmlFor="customer-phone">
                Mobile Number *
              </label>

              <input
                id="customer-phone"
                name="phone"
                type="tel"
                value={customer.phone}
                onChange={handlePhoneChange}
                disabled={isSubmitting || Boolean(pendingOnlineOrder)}
                placeholder="Enter 10-digit mobile number"
                inputMode="numeric"
                maxLength={10}
                autoComplete="tel-national"
                required
              />

              <label className="whatsapp-consent">
                <input
                  type="checkbox"
                  checked={whatsappOptIn}
                  disabled={isSubmitting || Boolean(pendingOnlineOrder)}
                  onChange={(event) =>
                    setWhatsappOptIn(event.target.checked)
                  }
                />
                <span>
                  I agree to receive an order confirmation and updates on
                  WhatsApp at this number.
                </span>
              </label>

              <label htmlFor="customer-notes">
                Special Instructions
              </label>

              <textarea
                id="customer-notes"
                name="notes"
                value={customer.notes}
                onChange={handleChange}
                disabled={isSubmitting || Boolean(pendingOnlineOrder)}
                placeholder="Any special requests? (Optional)"
                rows={3}
                maxLength={500}
              />
            </section>

            <section className="checkout-card">
              <h3>
                <MapPin size={19} />
                Dining Information
              </h3>

              <div className="checkout-table-info">
                <span>Dining Type</span>
                <strong>Dine In</strong>

                <span>Table Number</span>
                <strong>{tableNumber}</strong>
              </div>
            </section>

            <section className="checkout-card">
              <h3>
                <CreditCard size={19} />
                Payment Method
              </h3>

              <label className="payment-option">
                <input
                  type="radio"
                  name="payment"
                  value="COD"
                  checked={paymentMethod === "COD"}
                  disabled={isSubmitting || Boolean(pendingOnlineOrder)}
                  onChange={(e) =>
                    setPaymentMethod(e.target.value)
                  }
                />

                <span>
                  <strong>Cash / Pay at Counter</strong>
                  <small>Pay with cash after your meal.</small>
                </span>
              </label>

              <label className="payment-option">
                <input
                  type="radio"
                  name="payment"
                  value="Online"
                  checked={paymentMethod === "Online"}
                  disabled={
                    paymentConfigLoading ||
                    !onlinePaymentEnabled ||
                    isSubmitting ||
                    Boolean(pendingOnlineOrder)
                  }
                  onChange={(e) =>
                    setPaymentMethod(e.target.value)
                  }
                />

                <span>
                  <strong>Online Payment (Razorpay)</strong>
                  <small>
                    {paymentConfigLoading
                      ? "Checking payment availability..."
                      : onlinePaymentEnabled
                        ? "Pay securely online with Razorpay."
                        : "Unavailable until Razorpay API keys are configured on the backend."}
                  </small>
                </span>
              </label>
              {paymentConfigError && (
                <p className="checkout-error" role="alert">
                  {paymentConfigError}
                </p>
              )}
            </section>

            {error && (
              <p className="checkout-error" role="alert">
                {error}
              </p>
            )}

            <button
              className="place-order-button"
              type="submit"
              disabled={isSubmitting || cart.length === 0}
            >
              {isSubmitting
                ? "Processing..."
                : pendingOnlineOrder
                  ? "Retry Online Payment"
                  : paymentMethod === "Online"
                    ? "Pay & Place Order"
                    : "Confirm Order"}
            </button>
          </form>

          <aside className="checkout-summary">
            <h3>
              <ShoppingBag size={20} />
              Your Order
            </h3>

            {cart.length === 0 ? (
              <p className="checkout-empty">
                Your cart is empty.
              </p>
            ) : (
              cart.map((item, index) => (
                <div
                  className="checkout-item"
                  key={item.id || `${item.name}-${index}`}
                >
                  <div>
                    <strong>{item.name}</strong>

                    <small>
                      ₹{Number(item.price).toFixed(2)} × {item.quantity}
                    </small>
                  </div>

                  <strong>
                    ₹
                    {(
                      Number(item.price) *
                      Number(item.quantity)
                    ).toFixed(2)}
                  </strong>
                </div>
              ))
            )}

            <div className="checkout-total">
              <span>Total Amount</span>

              <strong>₹{total.toFixed(2)}</strong>
            </div>

            <p className="checkout-secure">
              <CheckCircle size={15} />
              Please verify your order before confirming.
            </p>
          </aside>
        </div>
      </main>
    </div>
  );
};

export default Checkout;

# Razorpay QR Checkout Setup

The QR checkout creates Razorpay Orders on the backend, verifies the Checkout
signature, confirms the payment with Razorpay, and updates the MongoDB order.
Admin payment dashboards read the same order records. Online orders remain
Pending until Razorpay confirms that the payment was captured.

## Configure credentials

1. Create or open a Razorpay account and switch to **Test Mode**.
2. Generate API keys under **Account & Settings > API Keys**.
3. Add the values to `backend/.env`:

   ```env
   RAZORPAY_KEY_ID=rzp_test_...
   RAZORPAY_KEY_SECRET=...
   RAZORPAY_WEBHOOK_SECRET=...
   ```

   Generate a webhook secret when creating the webhook in the next section.
   Keep all three values private and never add them to frontend environment
   files or source control.
4. Configure **Automatic Capture** in Razorpay's payment capture settings.
   The application reports an online transaction as Paid only after capture.
5. Restart the backend. The checkout will enable Online Payment only when the
   key ID and key secret are configured.

## Configure payment webhooks

Create a webhook in Razorpay for the publicly reachable backend URL:

```text
https://<your-backend-host>/api/qr-codes/webhooks/razorpay
```

Subscribe to `payment.captured` and `payment.failed`. Copy the webhook secret
into `RAZORPAY_WEBHOOK_SECRET` and restart the backend. Razorpay cannot deliver
webhooks directly to localhost; use a public staging/deployment URL for webhook
testing.

## Test the flow

1. Keep Razorpay in Test Mode and use its test credentials and payment method.
2. Restart the backend after editing `backend/.env`.
3. Scan a table QR code, add items, select Online Payment, and complete the
   Razorpay test checkout.
4. Confirm the order shows **Paid** and the Razorpay payment ID in both admin
   dashboards. Cancel or fail a test attempt to confirm it is not reported as
   Paid.
5. Use live API keys only after completing Razorpay's account activation and
   production checks.

The Pay at Counter option remains separate. Authorized restaurant admins can
mark a counter payment Paid; dashboard users cannot manually mark a Razorpay
payment as Paid.

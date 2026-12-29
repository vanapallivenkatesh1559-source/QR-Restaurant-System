# WhatsApp order confirmations

The QR checkout sends a WhatsApp template message only when the customer
checks the WhatsApp consent box. The order is still saved if WhatsApp is not
configured or Meta rejects the message.

## Meta setup

1. Configure a WhatsApp Business phone number in Meta and create a system-user
   access token with the `whatsapp_business_messaging` permission.
2. In WhatsApp Manager, create and get approval for a **Utility** template named
   `restaurant_order_confirmation`, language `en_US`, with this body:

   ```text
   Hello {{1}}, we received your order {{2}}.
   Items: {{3}}
   Total: {{4}}
   Table: {{5}}
   ```

   The parameters are customer name, order number, item summary, INR total,
   and table number, in that order. Change the backend settings if the approved
   template uses a different name or language.
3. Copy `backend/.env.example` settings into `backend/.env`, then set the
   access token and phone number ID from Meta. Keep the access token on the
   backend; do not put it in frontend variables or commit it.
4. Restart the backend. Place a test order with the WhatsApp consent box
   checked and confirm the success page reports that WhatsApp accepted the
   confirmation.

Messages are sent through Meta's WhatsApp Cloud API using the approved
template, which is required for business-initiated messages outside the
customer service window.

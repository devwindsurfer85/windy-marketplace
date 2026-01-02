import { buffer } from 'micro';
import { createClient } from '@supabase/supabase-js';
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

// 1. Initialize Supabase
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

// 2. Disable Next.js body parsing (Stripe needs the raw buffer)
export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const buf = await buffer(req);
  const sig = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event;

  // 3. Verify the event came from Stripe
  try {
    event = stripe.webhooks.constructEvent(buf, sig, webhookSecret);
  } catch (err) {
    console.error(`❌ Webhook Error: ${err.message}`);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // 4. Handle the specific event
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const itemId = session.metadata ? session.metadata.item_id : null;

    console.log("🔔 Payment received for item ID:", itemId);

    if (itemId) {
      // Update Supabase
      const { error } = await supabase
        .from('listings')
        .update({ is_sold: true })
        .eq('id', itemId);

      if (error) {
        console.error("❌ Supabase Update Error:", error);
      } else {
        console.log("✅ Database updated: Item is now SOLD");
      }
    } else {
      console.warn("⚠️ No item_id found in session metadata.");
    }
  }

  // 5. Success response (This MUST be inside the handler function)
  res.status(200).json({ received: true });
}
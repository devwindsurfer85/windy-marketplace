const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  try {
    const { item, buyer_email } = req.body;

    // Create Checkout Sessions from body params.
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'gbp',
            product_data: {
              name: item.title,
              images: [item.image_url], // Optional: shows item image on Stripe page
            },
            unit_amount: Math.round(item.price * 100), // Convert pounds to pence
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: `${req.headers.origin}/?success=true`,
      cancel_url: `${req.headers.origin}/?canceled=true`,
      // Metadata is crucial! This is how the webhook knows which item was bought
      metadata: {
        item_id: item.id,
        buyer_email: buyer_email,
      },
    });

    // We return the whole session object so the frontend can use session.url
    res.status(200).json(session);
  } catch (err) {
    console.error('Stripe Session Error:', err);
    res.status(500).json({ error: err.message });
  }
}
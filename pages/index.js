"use client";

import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import { loadStripe } from '@stripe/stripe-js';

// Initialize Supabase and Stripe
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY);

export default function WindsurfVinted() {
  const [session, setSession] = useState(null);
  const [items, setItems] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [view, setView] = useState('browse'); // 'browse' or 'sell'
  const [mounted, setMounted] = useState(false);

  // Auth States for Custom Login
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  useEffect(() => {
    setMounted(true);
    // Check active sessions and sets listener for auth changes
    supabase.auth.getSession().then(({ data: { session } }) => setSession(session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => setSession(session));
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => { 
    if (mounted) fetchListings(); 
  }, [searchTerm, mounted]);

  async function fetchListings() {
    let query = supabase.from('listings').select('*').order('created_at', { ascending: false });
    if (searchTerm) query = query.ilike('title', `%${searchTerm}%`);
    const { data } = await query;
    setItems(data || []);
  }

//   const handleBuy = async (item) => {
//     const stripe = await stripePromise;
//     const res = await fetch('/api/create-checkout-session', {
//       method: 'POST',
//       headers: { 'Content-Type': 'application/json' },
//       body: JSON.stringify({ item, buyer_email: session.user.email }),
//     });
//     const { id } = await res.json();
//     await stripe.redirectToCheckout({ sessionId: id });
//   };
    const handleBuy = async (item) => {
    try {
        const res = await fetch('/api/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ item, buyer_email: session.user.email }),
        });
        
        const sessionData = await res.json();

        if (sessionData.url) {
        // This is the new, recommended way!
        window.location.href = sessionData.url;
        } else {
        throw new Error("Stripe session URL not found");
        }
    } catch (error) {
        console.error("Payment Error:", error);
        alert("Checkout failed: " + error.message);
    }
    };
  const handleSignIn = async () => {
    setAuthLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) alert(error.message);
    setAuthLoading(false);
  };

  const handleSignUp = async () => {
    setAuthLoading(true);
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) alert(error.message);
    else alert('Check your email for the confirmation link!');
    setAuthLoading(false);
  };

  // Prevent hydration errors
  if (!mounted) return null;

  // 1. LOGIN VIEW (Custom replacement for Auth UI)
  if (!session) {
    return (
      <div style={{ maxWidth: '400px', margin: '100px auto', padding: '30px', border: '1px solid #eee', borderRadius: '12px', textAlign: 'center', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', fontFamily: 'sans-serif' }}>
        <h2 style={{ color: '#007782', marginBottom: '20px' }}>WindsurfVinted Login</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <input type="email" placeholder="Email" style={inputStyle} onChange={(e) => setEmail(e.target.value)} />
          <input type="password" placeholder="Password" style={inputStyle} onChange={(e) => setPassword(e.target.value)} />
          <button onClick={handleSignIn} disabled={authLoading} style={buyButtonStyle}>
            {authLoading ? 'Loading...' : 'Sign In'}
          </button>
          <button onClick={handleSignUp} disabled={authLoading} style={{ ...logoutStyle, width: '100%', marginTop: '5px' }}>
            Create New Account
          </button>
        </div>
      </div>
    );
  }

  // 2. MAIN MARKETPLACE VIEW
  return (
    <div style={{ fontFamily: 'sans-serif', color: '#333' }}>
      <nav style={navStyle}>
        <h2 onClick={() => setView('browse')} style={{ color: '#007782', cursor: 'pointer', margin: 0 }}>WindsurfVinted</h2>
        <input 
          type="text" placeholder="Search gear..." style={searchStyle} 
          onChange={(e) => setSearchTerm(e.target.value)} 
        />
        <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
          <button onClick={() => setView('sell')} style={sellButtonStyle}>Sell Item</button>
          <button onClick={() => supabase.auth.signOut()} style={logoutStyle}>Logout</button>
        </div>
      </nav>

      <main style={{ maxWidth: '1100px', margin: '20px auto', padding: '0 20px' }}>
        {view === 'browse' ? (
          <div style={gridStyle}>
            {items.map(item => (
              <div key={item.id} style={cardStyle}>
                <div style={imageWrapper}>
                  {item.is_sold && <div style={soldBadge}>SOLD</div>}
                  <img src={item.image_url} style={imageStyle} alt={item.title} />
                </div>
                <div style={{ padding: '12px' }}>
                  <p style={{ fontSize: '12px', color: '#007782', fontWeight: 'bold' }}>{item.condition?.toUpperCase()}</p>
                  <h3 style={{ margin: '5px 0' }}>£{item.price}</h3>
                  <p style={{ fontSize: '14px', color: '#666' }}>{item.title} • {item.size}</p>
                  {!item.is_sold && (
                    <button onClick={() => handleBuy(item)} style={buyButtonStyle}>Buy Now</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <UploadForm user={session.user} onComplete={() => { setView('browse'); fetchListings(); }} />
        )}
      </main>
    </div>
  );
}

// 3. UPLOAD FORM COMPONENT
function UploadForm({ user, onComplete }) {
  const [uploading, setUploading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setUploading(true);
    const fd = new FormData(e.target);
    const file = fd.get('img');
    const fName = `${Date.now()}-${file.name}`;

    try {
      await supabase.storage.from('kit-images').upload(fName, file);
      const { data: { publicUrl } } = supabase.storage.from('kit-images').getPublicUrl(fName);

      await supabase.from('listings').insert([{
        title: fd.get('title'),
        price: fd.get('price'),
        size: fd.get('size'),
        condition: fd.get('condition'),
        seller_id: user.id,
        seller_email: user.email,
        seller_name: user.email.split('@')[0],
        image_url: publicUrl,
        is_sold: false
      }]);

      onComplete();
    } catch (err) {
      alert('Error uploading item');
      console.error(err);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div style={{ maxWidth: '500px', margin: '0 auto' }}>
      <h3>List Your Gear</h3>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <input name="title" placeholder="Item Name (e.g. Severne Blade)" required style={inputStyle} />
        <input name="price" type="number" placeholder="Price £" required style={inputStyle} />
        <input name="size" placeholder="Size (e.g. 5.3m / 105L)" required style={inputStyle} />
        <select name="condition" style={inputStyle}>
          <option>New</option><option>Excellent</option><option>Good</option><option>Used</option>
        </select>
        <input name="img" type="file" accept="image/*" required style={inputStyle} />
        <button type="submit" disabled={uploading} style={sellButtonStyle}>
          {uploading ? 'Posting...' : 'Post Listing'}
        </button>
      </form>
    </div>
  );
}

// 4. STYLES (Keep constants at the bottom)
const navStyle = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px 40px', borderBottom: '1px solid #eee', position: 'sticky', top: 0, background: '#fff', zIndex: 10 };
const searchStyle = { flex: 1, margin: '0 40px', padding: '10px', borderRadius: '20px', border: '1px solid #ddd', background: '#f5f5f5' };
const sellButtonStyle = { background: '#007782', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' };
const logoutStyle = { background: 'none', border: '1px solid #ddd', padding: '8px 12px', borderRadius: '5px', cursor: 'pointer' };
const gridStyle = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '20px' };
const cardStyle = { border: '1px solid #eee', borderRadius: '8px', overflow: 'hidden', transition: 'transform 0.2s' };
const imageWrapper = { position: 'relative', height: '250px' };
const imageStyle = { width: '100%', height: '100%', objectFit: 'cover' };
const soldBadge = { position: 'absolute', top: '10px', left: '10px', background: 'white', color: 'red', padding: '4px 8px', fontWeight: 'bold', border: '2px solid red', borderRadius: '4px', zIndex: 1 };
const buyButtonStyle = { width: '100%', padding: '10px', background: '#007782', color: 'white', border: 'none', borderRadius: '4px', marginTop: '10px', cursor: 'pointer' };
const inputStyle = { padding: '12px', borderRadius: '5px', border: '1px solid #ddd' };
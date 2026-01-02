import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';

export default function Success() {
  const router = useRouter();
  const [sessionId, setSessionId] = useState('');

  useEffect(() => {
    if (router.isReady) {
      // Capture the Stripe session ID from the URL if you want to display it
      setSessionId(router.query.session_id);
    }
  }, [router.isReady, router.query]);

  return (
    <div style={pageStyle}>
      <div style={cardStyle}>
        <div style={iconStyle}>🤙</div>
        <h1 style={titleStyle}>Order Confirmed!</h1>
        <p style={messageStyle}>
          Stoke levels are high! Your payment was successful and the gear has been reserved for you.
        </p>
        
        <div style={stepsBox}>
          <h3 style={stepsTitle}>What happens next?</h3>
          <ul style={listStyle}>
            <li>The seller has been notified via email.</li>
            <li>Check your inbox for a receipt from Stripe.</li>
            <li>Coordinate shipping or pickup with the seller.</li>
          </ul>
        </div>

        {sessionId && (
          <p style={receiptStyle}>Session Ref: {sessionId.substring(0, 12)}...</p>
        )}

        <Link href="/">
          <button style={homeButtonStyle}>Continue Shopping</button>
        </Link>
      </div>
    </div>
  );
}

// --- Vinted-Inspired Styles ---
const pageStyle = {
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  minHeight: '100vh',
  backgroundColor: '#f4f7f8',
  fontFamily: 'Helvetica, Arial, sans-serif',
  padding: '20px'
};

const cardStyle = {
  backgroundColor: '#fff',
  padding: '40px',
  borderRadius: '16px',
  boxShadow: '0 10px 30px rgba(0,0,0,0.08)',
  textAlign: 'center',
  maxWidth: '480px',
  width: '100%'
};

const iconStyle = { fontSize: '70px', marginBottom: '20px' };

const titleStyle = { color: '#007782', fontSize: '28px', marginBottom: '10px' };

const messageStyle = { color: '#666', lineHeight: '1.5', marginBottom: '30px' };

const stepsBox = {
  backgroundColor: '#f0f9fa',
  padding: '20px',
  borderRadius: '12px',
  textAlign: 'left',
  marginBottom: '30px'
};

const stepsTitle = { margin: '0 0 10px 0', fontSize: '16px', color: '#333' };

const listStyle = { 
  margin: 0, 
  paddingLeft: '20px', 
  fontSize: '14px', 
  color: '#555', 
  lineHeight: '1.8' 
};

const receiptStyle = { fontSize: '12px', color: '#999', marginBottom: '20px' };

const homeButtonStyle = {
  backgroundColor: '#007782',
  color: 'white',
  border: 'none',
  padding: '14px 28px',
  borderRadius: '25px',
  fontWeight: 'bold',
  cursor: 'pointer',
  fontSize: '16px',
  width: '100%',
  transition: 'background 0.2s'
};
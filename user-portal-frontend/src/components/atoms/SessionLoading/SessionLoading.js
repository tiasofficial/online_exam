import React from 'react';
import { Box, CircularProgress, Typography } from '@material-ui/core';

const SessionLoading = () => (
  <Box
    role="status"
    aria-live="polite"
    aria-label="Checking your session"
    style={{
      minHeight: '100vh',
      display: 'grid',
      placeItems: 'center',
      padding: 24,
      boxSizing: 'border-box',
      background: 'radial-gradient(circle at 12% 12%, rgba(125,211,252,.35), transparent 36%), radial-gradient(circle at 88% 16%, rgba(196,181,253,.36), transparent 34%), linear-gradient(145deg, #edf8ff, #f5f3ff 58%, #f3f8ff)'
    }}
  >
    <Box
      style={{
        width: 'min(100%, 360px)',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 16,
        padding: '34px 28px',
        border: '1px solid rgba(255,255,255,.86)',
        borderRadius: 24,
        background: 'rgba(255,255,255,.62)',
        boxShadow: '0 22px 60px rgba(49,46,129,.12)',
        backdropFilter: 'blur(22px)',
        WebkitBackdropFilter: 'blur(22px)',
        textAlign: 'center'
      }}
    >
      <Box style={{
        width: 48, height: 48, display: 'grid', placeItems: 'center',
        border: '1px solid rgba(255,255,255,.8)', borderRadius: 16,
        background: 'linear-gradient(135deg, rgba(99,102,241,.16), rgba(14,165,233,.16))',
        color: '#4338ca', fontWeight: 900, letterSpacing: '-.06em'
      }}>EP</Box>
      <CircularProgress size={30} thickness={4} />
      <div>
        <Typography variant="h6" style={{ color: '#172554', fontWeight: 800 }}>Opening your portal</Typography>
        <Typography variant="body2" style={{ marginTop: 5, color: '#64748b' }}>Checking your secure session…</Typography>
      </div>
    </Box>
  </Box>
);

export default SessionLoading;

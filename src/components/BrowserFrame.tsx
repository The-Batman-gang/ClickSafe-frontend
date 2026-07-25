import React from 'react';

interface BrowserFrameProps {
  currentUrl: string;
  viewMode: 'extension' | 'browser';
  onToggleViewMode: (mode: 'extension' | 'browser') => void;
  children: React.ReactNode;
}

export const BrowserFrame: React.FC<BrowserFrameProps> = ({
  currentUrl,
  viewMode,
  children
}) => {
  if (viewMode === 'extension') {
    return <>{children}</>;
  }

  return (
    <div
      style={{
        width: '100%',
        maxWidth: '920px',
        borderRadius: '16px',
        border: '1px solid rgba(217, 180, 102, 0.25)',
        background: '#0d0e12',
        overflow: 'hidden',
        boxShadow: '0 20px 50px rgba(0,0,0,0.8)',
        position: 'relative'
      }}
    >
      {/* Mock Browser Header */}
      <div
        style={{
          height: '42px',
          background: 'rgba(255,255,255,0.03)',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          display: 'flex',
          alignItems: 'center',
          padding: '0 16px',
          gap: '12px'
        }}
      >
        {/* Window control dots */}
        <div style={{ display: 'flex', gap: '6px' }}>
          <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#ff5f56' }} />
          <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#ffbd2e' }} />
          <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#27c93f' }} />
        </div>

        {/* Address bar */}
        <div
          style={{
            flex: 1,
            height: '26px',
            background: 'rgba(0,0,0,0.5)',
            borderRadius: '6px',
            border: '1px solid rgba(255,255,255,0.1)',
            display: 'flex',
            alignItems: 'center',
            padding: '0 10px',
            fontFamily: 'var(--mono)',
            fontSize: '11px',
            color: 'var(--ink-2)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap'
          }}
        >
          <span style={{ color: 'var(--safe)', marginRight: '6px' }}>🔒</span>
          https://{currentUrl}
        </div>

        {/* Simulated Chrome Extensions Toolbar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            title="SaveClick Extension Active"
            style={{
              cursor: 'pointer',
              padding: '4px 8px',
              borderRadius: '6px',
              background: 'rgba(217,180,102,0.15)',
              border: '1px solid rgba(217,180,102,0.3)',
              color: 'var(--gold-1)',
              fontFamily: 'var(--disp)',
              fontSize: '11px',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '4px'
            }}
          >
            <span style={{ fontSize: '10px' }}>🛡️</span> SaveClick
          </div>
        </div>
      </div>

      {/* Mock Webpage Body with Extension Popup overlay */}
      <div
        style={{
          position: 'relative',
          minHeight: '660px',
          background: 'linear-gradient(135deg, #090a0f 0%, #12141c 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '40px 20px'
        }}
      >
        {/* Background webpage simulation */}
        <div
          style={{
            position: 'absolute',
            inset: '20px',
            opacity: 0.15,
            pointerEvents: 'none',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px'
          }}
        >
          <div style={{ height: '40px', background: 'rgba(255,255,255,0.1)', borderRadius: '8px' }} />
          <div style={{ display: 'flex', gap: '16px', flex: 1 }}>
            <div style={{ flex: 2, background: 'rgba(255,255,255,0.05)', borderRadius: '8px' }} />
            <div style={{ flex: 1, background: 'rgba(255,255,255,0.05)', borderRadius: '8px' }} />
          </div>
        </div>

        {/* Position extension popup floating in browser view */}
        <div style={{ position: 'relative', zIndex: 10 }}>{children}</div>
      </div>
    </div>
  );
};

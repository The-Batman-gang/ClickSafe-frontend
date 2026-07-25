// ClickSafe Content Script - Injects Floating Widget into Host Web Page using Shadow DOM

(function () {
  if (document.getElementById('clicksafe-root')) {
    return; // Avoid multiple injections on same page
  }

  // Create root element for Shadow DOM
  const rootDiv = document.createElement('div');
  rootDiv.id = 'clicksafe-root';
  document.body.appendChild(rootDiv);

  // Attach Shadow DOM root to avoid style pollution from/to host page
  const shadowRoot = rootDiv.attachShadow({ mode: 'open' });

  // Styles isolated within Shadow DOM
  const style = document.createElement('style');
  style.textContent = `
    :host {
      all: initial !important;
    }
    .clicksafe-wrapper {
      position: fixed !important;
      top: 20px !important;
      right: 20px !important;
      z-index: 2147483647 !important;
      font-family: 'Inter', system-ui, -apple-system, sans-serif !important;
    }
    .clicksafe-bubble {
      width: 48px !important;
      height: 48px !important;
      border-radius: 50% !important;
      background: linear-gradient(135deg, #11141e 0%, #1a2035 100%) !important;
      border: 1.5px solid rgba(217, 180, 102, 0.4) !important;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5), 0 0 16px rgba(217, 180, 102, 0.25) !important;
      cursor: pointer !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1) !important;
      user-select: none !important;
      position: relative !important;
    }
    .clicksafe-bubble:hover {
      transform: scale(1.08) !important;
      border-color: #d9b466 !important;
      box-shadow: 0 12px 40px rgba(0, 0, 0, 0.7), 0 0 24px rgba(217, 180, 102, 0.45) !important;
    }
    .clicksafe-bubble:active {
      transform: scale(0.96) !important;
    }
    .clicksafe-bubble svg {
      width: 24px !important;
      height: 24px !important;
      fill: none !important;
      stroke: #d9b466 !important;
      stroke-width: 2 !important;
      stroke-linecap: round !important;
      stroke-linejoin: round !important;
    }
    .clicksafe-badge {
      position: absolute !important;
      top: -2px !important;
      right: -2px !important;
      width: 12px !important;
      height: 12px !important;
      background: #4ade80 !important;
      border: 2px solid #11141e !important;
      border-radius: 50% !important;
      box-shadow: 0 0 8px #4ade80 !important;
    }
    .clicksafe-panel {
      position: absolute !important;
      top: 58px !important;
      right: 0 !important;
      width: 410px !important;
      height: 640px !important;
      max-height: calc(100vh - 90px) !important;
      background: transparent !important;
      border: none !important;
      border-radius: 16px !important;
      overflow: hidden !important;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.65), 0 0 30px rgba(0, 0, 0, 0.4) !important;
      display: none;
      opacity: 0;
      transform: translateY(-10px) scale(0.96);
      transition: opacity 0.25s ease, transform 0.25s ease !important;
    }
    .clicksafe-panel.open {
      display: block !important;
      opacity: 1 !important;
      transform: translateY(0) scale(1) !important;
    }
    .clicksafe-iframe {
      width: 100% !important;
      height: 100% !important;
      border: none !important;
      border-radius: 16px !important;
      background: transparent !important;
      color-scheme: normal !important;
    }
  `;
  shadowRoot.appendChild(style);

  // Wrapper element
  const wrapper = document.createElement('div');
  wrapper.className = 'clicksafe-wrapper';

  // Bubble Button
  const bubble = document.createElement('div');
  bubble.className = 'clicksafe-bubble';
  bubble.title = 'ClickSafe — Website Trust & Risk Analysis';
  bubble.innerHTML = `
    <div class="clicksafe-badge"></div>
    <svg viewBox="0 0 24 24">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
      <path d="M9 12l2 2 4-4" />
    </svg>
  `;

  // Panel Frame
  const panel = document.createElement('div');
  panel.className = 'clicksafe-panel';

  const sidepanelUrl = chrome.runtime.getURL('sidepanel.html') + `?target=${encodeURIComponent(window.location.href)}`;
  const iframe = document.createElement('iframe');
  iframe.className = 'clicksafe-iframe';
  iframe.src = sidepanelUrl;
  iframe.allow = 'clipboard-write';

  panel.appendChild(iframe);
  wrapper.appendChild(bubble);
  wrapper.appendChild(panel);
  shadowRoot.appendChild(wrapper);

  // Toggle Popup
  let isOpen = false;
  bubble.addEventListener('click', (e) => {
    e.stopPropagation();
    isOpen = !isOpen;
    if (isOpen) {
      panel.style.display = 'block';
      requestAnimationFrame(() => panel.classList.add('open'));
    } else {
      panel.classList.remove('open');
      setTimeout(() => {
        if (!isOpen) panel.style.display = 'none';
      }, 250);
    }
  });

  // Close panel on pressing Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) {
      isOpen = false;
      panel.classList.remove('open');
      setTimeout(() => (panel.style.display = 'none'), 250);
    }
  });
})();

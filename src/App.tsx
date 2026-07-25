import React, { useState, useEffect } from 'react';
import { Sparkles } from './components/Sparkles';
import { MainView } from './components/MainView';
import { ReportView } from './components/ReportView';
import { BrowserFrame } from './components/BrowserFrame';
import { analyzeWebsiteApi } from './services/api';
import { getCurrentTabUrl, subscribeToTabUrlChanges } from './services/tabUrl';
import type { SiteAnalysis } from './types/scanner';

const QUICK_TARGETS: Record<string, string> = {
  'github.com': 'https://github.com',
  'google.com': 'https://google.com',
  'stripe.com': 'https://stripe.com',
  'wikipedia.org': 'https://wikipedia.org',
};

const DEFAULT_INITIAL_ANALYSIS: SiteAnalysis = {
  url: 'https://github.com',
  domain: 'github.com',
  score: 0,
  riskLevel: 'medium',
  riskLabel: 'Ready to Scan',
  reasons: ['Click "Analyze This Site" to perform live security scan via ClickSafe backend.'],
  recommendation: 'Detecting active tab URL or enter a website URL above to analyze.',
  summary: 'ClickSafe Backend Integration Ready. Perform technical scan, WHOIS analysis, and AI evaluation in real time.',
  passedChecks: [],
  failedChecks: [],
  redFlags: [],
  confidence: 0,
  signalsCount: 0,
  servicesCount: 0,
};

export const App: React.FC = () => {
  const [currentUrl, setCurrentUrl] = useState<string>('https://github.com');
  const [analysis, setAnalysis] = useState<SiteAnalysis>(DEFAULT_INITIAL_ANALYSIS);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [hasScanned, setHasScanned] = useState<boolean>(false);
  const [isReportOpen, setIsReportOpen] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'extension' | 'browser'>('extension');

  const lastScannedUrlRef = React.useRef<string>('');

  // Trigger live backend scan
  const runAnalysis = React.useCallback(async (urlToScan?: string, forceScan: boolean = false) => {
    const targetUrl = (urlToScan || currentUrl).trim();
    if (!targetUrl || isScanning) return;

    // Deduplicate calls: skip if targetUrl is identical to last scanned URL unless forceScan is requested
    if (!forceScan && lastScannedUrlRef.current === targetUrl) {
      return;
    }

    lastScannedUrlRef.current = targetUrl;
    setHasScanned(false);
    setIsScanning(true);

    try {
      const result = await analyzeWebsiteApi(targetUrl);
      setAnalysis(result);
    } catch (err: any) {
      setAnalysis({
        ...DEFAULT_INITIAL_ANALYSIS,
        url: targetUrl,
        score: 0,
        riskLevel: 'high',
        riskLabel: 'Error',
        reasons: [err.message || 'Failed to complete analysis'],
        summary: `Error scanning ${targetUrl}: ${err.message}`,
        error: err.message,
      });
    } finally {
      setIsScanning(false);
      setHasScanned(true);
    }
  }, [currentUrl, isScanning]);

  // Auto-detect URL of active tab on mount & auto-trigger backend scan
  useEffect(() => {
    let isMounted = true;

    const autoDetectAndAnalyze = async () => {
      const detectedUrl = await getCurrentTabUrl();
      if (detectedUrl && isMounted) {
        setCurrentUrl(detectedUrl);
        runAnalysis(detectedUrl, false);
      }
    };

    autoDetectAndAnalyze();

    // Re-run analysis automatically on active tab change or tab navigation (Stretch Goal)
    const unsubscribe = subscribeToTabUrlChanges((newUrl) => {
      if (isMounted && newUrl) {
        setCurrentUrl(newUrl);
        runAnalysis(newUrl, false);
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [runAnalysis]);

  // Handle Quick Target selection
  const handleTargetChange = (targetUrl: string) => {
    setCurrentUrl(targetUrl);
    runAnalysis(targetUrl, true);
  };

  return (
    <div className="app-container">
      {/* Top Demo Toolbar & Selector */}
      <div className="demo-controls">
        <div className="preset-selector">
          <label htmlFor="targetSelect">Quick Target:</label>
          <select
            id="targetSelect"
            className="preset-select"
            value={QUICK_TARGETS[currentUrl] ? currentUrl : 'custom'}
            onChange={(e) => {
              if (e.target.value !== 'custom') {
                handleTargetChange(e.target.value);
              }
            }}
          >
            <option value="https://github.com">GitHub (github.com)</option>
            <option value="https://google.com">Google (google.com)</option>
            <option value="https://stripe.com">Stripe (stripe.com)</option>
            <option value="https://wikipedia.org">Wikipedia (wikipedia.org)</option>
            {!QUICK_TARGETS[currentUrl] && <option value="custom">Custom Target URL</option>}
          </select>
        </div>

        <div className="preset-selector">
          <button
            className="preset-select"
            style={{
              background: viewMode === 'browser' ? 'rgba(217, 180, 102, 0.25)' : 'transparent',
              borderColor: viewMode === 'browser' ? 'var(--gold-1)' : 'rgba(217,180,102,0.3)'
            }}
            onClick={() => setViewMode(viewMode === 'extension' ? 'browser' : 'extension')}
          >
            {viewMode === 'extension' ? '🖥️ View in Browser Frame' : '📱 Standalone Popup View'}
          </button>
        </div>
      </div>

      {/* Browser frame preview or standard extension popup container */}
      <BrowserFrame
        currentUrl={currentUrl}
        viewMode={viewMode}
        onToggleViewMode={setViewMode}
      >
        <div className="frame">
          <div className="popup" id="popup">
            <div className="marble" />
            <div className="sheen" />
            <Sparkles />

            <div className="view-stack">
              {/* MAIN POPUP VIEW */}
              <MainView
                analysis={analysis}
                isScanning={isScanning}
                hasScanned={hasScanned}
                currentUrl={currentUrl}
                onUrlChange={(url) => {
                  setCurrentUrl(url);
                }}
                onRunAnalysis={() => runAnalysis(currentUrl, true)}
                onOpenReport={() => setIsReportOpen(true)}
                isHidden={isReportOpen}
              />

              {/* CONSOLE REPORT VIEW */}
              <ReportView
                analysis={analysis}
                isActive={isReportOpen}
                onCloseReport={() => setIsReportOpen(false)}
              />
            </div>
          </div>
        </div>
      </BrowserFrame>
    </div>
  );
};

export default App;

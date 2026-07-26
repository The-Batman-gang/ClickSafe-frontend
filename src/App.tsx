import React, { useState, useEffect } from 'react';
import { Sparkles } from './components/Sparkles';
import { MainView } from './components/MainView';
import { ReportView } from './components/ReportView';
import { analyzeWebsiteApi, checkIsJobSiteApi } from './services/api';
import { getCurrentTabUrl, subscribeToTabUrlChanges } from './services/tabUrl';
import type { SiteAnalysis } from './types/scanner';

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
  const [isJobSite, setIsJobSite] = useState<boolean>(false);
  const [isJobSearchOn, setIsJobSearchOn] = useState<boolean>(false);

  const lastScannedUrlRef = React.useRef<string>('');
  const lastJobSearchModeRef = React.useRef<boolean>(false);

  // Trigger live backend scan on Analyse button click
  // ROUTE: /jobSearch - Called when isJobSite is true and isJobSearchOn is true
  // ROUTE: /websiteSearch - Called when isJobSearchOn is false or isJobSite is false
  const runAnalysis = React.useCallback(async (
    urlToScan?: string,
    forceScan: boolean = false,
    jobSearchMode: boolean = isJobSearchOn
  ) => {
    const targetUrl = (urlToScan || currentUrl).trim();
    if (!targetUrl || isScanning) return;

    // Use /jobSearch route ONLY if backend returns isJobSite === true AND toggle is ON
    const useJobSearchRoute = isJobSite && jobSearchMode;

    if (
      !forceScan &&
      lastScannedUrlRef.current === targetUrl &&
      lastJobSearchModeRef.current === useJobSearchRoute
    ) {
      return;
    }

    lastScannedUrlRef.current = targetUrl;
    lastJobSearchModeRef.current = useJobSearchRoute;
    setHasScanned(false);
    setIsScanning(true);

    try {
      // Calls analyzeWebsiteApi which uses ROUTE: /jobSearch or ROUTE: /websiteSearch
      const result = await analyzeWebsiteApi(targetUrl, useJobSearchRoute);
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
  }, [currentUrl, isScanning, isJobSearchOn, isJobSite]);

  // When active URL changes or page loads, send URL to ROUTE: /isJobSite to check if it's a job site
  useEffect(() => {
    let isMounted = true;

    const checkJobSiteStatus = async () => {
      // ROUTE: /isJobSite - Sends target URL to backend on page load to check if it's a job site (Subject to change)
      const jobSiteResult = await checkIsJobSiteApi(currentUrl);
      if (isMounted) {
        setIsJobSite(jobSiteResult);
        // If site is not a job site, disable job search toggle
        if (!jobSiteResult) {
          setIsJobSearchOn(false);
        }
      }
    };

    checkJobSiteStatus();

    return () => {
      isMounted = false;
    };
  }, [currentUrl]);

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

    // Re-run analysis automatically on active tab change or tab navigation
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

  // Toggle Job Search mode & trigger re-scan with new route (/jobSearch vs /websiteSearch)
  const handleToggleJobSearch = (enabled: boolean) => {
    setIsJobSearchOn(enabled);
    runAnalysis(currentUrl, true, enabled);
  };

  return (
    <div className="app-container">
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
              isJobSite={isJobSite}
              isJobSearchOn={isJobSearchOn}
              onToggleJobSearch={handleToggleJobSearch}
              onUrlChange={(url) => {
                setCurrentUrl(url);
              }}
              onRunAnalysis={() => runAnalysis(currentUrl, true, isJobSearchOn)}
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
    </div>
  );
};

export default App;

import type { SiteAnalysis, RiskLevel, SecurityCheck } from '../types/scanner';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

interface BackendAnalysisResponse {
  success: boolean;
  url: string;
  analysisId?: string;
  message?: string;
  technical?: {
    ssl?: { valid?: boolean; issuer?: string; validTo?: string; error?: string };
    whois?: { domain?: string; createdDate?: string; registrar?: string; raw?: any };
    dns?: { records?: any[]; ipList?: string[] };
    redirects?: { finalUrl?: string; redirectCount?: number };
    hosting?: { provider?: string; country?: string };
  };
  website?: {
    title?: string;
    description?: string;
  };
  contentAi?: {
    score?: number;
    summary?: string;
  };
  finalReport?: {
    trustScore?: number;
    riskLevel?: string;
    confidence?: number;
    summary?: string;
    positiveSignals?: string[];
    negativeSignals?: string[];
    reasons?: string[];
    recommendation?: string;
  };
}

/**
 * ROUTE: /isJobSite - Initial check route to determine if current website is a job portal (Subject to change)
 * Sends JSON body { url: string } and expects JSON response { isJobSite: boolean }.
 */
export async function checkIsJobSiteApi(inputUrl: string): Promise<boolean> {
  let formattedUrl = inputUrl.trim();
  if (!formattedUrl) return false;

  if (!/^https?:\/\//i.test(formattedUrl)) {
    formattedUrl = `https://${formattedUrl}`;
  }

  try {
    // ROUTE: /isJobSite - Checks if website is a job site on page load (route name subject to change)
    const response = await fetch(`${API_BASE_URL}/api/job/detect`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ url: formattedUrl }),
    });

    if (!response.ok) return false;
    const data = await response.json();
    return Boolean(data?.isJobSite);
  } catch (err) {
    console.warn('Failed to connect to /isJobSite endpoint:', err);
    return false;
  }
}

/**
 * Triggers backend analysis on Analyse button click:
 * - ROUTE: /jobSearch - Called when Job Check toggle is ON (Subject to change)
 * - ROUTE: /websiteSearch - Called when Job Check toggle is OFF (Subject to change)
 */
export async function analyzeWebsiteApi(
  inputUrl: string,
  isJobSearchOn: boolean = false
): Promise<SiteAnalysis> {
  let formattedUrl = inputUrl.trim();
  if (!formattedUrl) {
    throw new Error('URL is required');
  }

  // Prepend https:// if protocol is missing
  if (!/^https?:\/\//i.test(formattedUrl)) {
    formattedUrl = `https://${formattedUrl}`;
  }

  let domain = 'unknown';
  try {
    const urlObj = new URL(formattedUrl);
    domain = urlObj.hostname;
  } catch {
    domain = formattedUrl.split('/')[0];
  }

  // ROUTE SELECTION (Subject to change):
  // ROUTE: /jobSearch - Target route when Job Check toggle is ON
  // ROUTE: /websiteSearch - Target route when Job Check toggle is OFF or not a job site
  const primaryRoute = isJobSearchOn ? '/jobSearch' : '/websiteSearch';

  try {
    let response = await fetch(`${API_BASE_URL}${primaryRoute}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        url: formattedUrl,
        isJobSearch: isJobSearchOn,
      }),
    });

    // Graceful fallback to legacy /api/analyze if /jobSearch or /websiteSearch routes return 404
    if (response.status === 404) {
      response = await fetch(`${API_BASE_URL}/api/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          url: formattedUrl,
          isJobSearch: isJobSearchOn,
        }),
      });
    }

    const data: BackendAnalysisResponse = await response.json();

    if (!response.ok || !data.success) {
      const errMsg = data.message || `Server responded with status ${response.status} on route ${primaryRoute}`;
      return buildErrorAnalysis(formattedUrl, domain, errMsg);
    }

    return transformBackendResponseToAnalysis(data, formattedUrl, domain);
  } catch (err: any) {
    const errMsg = err.message || `Failed to connect to ClickSafe Backend route ${primaryRoute}`;
    return buildErrorAnalysis(formattedUrl, domain, errMsg);
  }
}

function transformBackendResponseToAnalysis(
  data: BackendAnalysisResponse,
  url: string,
  domain: string
): SiteAnalysis {
  const finalReport = data.finalReport || {};
  const technical = data.technical || {};

  // Normalize risk level
  const rawRisk = (finalReport.riskLevel || '').toLowerCase();
  let riskLevel: RiskLevel = 'medium';
  let riskLabel = 'Medium Risk';

  if (rawRisk.includes('low') || rawRisk.includes('safe')) {
    riskLevel = 'safe';
    riskLabel = 'Verified Safe';
  } else if (rawRisk.includes('high') || rawRisk.includes('critical')) {
    riskLevel = 'high';
    riskLabel = 'High Risk';
  } else if (rawRisk.includes('medium') || rawRisk.includes('moderate')) {
    riskLevel = 'medium';
    riskLabel = 'Moderate Risk';
  }

  const score = typeof finalReport.trustScore === 'number'
    ? Math.max(0, Math.min(100, finalReport.trustScore))
    : (riskLevel === 'safe' ? 88 : riskLevel === 'high' ? 25 : 65);

  const passedChecks: SecurityCheck[] = [];
  const failedChecks: SecurityCheck[] = [];
  const redFlags: SecurityCheck[] = [];

  // Populate from technical scan results
  if (technical.ssl) {
    if (technical.ssl.valid) {
      passedChecks.push({
        id: 'ssl-valid',
        label: `Valid SSL Certificate (${technical.ssl.issuer || 'Trusted Issuer'})`,
        status: 'pass',
      });
    } else {
      failedChecks.push({
        id: 'ssl-invalid',
        label: technical.ssl.error || 'SSL/TLS certificate invalid or missing',
        status: 'fail',
      });
    }
  }

  if (technical.whois) {
    if (technical.whois.createdDate) {
      passedChecks.push({
        id: 'whois-created',
        label: `Domain registered (${technical.whois.createdDate.substring(0, 10)})`,
        status: 'pass',
      });
    }
    if (technical.whois.registrar) {
      passedChecks.push({
        id: 'whois-registrar',
        label: `Registrar: ${technical.whois.registrar}`,
        status: 'pass',
      });
    }
  }

  if (technical.dns?.ipList && technical.dns.ipList.length > 0) {
    passedChecks.push({
      id: 'dns-ip',
      label: `DNS resolves to ${technical.dns.ipList.length} IP address(es)`,
      status: 'pass',
    });
  }

  // Populate signals from final report
  if (Array.isArray(finalReport.positiveSignals)) {
    finalReport.positiveSignals.forEach((sig, index) => {
      passedChecks.push({
        id: `pos-${index}`,
        label: sig,
        status: 'pass',
      });
    });
  }

  if (Array.isArray(finalReport.negativeSignals)) {
    finalReport.negativeSignals.forEach((sig, index) => {
      failedChecks.push({
        id: `neg-${index}`,
        label: sig,
        status: 'fail',
      });
    });
  }

  if (Array.isArray(finalReport.reasons)) {
    finalReport.reasons.forEach((reason, index) => {
      redFlags.push({
        id: `rf-${index}`,
        label: reason,
        status: 'fail',
      });
    });
  }

  const reasonsList = finalReport.reasons && finalReport.reasons.length > 0
    ? finalReport.reasons
    : (finalReport.negativeSignals && finalReport.negativeSignals.length > 0
      ? finalReport.negativeSignals
      : (riskLevel === 'safe' ? ['Clean threat intelligence profile', 'Valid infrastructure'] : ['Unverified website parameters']));

  const recommendation = finalReport.recommendation
    || (riskLevel === 'safe'
      ? 'Website infrastructure and trust profile look clean. Safe to browse.'
      : riskLevel === 'high'
        ? 'Critical security concerns detected. Do not enter credentials or payment info.'
        : 'Exercise standard caution when interacting with this domain.');

  const summary = finalReport.summary
    || data.contentAi?.summary
    || 'Analysis complete based on technical infrastructure and AI content evaluation.';

  const confidence = typeof finalReport.confidence === 'number'
    ? finalReport.confidence
    : 85;

  const signalsCount = passedChecks.length + failedChecks.length + redFlags.length || 8;
  const servicesCount = [technical.ssl, technical.whois, technical.dns, data.contentAi, finalReport]
    .filter(Boolean).length || 4;

  return {
    url,
    domain,
    score,
    riskLevel,
    riskLabel,
    reasons: reasonsList,
    recommendation,
    summary,
    passedChecks,
    failedChecks,
    redFlags,
    confidence,
    signalsCount,
    servicesCount,
    technicalDetails: {
      sslValid: technical.ssl?.valid,
      sslIssuer: technical.ssl?.issuer,
      sslValidTo: technical.ssl?.validTo,
      whoisRegistrar: technical.whois?.registrar,
      whoisCreated: technical.whois?.createdDate,
      dnsRecordsCount: technical.dns?.records?.length || technical.dns?.ipList?.length,
      redirectCount: technical.redirects?.redirectCount,
    },
    analysisId: data.analysisId,
  };
}

function buildErrorAnalysis(url: string, domain: string, errorMessage: string): SiteAnalysis {
  return {
    url,
    domain,
    score: 0,
    riskLevel: 'high',
    riskLabel: 'Scan Failed',
    reasons: [errorMessage],
    recommendation: 'Unable to analyze site. Please check backend connection or input URL.',
    summary: `Error encountered while communicating with ClickSafe backend: ${errorMessage}`,
    passedChecks: [],
    failedChecks: [
      {
        id: 'error-check',
        label: errorMessage,
        status: 'fail',
      },
    ],
    redFlags: [
      {
        id: 'error-flag',
        label: errorMessage,
        status: 'fail',
      },
    ],
    confidence: 0,
    signalsCount: 0,
    servicesCount: 0,
    error: errorMessage,
  };
}

import React, { useState } from 'react';
import type { SiteAnalysis } from '../types/scanner';

interface ReportViewProps {
  analysis: SiteAnalysis;
  isActive: boolean;
  onCloseReport: () => void;
}

export const ReportView: React.FC<ReportViewProps> = ({
  analysis,
  isActive,
  onCloseReport
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopyReport = () => {
    const reportText = `[CLICKSAFE SECURITY REPORT]
Analysis ID: ${analysis.analysisId || 'N/A'}
URL: ${analysis.url}
Domain: ${analysis.domain}
Trust Score: ${analysis.score}/100 (${analysis.riskLabel.toUpperCase()})
Summary: ${analysis.summary}
Passed Checks: ${analysis.passedChecks.map((c) => c.label).join(', ')}
Failed Checks: ${analysis.failedChecks.map((c) => c.label).join(', ')}
Recommendation: ${analysis.recommendation}
Confidence: ${analysis.confidence}%`;

    navigator.clipboard.writeText(reportText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const tech = analysis.technicalDetails;

  return (
    <div className={`view ${isActive ? 'active' : ''}`} id="reportView">
      {/* Console Chrome Header */}
      <div className="console-chrome">
        <div className="console-left">
          <div className="back-btn" onClick={onCloseReport} title="Back to main popup">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M15 18l-6-6 6-6"
                stroke="#f6e6b8"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div className="console-title">
            clicksafe <span className="path">— full_report.log</span>
          </div>
        </div>

        <button className="copy-btn" onClick={handleCopyReport} title="Copy report to clipboard">
          <span>{copied ? '✓ Copied' : '📋 Copy Log'}</span>
        </button>
      </div>

      {/* Console Body */}
      <div className="console-body">
        {/* Command line */}
        <div className="c-line">
          <span className="c-prompt">$</span> clicksafe scan {analysis.domain} --api-live
          <span className="cursor-blink" />
        </div>

        {analysis.analysisId && (
          <div className="c-line" style={{ color: 'var(--ink-3)', fontSize: '11px' }}>
            Report ID: <span style={{ color: 'var(--gold-1)' }}>{analysis.analysisId}</span>
          </div>
        )}

        {/* Trust Score */}
        <div className="c-section">Trust Score</div>
        <div className="c-line">
          <span className="c-score">{analysis.score}</span>
          <span style={{ color: 'var(--ink-3)' }}>/100</span>
          &nbsp;&nbsp;·&nbsp;&nbsp;
          <span className={`c-tag-${analysis.riskLevel}`}>
            {analysis.riskLabel.toUpperCase()}
          </span>
        </div>

        {/* Summary */}
        <div className="c-section">AI & Technical Summary</div>
        <div className="c-summary">{analysis.summary}</div>

        {/* Technical Infrastructure */}
        {tech && (tech.sslIssuer || tech.whoisRegistrar || tech.whoisCreated || tech.dnsRecordsCount !== undefined) && (
          <>
            <div className="c-section">Technical Infrastructure</div>
            <div className="c-block pass-block" style={{ marginBottom: '12px' }}>
              {tech.sslValid !== undefined && (
                <div className="c-row">
                  <span className={`c-tag ${tech.sslValid ? 'pass' : 'fail'}`}>
                    {tech.sslValid ? '[SSL PASS]' : '[SSL FAIL]'}
                  </span>
                  <span className="c-row-text">
                    SSL Issuer: {tech.sslIssuer || 'Unknown'} {tech.sslValidTo ? `(Valid until ${tech.sslValidTo})` : ''}
                  </span>
                </div>
              )}
              {tech.whoisRegistrar && (
                <div className="c-row">
                  <span className="c-tag pass">[WHOIS]</span>
                  <span className="c-row-text">Registrar: {tech.whoisRegistrar}</span>
                </div>
              )}
              {tech.whoisCreated && (
                <div className="c-row">
                  <span className="c-tag pass">[WHOIS]</span>
                  <span className="c-row-text">Created: {tech.whoisCreated}</span>
                </div>
              )}
              {tech.dnsRecordsCount !== undefined && (
                <div className="c-row">
                  <span className="c-tag pass">[DNS]</span>
                  <span className="c-row-text">DNS Records / IPs found: {tech.dnsRecordsCount}</span>
                </div>
              )}
            </div>
          </>
        )}

        {/* Risks Breakdown */}
        <div className="c-section">Security Checks</div>
        {analysis.passedChecks.length > 0 && (
          <div className="c-block pass-block">
            <div className="c-block-head pass">✓ passed ({analysis.passedChecks.length})</div>
            {analysis.passedChecks.map((check) => (
              <div key={check.id} className="c-row">
                <span className="c-tag pass">[PASS]</span>
                <span className="c-row-text">{check.label}</span>
              </div>
            ))}
          </div>
        )}

        {analysis.failedChecks.length > 0 && (
          <div className="c-block fail-block">
            <div className="c-block-head fail">✗ failed / warnings ({analysis.failedChecks.length})</div>
            {analysis.failedChecks.map((check) => (
              <div key={check.id} className="c-row">
                <span className="c-tag fail">[FAIL]</span>
                <span className="c-row-text">{check.label}</span>
              </div>
            ))}
          </div>
        )}

        {/* Red Flags */}
        {analysis.redFlags.length > 0 && (
          <>
            <div className="c-section">Red Flags</div>
            <div className="c-block fail-block">
              {analysis.redFlags.map((flag) => (
                <div key={flag.id} className="c-row">
                  <span className="c-tag fail">[FLAG]</span>
                  <span className="c-row-text">{flag.label}</span>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Recommendation */}
        <div className="c-section">Recommendation</div>
        <div className="c-recommend">
          {analysis.riskLevel === 'safe' ? '✓ ' : '⚠ '}
          {analysis.recommendation}
        </div>

        {/* Confidence */}
        <div className="c-section">Confidence</div>
        <div className="c-line">
          <span style={{ color: 'var(--ink-1)', fontWeight: 600 }}>
            {analysis.confidence}%
          </span>
          <span style={{ color: 'var(--ink-3)' }}>
            {' '}
            — based on {analysis.signalsCount} signals across {analysis.servicesCount} services
          </span>
        </div>
        <div className="c-confidence-bar">
          <div
            className="c-confidence-fill"
            style={{ width: `${analysis.confidence}%` }}
          />
        </div>

        {/* End Prompt */}
        <div className="c-line" style={{ marginTop: '16px', color: 'var(--ink-3)' }}>
          <span className="c-prompt">$</span> end of report
          <span className="cursor-blink" />
        </div>
      </div>
    </div>
  );
};

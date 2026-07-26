import React from 'react';
import { ShieldLogo } from './ShieldLogo';
import type { SiteAnalysis } from '../types/scanner';

interface MainViewProps {
  analysis: SiteAnalysis;
  isScanning: boolean;
  hasScanned: boolean;
  currentUrl: string;
  isJobSite: boolean;
  isJobSearchOn: boolean;
  onToggleJobSearch: (enabled: boolean) => void;
  onUrlChange: (url: string) => void;
  onRunAnalysis: () => void;
  onOpenReport: () => void;
  isHidden: boolean;
}

export const MainView: React.FC<MainViewProps> = ({
  analysis,
  isScanning,
  hasScanned,
  currentUrl,
  isJobSite,
  isJobSearchOn,
  onToggleJobSearch,
  onUrlChange,
  onRunAnalysis,
  onOpenReport,
  isHidden
}) => {
  const circumference = 226;
  const strokeDashoffset = hasScanned
    ? circumference - (circumference * analysis.score) / 100
    : circumference;

  return (
    <div className={`view ${isHidden ? 'hidden' : ''}`} id="mainView">
      {/* Header */}
      <div className="p-header">
        <div className="brand">
          <ShieldLogo size={24} />
          <div className="brand-name">ClickSafe</div>
        </div>
        <div className={`status-chip ${isScanning ? 'busy' : ''}`} id="statusChip">
          <div className="led" />
          <span id="statusText">{isScanning ? 'Scanning' : 'Ready'}</span>
        </div>
      </div>

      {/* URL Row with editable input */}
      <div className="url-row-container">
        <input
          type="text"
          className="url-row"
          value={currentUrl}
          onChange={(e) => onUrlChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              onRunAnalysis();
            }
          }}
          placeholder="Enter website URL (e.g. https://example.com)..."
          title="Click or type to change target website URL"
        />
      </div>

      {/* Job Search (on/off) Toggle - Rendered ONLY if backend returns isJobSite === true via ROUTE: /isJobSite */}
      {isJobSite && (
        <div className="job-search-toggle-container">
          <div className="job-search-label">
            <span className="job-search-icon">💼</span>
            <span className="job-search-text">Job Check</span>
            <span className={`job-search-badge ${isJobSearchOn ? 'active' : ''}`}>
              ({isJobSearchOn ? 'on' : 'off'})
            </span>
          </div>
          <div className="job-search-right">
            {/* ROUTE INDICATOR: Displays /jobSearch when toggle is ON, /websiteSearch when OFF */}
            <span className={`route-indicator ${isJobSearchOn ? 'active' : ''}`}>
              {isJobSearchOn ? '/jobSearch' : '/websiteSearch'}
            </span>
            <button
              type="button"
              className={`toggle-switch ${isJobSearchOn ? 'active' : ''}`}
              onClick={() => onToggleJobSearch(!isJobSearchOn)}
              aria-label="Job Search toggle"
              title={isJobSearchOn ? 'Job Check ON: Will trigger ROUTE /jobSearch on Analyse' : 'Job Check OFF: Will trigger ROUTE /websiteSearch on Analyse'}
            >
              <span className="toggle-thumb" />
            </button>
          </div>
        </div>
      )}

      {/* Analyze Button */}
      <div
        className={`analyze-btn ${isScanning ? 'scanning' : ''}`}
        id="analyzeBtn"
        onClick={onRunAnalysis}
      >
        {!isScanning ? (
          <div className="label-idle">
            <span>⟡</span>
            <span>Analyze This Site</span>
          </div>
        ) : (
          <div className="label-busy">
            <div className="spinner" />
            <span>Analyzing Backend Services…</span>
          </div>
        )}
      </div>

      {/* Backend Error Alert */}
      {analysis.error && (
        <div className="backend-error-banner" style={{
          marginTop: '12px',
          padding: '10px 14px',
          borderRadius: '8px',
          backgroundColor: 'rgba(239, 68, 68, 0.15)',
          border: '1px solid rgba(239, 68, 68, 0.4)',
          color: '#fca5a5',
          fontSize: '12px',
          lineHeight: '1.4',
        }}>
          <strong>⚠️ Backend Error:</strong> {analysis.error}
        </div>
      )}

      {/* Results Container */}
      <div className="results">
        {/* Score Ring Row */}
        <div className={`score-row ${hasScanned ? 'show' : ''}`} id="scoreRow">
          <svg className="ring-svg" viewBox="0 0 90 90">
            <defs>
              {analysis.riskLevel === 'safe' && (
                <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#86efac" />
                  <stop offset="50%" stopColor="#4ade80" />
                  <stop offset="100%" stopColor="#16a34a" />
                </linearGradient>
              )}
              {analysis.riskLevel === 'medium' && (
                <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#f6e6b8" />
                  <stop offset="50%" stopColor="#eab24f" />
                  <stop offset="100%" stopColor="#ea580c" />
                </linearGradient>
              )}
              {analysis.riskLevel === 'high' && (
                <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fca5a5" />
                  <stop offset="50%" stopColor="#ef4444" />
                  <stop offset="100%" stopColor="#b91c1c" />
                </linearGradient>
              )}
            </defs>
            <circle className="ring-track" cx="45" cy="45" r="36" />
            <circle
              className="ring-fill"
              id="ringFill"
              cx="45"
              cy="45"
              r="36"
              stroke="url(#ringGrad)"
              style={{ strokeDashoffset }}
            />
          </svg>

          <div className="score-text">
            <div className="score-num">
              {analysis.score}
              <span>/100</span>
            </div>
            <div className={`risk-pill ${analysis.riskLevel}`}>
              <div className="dot" />
              {analysis.riskLabel}
            </div>
          </div>
        </div>

        {/* Reasons Section */}
        {analysis.reasons.length > 0 && (
          <>
            <div className={`section-label ${hasScanned ? 'show' : ''}`} id="reasonsLabel">
              Scan Findings & Signals
            </div>
            <div className="reasons" id="reasons">
              {analysis.reasons.map((reason, index) => (
                <div
                  key={index}
                  className={`reason ${hasScanned ? 'show' : ''}`}
                  style={{ transitionDelay: `${0.35 + index * 0.1}s` }}
                >
                  <svg viewBox="0 0 24 24" fill="none">
                    <path
                      d="M12 9v4M12 17h.01M10.3 3.9L2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"
                      stroke={analysis.riskLevel === 'safe' ? '#4ade80' : '#e8746a'}
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  {reason}
                </div>
              ))}
            </div>
          </>
        )}

        {/* Recommendation Card */}
        <div
          className={`recommend ${analysis.riskLevel === 'safe' ? 'safe-rec' : ''} ${hasScanned ? 'show' : ''
            }`}
          id="recommend"
          style={{ transitionDelay: `${0.35 + (analysis.reasons.length || 1) * 0.1 + 0.1}s` }}
        >
          <div className="rec-label">
            {analysis.riskLevel === 'safe' ? '✓ Recommendation' : '⚠ Recommendation'}
          </div>
          <div className="rec-text">{analysis.recommendation}</div>
        </div>

        {/* Full Report Button */}
        <div
          className={`report-link ${hasScanned ? 'show' : ''}`}
          id="reportLink"
          onClick={onOpenReport}
          style={{ transitionDelay: `${0.35 + (analysis.reasons.length || 1) * 0.1 + 0.2}s` }}
        >
          <span>▸</span>
          <span>View Detailed Backend Report</span>
        </div>
      </div>

      {/* Footer */}
      <div
        className={`footer ${hasScanned ? 'show' : ''}`}
        id="footer"
        style={{ transitionDelay: `${0.35 + (analysis.reasons.length || 1) * 0.1 + 0.3}s` }}
      >
        <span>{hasScanned ? 'Scanned live via ClickSafe API' : 'Awaiting user action'}</span>
        <span
          style={{ color: 'var(--gold-2)', cursor: 'pointer' }}
          onClick={onOpenReport}
        >
          Full report →
        </span>
      </div>
    </div>
  );
};

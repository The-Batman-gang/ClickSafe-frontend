export type RiskLevel = 'safe' | 'medium' | 'high';

export interface SecurityCheck {
  id: string;
  label: string;
  status: 'pass' | 'fail';
  detail?: string;
}

export interface TechnicalDetails {
  sslValid?: boolean;
  sslIssuer?: string;
  sslValidTo?: string;
  whoisRegistrar?: string;
  whoisCreated?: string;
  dnsRecordsCount?: number;
  redirectCount?: number;
}

export interface SiteAnalysis {
  url: string;
  domain: string;
  score: number;
  riskLevel: RiskLevel;
  riskLabel: string;
  reasons: string[];
  recommendation: string;
  summary: string;
  passedChecks: SecurityCheck[];
  failedChecks: SecurityCheck[];
  redFlags: SecurityCheck[];
  confidence: number;
  signalsCount: number;
  servicesCount: number;
  technicalDetails?: TechnicalDetails;
  analysisId?: string;
  error?: string;
}

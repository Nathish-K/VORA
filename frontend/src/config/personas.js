/**
 * Multi-Persona HUD Themes Configuration
 * J.A.R.V.I.S. (Deep Cyan & Gold)
 * F.R.I.D.A.Y. (Neon Emerald & Platinum)
 * E.D.I.T.H. (Cobalt Blue & Stark Red)
 */

export const DEFAULT_PERSONA_ID = 'JARVIS';

export const PERSONAS = {
  JARVIS: {
    id: 'JARVIS',
    name: 'J.A.R.V.I.S.',
    tagline: 'Stark Tactical AI',
    wakeGreeting: 'JARVIS online, sir. What’s our next move?',
    farewell: "You are most welcome, sir. Standing by whenever you need me.",
    voice: {
      rate: 1.05,
      pitch: 0.95,
      lang: 'en-US',
    },
    theme: {
      id: 'JARVIS',
      primary: '#00e5ff',
      secondary: '#0284c7',
      accent: '#fbbf24',
      glow: 'rgba(0, 229, 255, 0.4)',
      bgGlow: 'bg-cyan-950/20',
      borderPrimary: 'border-cyan-500/30',
      textPrimary: 'text-cyan-400',
    },
  },
  FRIDAY: {
    id: 'FRIDAY',
    name: 'F.R.I.D.A.Y.',
    tagline: 'Adaptive Defense AI',
    wakeGreeting: 'FRIDAY online, boss. Ready for orders.',
    farewell: "Always a pleasure, boss. Going on standby.",
    voice: {
      rate: 1.1,
      pitch: 1.15,
      lang: 'en-US',
    },
    theme: {
      id: 'FRIDAY',
      primary: '#10b981',
      secondary: '#059669',
      accent: '#e2e8f0',
      glow: 'rgba(16, 185, 129, 0.4)',
      bgGlow: 'bg-emerald-950/20',
      borderPrimary: 'border-emerald-500/30',
      textPrimary: 'text-emerald-400',
    },
  },
  EDITH: {
    id: 'EDITH',
    name: 'E.D.I.T.H.',
    tagline: 'Orbital Defense Network',
    wakeGreeting: 'EDITH online. Systems nominal, awaiting commands.',
    farewell: "Acknowledged. Standing by for future commands.",
    voice: {
      rate: 1.0,
      pitch: 1.0,
      lang: 'en-US',
    },
    theme: {
      id: 'EDITH',
      primary: '#3b82f6',
      secondary: '#1d4ed8',
      accent: '#ef4444',
      glow: 'rgba(59, 130, 246, 0.4)',
      bgGlow: 'bg-blue-950/20',
      borderPrimary: 'border-blue-500/30',
      textPrimary: 'text-blue-400',
    },
  },
};

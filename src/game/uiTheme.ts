import { UiThemeId } from './types';

export interface UiThemeStyles {
  modalShell: string;
  modalHeader: string;
  modalTitle: string;
  hudPill: string;
  hudSubPill: string;
  primaryBtn: string;
  secondaryBtn: string;
  accentBtn: string;
  cardSurface: string;
}

export function getUiThemeStyles(theme: UiThemeId): UiThemeStyles {
  switch (theme) {
    case 'transparent':
      return {
        modalShell: 'bg-slate-950/60 border-2 border-white/35 shadow-2xl',
        modalHeader: 'bg-black/45 border-b border-white/25',
        modalTitle: 'text-white',
        hudPill: 'bg-black/35 border-2 border-white/30 text-white',
        hudSubPill: 'bg-black/30 border border-white/25 text-white',
        primaryBtn: 'bg-black/40 hover:bg-black/55 border-2 border-white/40 text-white',
        secondaryBtn: 'bg-black/35 hover:bg-black/50 border-2 border-white/30 text-white',
        accentBtn: 'bg-white/20 hover:bg-white/30 border-2 border-white/50 text-white',
        cardSurface: 'bg-black/35 border border-white/20',
      };
    case 'rainbow':
      return {
        modalShell: 'bg-slate-950/95 border-2 border-pink-400 shadow-[0_0_30px_rgba(236,72,153,0.3)]',
        modalHeader: 'bg-gradient-to-r from-rose-600 via-amber-500 via-emerald-500 to-cyan-500 border-b-2 border-white/70',
        modalTitle: 'text-white drop-shadow',
        hudPill: 'bg-gradient-to-r from-fuchsia-950/90 via-indigo-950/90 to-cyan-950/90 border-2 border-pink-400/80 text-white',
        hudSubPill: 'bg-indigo-950/90 border border-cyan-400/70 text-white',
        primaryBtn: 'bg-gradient-to-r from-rose-500 via-amber-500 to-emerald-500 hover:brightness-110 border-2 border-white text-white',
        secondaryBtn: 'bg-gradient-to-r from-cyan-600 to-purple-600 hover:brightness-110 border-2 border-pink-300 text-white',
        accentBtn: 'bg-gradient-to-r from-amber-400 via-pink-500 to-violet-500 hover:brightness-110 border-2 border-white text-white',
        cardSurface: 'bg-indigo-950/75 border border-fuchsia-500/40',
      };
    case 'basic':
      return {
        modalShell: 'bg-slate-900 border-2 border-slate-600 shadow-2xl',
        modalHeader: 'bg-slate-800 border-b border-slate-700',
        modalTitle: 'text-white',
        hudPill: 'bg-slate-900/95 border-2 border-slate-600 text-white',
        hudSubPill: 'bg-slate-800/95 border border-slate-600 text-slate-100',
        primaryBtn: 'bg-slate-800 hover:bg-slate-700 border-2 border-slate-500 text-white',
        secondaryBtn: 'bg-slate-900 hover:bg-slate-800 border-2 border-slate-600 text-white',
        accentBtn: 'bg-sky-600 hover:bg-sky-500 border-2 border-sky-300 text-white',
        cardSurface: 'bg-slate-800/80 border border-slate-700',
      };
    default: // 'christmas'
      return {
        modalShell: 'bg-emerald-950 border-2 border-red-500/80 shadow-2xl',
        modalHeader: 'bg-red-900 border-b-2 border-amber-400/70',
        modalTitle: 'text-amber-300',
        hudPill: 'bg-emerald-950/95 border-2 border-amber-300/75 text-white',
        hudSubPill: 'bg-red-950/90 border border-amber-300/50 text-white',
        primaryBtn: 'bg-red-900/95 hover:bg-red-800 border-2 border-amber-300 text-white',
        secondaryBtn: 'bg-emerald-800 hover:bg-emerald-700 border-2 border-amber-300 text-white',
        accentBtn: 'bg-sky-800/95 hover:bg-sky-700 border-2 border-amber-300 text-white',
        cardSurface: 'bg-emerald-900/70 border border-emerald-700',
      };
  }
}

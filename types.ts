
export enum AppStep {
  UPLOAD = 'UPLOAD',
  STYLE_SELECTION = 'STYLE_SELECTION',
  REFINEMENT = 'REFINEMENT',
  EDITING = 'EDITING',
  FINALIZE = 'FINALIZE',
  PRICING = 'PRICING',
}

export interface GeneratedImage {
  id: string;
  src: string;
  prompt: string;
  style: string;
}

export interface User {
  isLoggedIn: boolean;
  completedProcesses: number;
  currentPhotoEditCount: number;
}

export interface EditOptions {
  outfit: string;
  background: string;
  enhancements: string;
  customPrompt: string;
}

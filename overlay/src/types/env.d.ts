declare const NLL_VERSION: string;

interface Window {
  webkitAudioContext?: typeof AudioContext;
  TradingViewApi?: any;
  TradingView?: any;
  __TV_DRAW_MOBILE__?: boolean;
  __TV_DRAW_DISK_SEED__?: Record<string, any>;
  __TV_DRAW_CSS__?: string;
  __TV_DRAW_PRO__?: any;
  tvDrawStateChanged?: (payload?: any) => void;
  tvDrawLog?: (payload: string) => void;
  tvDrawBridge?: (raw: string) => void;
  tvDrawRunPine?: (payload: string) => void;
  __TV_DRAW_PINE_RESOLVE__?: (res: any) => void;
  __nllFetchHooked?: boolean;
  __nllSyncCloudTemplates?: (arg?: any) => Promise<any>;
  user?: any;
  initData?: any;
  TV?: any;
}

interface HTMLCanvasElement {
  __nllHooked?: boolean;
  __nllComposited?: boolean;
}

interface XMLHttpRequest {
  __nllMethod?: string;
  __nllUrl?: string;
}

interface MouseEvent {
  getCoalescedEvents?: () => PointerEvent[];
}

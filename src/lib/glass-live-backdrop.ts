export type BackdropSource =
  | HTMLVideoElement
  | HTMLCanvasElement
  | OffscreenCanvas
  | ImageBitmap;

type VideoFrameCallback = (
  now: DOMHighResTimeStamp,
  metadata: VideoFrameCallbackMetadata,
) => void;

type VideoWithFrameCallback = HTMLVideoElement & {
  requestVideoFrameCallback?: (callback: VideoFrameCallback) => number;
  cancelVideoFrameCallback?: (handle: number) => void;
};

type StreamBridgeState = {
  sharedCanvas: HTMLCanvasElement;
  sharedContext: CanvasRenderingContext2D | null;
  video: VideoWithFrameCallback;
  rafId: number;
  frameCallbackId: number | null;
};

const liveBackdropState: {
  source: BackdropSource | null;
  version: number;
} = {
  source: null,
  version: 0,
};

let streamBridgeState: StreamBridgeState | null = null;

function assignGlassLiveBackdropSource(source: BackdropSource | null) {
  liveBackdropState.source = source;
  liveBackdropState.version += 1;
}

/**
 * Call after drawing new pixels into a canvas backdrop source. Renderers use
 * the version to skip GPU work when neither the backdrop nor the layout moved.
 */
export function notifyGlassBackdropChanged() {
  liveBackdropState.version += 1;
}

export function getGlassBackdropVersion() {
  return liveBackdropState.version;
}

function isBrowserEnvironment() {
  return typeof document !== "undefined";
}

function ensureStreamBridgeState() {
  if (!isBrowserEnvironment()) return null;
  if (streamBridgeState) return streamBridgeState;

  const sharedCanvas = document.createElement("canvas");
  const sharedContext = sharedCanvas.getContext("2d", {
    alpha: false,
    desynchronized: true,
  });
  const video = document.createElement("video") as VideoWithFrameCallback;

  video.muted = true;
  video.playsInline = true;
  video.autoplay = true;

  streamBridgeState = {
    sharedCanvas,
    sharedContext,
    video,
    rafId: 0,
    frameCallbackId: null,
  };

  return streamBridgeState;
}

function stopStreamFrameLoop(state: StreamBridgeState) {
  if (
    state.frameCallbackId !== null &&
    state.video.cancelVideoFrameCallback !== undefined
  ) {
    state.video.cancelVideoFrameCallback(state.frameCallbackId);
    state.frameCallbackId = null;
  }

  if (state.rafId !== 0) {
    cancelAnimationFrame(state.rafId);
    state.rafId = 0;
  }
}

function clearManagedStream() {
  if (!streamBridgeState) return;

  stopStreamFrameLoop(streamBridgeState);
  streamBridgeState.video.pause();
  streamBridgeState.video.srcObject = null;
}

function resizeSharedCanvas(state: StreamBridgeState) {
  const width = state.video.videoWidth;
  const height = state.video.videoHeight;

  if (width <= 0 || height <= 0) return false;

  if (
    state.sharedCanvas.width !== width ||
    state.sharedCanvas.height !== height
  ) {
    state.sharedCanvas.width = width;
    state.sharedCanvas.height = height;
  }

  return true;
}

function copyManagedVideoFrame(state: StreamBridgeState) {
  if (!state.sharedContext) return;
  if (state.video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
  if (!resizeSharedCanvas(state)) return;

  state.sharedContext.drawImage(
    state.video,
    0,
    0,
    state.sharedCanvas.width,
    state.sharedCanvas.height,
  );
  assignGlassLiveBackdropSource(state.sharedCanvas);
}

function startManagedStreamLoop(state: StreamBridgeState) {
  stopStreamFrameLoop(state);

  if (state.video.requestVideoFrameCallback) {
    const onFrame: VideoFrameCallback = () => {
      copyManagedVideoFrame(state);
      state.frameCallbackId =
        state.video.requestVideoFrameCallback?.(onFrame) ?? null;
    };

    state.frameCallbackId = state.video.requestVideoFrameCallback(onFrame);
    return;
  }

  const tick = () => {
    copyManagedVideoFrame(state);
    state.rafId = requestAnimationFrame(tick);
  };

  state.rafId = requestAnimationFrame(tick);
}

export function getGlassLiveBackdropSource() {
  return liveBackdropState.source;
}

export function setGlassLiveBackdropSource(source: BackdropSource | null) {
  clearManagedStream();
  assignGlassLiveBackdropSource(source);
}

export async function setGlassLiveBackdropStream(stream: MediaStream | null) {
  if (!stream) {
    clearGlassLiveBackdrop();
    return;
  }

  const state = ensureStreamBridgeState();
  if (!state) return;

  clearManagedStream();
  state.video.srcObject = stream;

  try {
    await state.video.play();
  } catch {
    // The caller is responsible for providing a playable stream.
  }

  copyManagedVideoFrame(state);
  startManagedStreamLoop(state);
}

export function clearGlassLiveBackdrop() {
  clearManagedStream();
  assignGlassLiveBackdropSource(null);
}

export function getBackdropSourceSize(
  source: BackdropSource,
  fallbackWidth: number,
  fallbackHeight: number,
) {
  if (source instanceof HTMLVideoElement) {
    return {
      width: source.videoWidth || fallbackWidth,
      height: source.videoHeight || fallbackHeight,
    };
  }

  if (source instanceof HTMLCanvasElement) {
    return {
      width: source.width || fallbackWidth,
      height: source.height || fallbackHeight,
    };
  }

  if (
    typeof OffscreenCanvas !== "undefined" &&
    source instanceof OffscreenCanvas
  ) {
    return {
      width: source.width || fallbackWidth,
      height: source.height || fallbackHeight,
    };
  }

  if (typeof ImageBitmap !== "undefined" && source instanceof ImageBitmap) {
    return {
      width: source.width || fallbackWidth,
      height: source.height || fallbackHeight,
    };
  }

  return {
    width: fallbackWidth,
    height: fallbackHeight,
  };
}

export function canDrawBackdropSource(source: BackdropSource) {
  if (source instanceof HTMLVideoElement) {
    return (
      source.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA &&
      source.videoWidth > 0 &&
      source.videoHeight > 0
    );
  }

  if (source instanceof HTMLCanvasElement) {
    return source.width > 0 && source.height > 0;
  }

  if (
    typeof OffscreenCanvas !== "undefined" &&
    source instanceof OffscreenCanvas
  ) {
    return source.width > 0 && source.height > 0;
  }

  if (typeof ImageBitmap !== "undefined" && source instanceof ImageBitmap) {
    return source.width > 0 && source.height > 0;
  }

  return false;
}

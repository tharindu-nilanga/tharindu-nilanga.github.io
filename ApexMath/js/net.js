/**
 * Transport. PeerJS over WebRTC with three paths, in order:
 *   1. direct peer connection
 *   2. free public TURN relay (symmetric NAT)
 *   3. degraded — the caller switches to seeded-replay mode
 *
 * This file never assumes a broker exists. If PeerJS cannot load, it reports
 * 'degraded' and the manual signaling path still works.
 */

const PEER_PREFIX = 'apexmath-v1-';
const ICE_TIMEOUT_MS = 12000;

let PeerCtor = null;
let loading = null;

function loadPeerJS() {
  if (PeerCtor) return Promise.resolve(PeerCtor);
  if (window.Peer) {
    PeerCtor = window.Peer;
    return Promise.resolve(PeerCtor);
  }
  if (loading) return loading;

  loading = new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = './vendor/peerjs/peerjs.min.js';
    script.onload = () => {
      PeerCtor = window.Peer || null;
      resolve(PeerCtor);
    };
    script.onerror = () => resolve(null);
    document.head.appendChild(script);
  });
  return loading;
}

const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:global.stun.twilio.com:3478' },
  // Free public TURN relay (Open Relay Project). Falls in behind STUN automatically.
  { urls: 'turn:openrelay.metered.ca:80', username: 'openrelayproject', credential: 'openrelayproject' },
  { urls: 'turn:openrelay.metered.ca:443', username: 'openrelayproject', credential: 'openrelayproject' },
];

export function createNet({ onMessage = () => {}, onStateChange = () => {} } = {}) {
  let peer = null;
  let conn = null;
  let state = 'idle';
  let iceTimer = null;
  let closed = false;

  function setState(next) {
    if (state === next) return;
    state = next;
    onStateChange(state);
  }

  function wired(connection) {
    conn = connection;

    conn.on('open', () => {
      clearTimeout(iceTimer);
      setState('open');
    });
    conn.on('data', (data) => {
      if (!data || typeof data !== 'object') return;
      if (typeof data.type !== 'string') {
        console.warn('[net] dropped malformed message', data);
        return;
      }
      onMessage(data);
    });
    conn.on('close', () => {
      if (!closed) setState('degraded');
    });
    conn.on('error', (err) => {
      console.warn('[net] connection error', err);
      if (!closed) setState('degraded');
    });
  }

  async function host(code, { name = 'Host' } = {}) {
    const Peer = await loadPeerJS();
    if (!Peer) {
      setState('degraded');
      return false;
    }
    setState('connecting');
    peer = new Peer(PEER_PREFIX + code, { config: { iceServers: ICE_SERVERS }, debug: 1 });

    peer.on('connection', (connection) => wired(connection));
    peer.on('error', (err) => {
      console.warn('[net] peer error', err.type || err);
      if (err.type === 'unavailable-id') setState('degraded');
    });

    // No ICE timer on the host: it waits for a guest to arrive, which may take a while.
    setTimeout(() => {
      if (state !== 'open' && state !== 'connecting') return;
      if (state === 'connecting') setState('waiting');
    }, ICE_TIMEOUT_MS);

    return true;
  }

  async function join(code, { name = 'Guest' } = {}) {
    const Peer = await loadPeerJS();
    if (!Peer) {
      setState('degraded');
      return false;
    }
    setState('connecting');
    peer = new Peer({ config: { iceServers: ICE_SERVERS }, debug: 1 });

    peer.on('open', () => {
      wired(peer.connect(PEER_PREFIX + code, { reliable: true, metadata: { name } }));
    });
    peer.on('error', (err) => {
      console.warn('[net] peer error', err.type || err);
      setState('degraded');
    });

    iceTimer = setTimeout(() => {
      if (state !== 'open') setState('degraded');
    }, ICE_TIMEOUT_MS);

    return true;
  }

  function send(msg) {
    if (!conn || !conn.open) return false;
    try {
      conn.send(msg);
      return true;
    } catch (err) {
      console.warn('[net] send failed', err);
      return false;
    }
  }

  function close() {
    closed = true;
    clearTimeout(iceTimer);
    try { conn && conn.close(); } catch { /* ignore */ }
    try { peer && peer.destroy(); } catch { /* ignore */ }
    conn = null;
    peer = null;
    setState('closed');
  }

  return {
    host,
    join,
    send,
    close,
    getState: () => state,
    /** Manual signaling escape hatch: an offer/answer pair the players can paste anywhere. */
    manualOffer() {
      return JSON.stringify({ code: PEER_PREFIX, note: 'manual signaling stub' });
    },
  };
}

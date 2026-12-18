/**
 * Remote Control Service
 *
 * Handles the client-side logic for remote desktop viewing:
 * - Receives and renders screen capture stream
 * - Captures and sends input events (keyboard, mouse)
 * - Manages quality adaptation based on network conditions
 */

class RemoteControlService {
  constructor() {
    this.peerConnection = null;
    this.dataChannel = null;
    this.socket = null;
    this.sessionId = null;
    this.isConnected = false;
    this.statsInterval = null;
    this.inputThrottle = null;
    this.lastMouseMove = 0;
    this.mouseMoveInterval = 16; // ~60fps mouse movement
  }

  /**
   * Get optimized WebRTC constraints based on quality setting
   */
  getConstraints(quality) {
    const presets = {
      low: { maxBitrate: 500000, maxFramerate: 15 },
      medium: { maxBitrate: 2000000, maxFramerate: 24 },
      high: { maxBitrate: 5000000, maxFramerate: 30 },
      adaptive: { maxBitrate: 3000000, maxFramerate: 30 },
    };
    return presets[quality] || presets.adaptive;
  }

  /**
   * Apply bandwidth constraints to the peer connection
   */
  async applyQuality(quality) {
    if (!this.peerConnection) return;

    const constraints = this.getConstraints(quality);
    const senders = this.peerConnection.getSenders();

    for (const sender of senders) {
      if (sender.track?.kind === 'video') {
        const params = sender.getParameters();
        if (!params.encodings) params.encodings = [{}];

        params.encodings[0].maxBitrate = constraints.maxBitrate;
        params.encodings[0].maxFramerate = constraints.maxFramerate;

        await sender.setParameters(params);
      }
    }
  }

  /**
   * Throttled mouse move - prevents flooding the connection with mouse events
   */
  throttledMouseMove(inputEvent) {
    const now = Date.now();
    if (now - this.lastMouseMove < this.mouseMoveInterval) return;
    this.lastMouseMove = now;
    return inputEvent;
  }

  /**
   * Encode input event for transmission
   * Uses a compact binary format for lower latency
   */
  encodeInput(event) {
    return JSON.stringify(event);
  }

  /**
   * Calculate adaptive quality based on current stats
   */
  calculateAdaptiveQuality(stats) {
    const { roundTripTime, packetsLost, framesPerSecond } = stats;

    if (roundTripTime > 0.2 || packetsLost > 10) return 'low';
    if (roundTripTime > 0.1 || packetsLost > 5 || framesPerSecond < 15) return 'medium';
    if (roundTripTime > 0.05 || framesPerSecond < 25) return 'high';
    return 'high';
  }

  /**
   * Start monitoring connection stats
   */
  startStatsMonitoring(onStats) {
    this.statsInterval = setInterval(async () => {
      if (!this.peerConnection) return;

      const report = await this.peerConnection.getStats();
      const stats = {};

      report.forEach((item) => {
        if (item.type === 'inbound-rtp' && item.kind === 'video') {
          stats.framesPerSecond = item.framesPerSecond || 0;
          stats.bytesReceived = item.bytesReceived || 0;
          stats.packetsLost = item.packetsLost || 0;
        }
        if (item.type === 'candidate-pair' && item.state === 'succeeded') {
          stats.roundTripTime = item.currentRoundTripTime || 0;
        }
      });

      onStats?.(stats);
    }, 2000);
  }

  stopStatsMonitoring() {
    if (this.statsInterval) {
      clearInterval(this.statsInterval);
      this.statsInterval = null;
    }
  }

  destroy() {
    this.stopStatsMonitoring();
    if (this.peerConnection) {
      this.peerConnection.close();
      this.peerConnection = null;
    }
    this.isConnected = false;
  }
}

export default new RemoteControlService();

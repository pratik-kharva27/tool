/**
 * Screen Capture Service
 *
 * Handles high-performance screen capture for the host side of remote control.
 * Uses Electron's desktopCapturer with adaptive quality and frame rate.
 */

const { desktopCapturer, screen } = require('electron');

class ScreenCaptureService {
  constructor() {
    this.isCapturing = false;
    this.captureInterval = null;
    this.currentSourceId = null;
    this.quality = 'adaptive';
    this.maxFps = 30;
    this.frameCount = 0;
    this.lastFpsCheck = Date.now();
    this.currentFps = 0;

    // Adaptive quality thresholds
    this.qualityPresets = {
      low: { width: 1280, height: 720, quality: 40 },
      medium: { width: 1920, height: 1080, quality: 60 },
      high: { width: 2560, height: 1440, quality: 85 },
      ultra: { width: 3840, height: 2160, quality: 95 },
    };
  }

  /**
   * Get available screen sources for capture
   */
  async getSources() {
    const sources = await desktopCapturer.getSources({
      types: ['screen', 'window'],
      thumbnailSize: { width: 320, height: 180 },
      fetchWindowIcons: true,
    });

    return sources.map((source) => ({
      id: source.id,
      name: source.name,
      thumbnail: source.thumbnail.toDataURL(),
      display_id: source.display_id,
    }));
  }

  /**
   * Get all connected displays with their properties
   */
  getDisplays() {
    const displays = screen.getAllDisplays();
    const primary = screen.getPrimaryDisplay();

    return displays.map((display) => ({
      id: display.id,
      label: display.label || `Display ${display.id}`,
      bounds: display.bounds,
      workArea: display.workArea,
      scaleFactor: display.scaleFactor,
      rotation: display.rotation,
      isPrimary: display.id === primary.id,
      size: display.size,
    }));
  }

  /**
   * Get WebRTC media stream constraints for a given source
   */
  getStreamConstraints(sourceId, quality = 'adaptive') {
    const preset = this.qualityPresets[quality] || this.qualityPresets.medium;

    return {
      audio: false,
      video: {
        mandatory: {
          chromeMediaSource: 'desktop',
          chromeMediaSourceId: sourceId,
          maxWidth: preset.width,
          maxHeight: preset.height,
          maxFrameRate: this.maxFps,
        },
      },
    };
  }

  /**
   * Calculate optimal quality based on network conditions
   */
  calculateAdaptiveQuality(bandwidthKbps, latencyMs) {
    if (latencyMs > 200 || bandwidthKbps < 500) return 'low';
    if (latencyMs > 100 || bandwidthKbps < 2000) return 'medium';
    if (latencyMs > 50 || bandwidthKbps < 5000) return 'high';
    return 'ultra';
  }

  /**
   * Update capture quality dynamically based on network stats
   */
  updateQuality(networkStats) {
    if (this.quality !== 'adaptive') return;

    const newQuality = this.calculateAdaptiveQuality(
      networkStats.bandwidthKbps,
      networkStats.latencyMs
    );

    return newQuality;
  }

  /**
   * Track frame rate for monitoring
   */
  trackFrame() {
    this.frameCount++;
    const now = Date.now();
    if (now - this.lastFpsCheck >= 1000) {
      this.currentFps = this.frameCount;
      this.frameCount = 0;
      this.lastFpsCheck = now;
    }
    return this.currentFps;
  }

  /**
   * Get current capture statistics
   */
  getStats() {
    return {
      isCapturing: this.isCapturing,
      currentFps: this.currentFps,
      quality: this.quality,
      sourceId: this.currentSourceId,
    };
  }
}

module.exports = new ScreenCaptureService();

import { Point } from '../types';
import { MOTION_THRESHOLD, MOTION_SENSITIVITY } from '../constants';

/**
 * Processes video frames to detect motion.
 * Uses a pixel difference algorithm between the current frame and a previous frame buffer.
 */
export class MotionEngine {
  private video: HTMLVideoElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private prevFrameData: Uint8ClampedArray | null = null;
  private width: number = 64; // Downscale for performance
  private height: number = 48;

  constructor(videoElement: HTMLVideoElement) {
    this.video = videoElement;
    // Use standard canvas instead of OffscreenCanvas for maximum browser compatibility
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    const context = this.canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error("Could not get canvas context");
    this.ctx = context as CanvasRenderingContext2D;
  }

  detectMotion(): Point | null {
    if (this.video.readyState !== 4) return null;

    // Draw current video frame to small canvas
    this.ctx.drawImage(this.video, 0, 0, this.width, this.height);
    
    // Get pixel data
    const imageData = this.ctx.getImageData(0, 0, this.width, this.height);
    const data = imageData.data;
    const len = data.length;

    if (!this.prevFrameData) {
      this.prevFrameData = new Uint8ClampedArray(data);
      return null;
    }

    let sumX = 0;
    let sumY = 0;
    let count = 0;

    // Iterate through pixels (step by 4 for RGBA)
    for (let i = 0; i < len; i += 4) {
      // Simple Grayscale Diff: Average of RGB diffs
      const rDiff = Math.abs(data[i] - this.prevFrameData[i]);
      const gDiff = Math.abs(data[i + 1] - this.prevFrameData[i + 1]);
      const bDiff = Math.abs(data[i + 2] - this.prevFrameData[i + 2]);
      
      const diff = (rDiff + gDiff + bDiff) / 3;

      if (diff > MOTION_THRESHOLD) {
        const pixelIndex = i / 4;
        const x = pixelIndex % this.width;
        const y = Math.floor(pixelIndex / this.width);

        sumX += x;
        sumY += y;
        count++;
      }
    }

    // Update previous frame buffer
    this.prevFrameData.set(data);

    if (count > MOTION_SENSITIVITY) {
      // Calculate center of mass of the motion
      // Mirror X because webcam is mirrored
      return {
        x: 1 - (sumX / count) / this.width, 
        y: (sumY / count) / this.height
      };
    }

    return null;
  }
}
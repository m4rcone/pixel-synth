import { Geist, Geist_Mono } from "next/font/google";
import localFont from "next/font/local";

/**
 * The site's fonts, for the documents of both languages. Latin covers the
 * accents of Portuguese too.
 */

// Everything people read: prose, controls and titles. The only preloaded
// font.
const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
});

// Numbers and readouts. Not preloaded: the fallback's size-adjust keeps the
// swap from shifting layout.
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  preload: false,
});

// Accent numerals and the footer's wordmark (Google Fonts' Geist Pixel, which
// next/font/google doesn't list yet; OFL, see src/assets/fonts).
const geistPixel = localFont({
  variable: "--font-geist-pixel",
  src: "../assets/fonts/GeistPixel-Regular.woff2",
  weight: "400",
  display: "swap",
  preload: false,
});

/** Their CSS variables, for `<html>`. */
export const fontVariables = `${geist.variable} ${geistMono.variable} ${geistPixel.variable}`;

/** What a hash ("#palette-nes") points at on this page, if it is here. */
export function hashTarget(hash = window.location.hash) {
  try {
    return document.getElementById(decodeURIComponent(hash.slice(1)));
  } catch {
    // Not one this site writes: "#%" can't be decoded.
    return null;
  }
}

// Reusable, optional media handoff. No generated placeholder video.
export function mountTransitionVideo(root, { src = null, onEnded = () => {} } = {}) {
  const video = root?.querySelector?.('video'),
    fallback = root?.querySelector?.('[data-video-fallback]');
  let disposed = false;
  const fail = () => {
    if (disposed) return;
    if (video) video.hidden = true;
    if (fallback) fallback.hidden = false;
  };
  const ended = () => {
    if (!disposed) onEnded();
  };
  if (!root || !video) return { stop() {} };
  video.addEventListener('error', fail);
  video.addEventListener('ended', ended);
  if (!src) fail();
  else {
    video.src = src;
    video.hidden = false;
    if (fallback) fallback.hidden = true;
    try {
      Promise.resolve(video.play()).catch(() => {
        video.controls = true;
      });
    } catch {
      fail();
    }
  }
  return {
    stop() {
      disposed = true;
      video.pause();
      video.removeEventListener('error', fail);
      video.removeEventListener('ended', ended);
      video.removeAttribute('src');
      video.load?.();
    },
  };
}

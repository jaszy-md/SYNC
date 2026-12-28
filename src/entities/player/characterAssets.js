const images = new Map();
export const ASSET_LOAD_TIMEOUT_MS = 10000;

export function getCharacterImage(path, onLoad) {
  if (!path || typeof Image === 'undefined') return null;
  let entry = images.get(path);
  if (!entry) {
    const image = new Image();
    let settle;
    const ready = new Promise((resolve) => {
      settle = resolve;
    });
    entry = { image, status: 'loading', listeners: new Set(), ready };
    images.set(path, entry);
    // A stalled request only stops blocking the preload: the image keeps loading and
    // is used as soon as it arrives, so a slow sprite never stays a fallback figure.
    const settleOnce = (value) => {
      if (!entry.settled) settle(value);
      entry.settled = true;
    };
    const finish = (status) => {
      if (entry.status !== 'loading') return;
      clearTimeout(timeout);
      entry.status = status;
      settleOnce(status === 'loaded' ? image : null);
      if (status === 'loaded') entry.listeners.forEach((listener) => listener());
      entry.listeners.clear();
    };
    const timeout = setTimeout(() => settleOnce(null), ASSET_LOAD_TIMEOUT_MS);
    timeout.unref?.();
    image.onload = async () => {
      if (entry.status !== 'loading') return;
      try {
        await image.decode?.();
      } catch {
        // decode() can reject under memory pressure although the file itself is fine.
      }
      finish(image.naturalWidth > 0 && image.naturalHeight > 0 ? 'loaded' : 'error');
    };
    image.onerror = () => finish('error');
    image.src = path;
  }
  if (entry.status === 'loading' && onLoad) entry.listeners.add(onLoad);
  return entry.status === 'loaded' ? entry.image : null;
}

// True only once an image has really failed: still-loading images are not missing.
export function isImageMissing(path) {
  return !path || images.get(path)?.status === 'error';
}

export function preloadCharacterSprites(characters) {
  const paths = new Set(characters.flatMap((character) => Object.values(character.sprites)));
  return Promise.all([...paths].map(preloadImage));
}

export function preloadImage(path) {
  getCharacterImage(path);
  return images.get(path)?.ready ?? Promise.resolve(null);
}

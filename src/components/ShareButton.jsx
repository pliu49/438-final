import { useEffect, useId, useRef, useState } from 'react';
import { shareTargets } from '../utils/shareLinks';

const prefersNativeShare = () =>
  typeof navigator.share === 'function' && window.matchMedia?.('(pointer: coarse)').matches;

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers, or a page that isn't allowed to use the clipboard.
    const box = document.createElement('textarea');
    box.value = text;
    box.setAttribute('readonly', '');
    box.style.position = 'fixed';
    box.style.opacity = '0';
    document.body.append(box);
    box.select();
    const ok = document.execCommand('copy');
    box.remove();
    return ok;
  }
}

// A Share button. On phones it opens the device's share sheet (Messages, Instagram, WhatsApp, ...).
// Elsewhere it opens a menu of share links plus "Copy link".
// Pass `url`, or `getUrl` (async) when the link has to be created first, like a shared plan list.
export function ShareButton({ title, text, url, getUrl, compact = false, label = 'Share' }) {
  const [open, setOpen] = useState(false);
  const [resolvedUrl, setResolvedUrl] = useState(url ?? null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const wrapper = useRef(null);
  const menuId = useId();

  useEffect(() => setResolvedUrl(url ?? null), [url]);

  // Close on a click outside or Escape.
  useEffect(() => {
    if (!open) return undefined;
    const onClick = (event) => {
      if (!wrapper.current?.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const ensureUrl = async () => {
    if (resolvedUrl) return resolvedUrl;
    setBusy(true);
    try {
      const created = await getUrl();
      setResolvedUrl(created);
      return created;
    } finally {
      setBusy(false);
    }
  };

  const nativeShare = async (shareUrl) => {
    try {
      await navigator.share({ title, text, url: shareUrl });
    } catch (error) {
      if (error.name !== 'AbortError') setNote('Sharing was not completed.');
    }
  };

  const handleClick = async (event) => {
    event.preventDefault(); // the button can sit inside a card's link area
    setNote('');
    if (open) {
      setOpen(false);
      return;
    }
    let shareUrl;
    try {
      shareUrl = await ensureUrl();
    } catch (error) {
      setNote(error.message);
      setOpen(true);
      return;
    }
    if (prefersNativeShare()) {
      await nativeShare(shareUrl);
      return;
    }
    setOpen(true);
  };

  const handleCopy = async () => {
    const ok = await copyText(resolvedUrl);
    setNote(ok ? 'Link copied' : 'Could not copy. Select the link and copy it yourself.');
  };

  return (
    <div className={`share${compact ? ' share-compact' : ''}`} ref={wrapper}>
      <button
        type="button"
        className="button share-button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={compact ? `Share ${title}` : undefined}
        onClick={handleClick}
        disabled={busy}
      >
        {busy ? 'Preparing…' : compact ? 'Share' : label}
      </button>
      {open && (
        <div className="share-menu" id={menuId} role="menu">
          {resolvedUrl && (
            <>
              {typeof navigator.share === 'function' && (
                <button type="button" role="menuitem" className="share-item" onClick={() => nativeShare(resolvedUrl)}>
                  Share via…
                </button>
              )}
              {shareTargets({ url: resolvedUrl, text, title }).map((target) => (
                <a
                  key={target.id}
                  role="menuitem"
                  className="share-item"
                  href={target.href}
                  target={target.id === 'email' ? undefined : '_blank'}
                  rel="noreferrer"
                  onClick={() => setOpen(false)}
                >
                  {target.label}
                </a>
              ))}
              <button type="button" role="menuitem" className="share-item" onClick={handleCopy}>
                Copy link
              </button>
            </>
          )}
          {note && (
            <p className="share-note" role="status">
              {note}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

import { isShortsUrl, youtubeHomeUrl } from "./shorts";

const shortsAnchorSelector = [
  'a[href^="/shorts"]',
  'a[href*="/shorts/"]',
  'a[href*="/shorts?"]',
  'a[href$="/shorts"]',
  'a[href*="youtube.com/shorts"]',
].join(",");

const shortsContainerSelector = [
  "ytd-rich-shelf-renderer",
  "ytd-reel-shelf-renderer",
  "ytd-guide-entry-renderer",
  "ytd-mini-guide-entry-renderer",
  "ytd-grid-video-renderer",
  "ytd-video-renderer",
  "ytd-compact-video-renderer",
  "ytm-pivot-bar-item-renderer",
].join(",");

let pruneScheduled = false;

function redirectIfShortsRoute(): boolean {
  if (!isShortsUrl(globalThis.location.href)) {
    return false;
  }

  globalThis.location.replace(youtubeHomeUrl(globalThis.location.origin));
  return true;
}

function blockNavigationTarget(url?: string | URL | null): boolean {
  if (url === null || url === undefined) {
    return false;
  }

  if (!isShortsUrl(url.toString(), globalThis.location.href)) {
    return false;
  }

  globalThis.location.assign(youtubeHomeUrl(globalThis.location.origin));
  return true;
}

function installHistoryGuards(): void {
  const originalPushState = globalThis.history.pushState.bind(globalThis.history);
  const originalReplaceState = globalThis.history.replaceState.bind(globalThis.history);

  globalThis.history.pushState = ((data, unused, url) => {
    if (blockNavigationTarget(url)) {
      return;
    }

    originalPushState(data, unused, url);
    redirectIfShortsRoute();
  }) as typeof globalThis.history.pushState;

  globalThis.history.replaceState = ((data, unused, url) => {
    if (blockNavigationTarget(url)) {
      return;
    }

    originalReplaceState(data, unused, url);
    redirectIfShortsRoute();
  }) as typeof globalThis.history.replaceState;
}

function pruneShortsLinks(root: Document | Element): void {
  for (const anchor of root.querySelectorAll<HTMLAnchorElement>(shortsAnchorSelector)) {
    const container = anchor.closest<HTMLElement>(shortsContainerSelector);
    (container ?? anchor).remove();
  }
}

function schedulePrune(): void {
  if (pruneScheduled) {
    return;
  }

  pruneScheduled = true;
  globalThis.requestAnimationFrame(() => {
    pruneScheduled = false;
    pruneShortsLinks(document);
  });
}

function startPruning(): void {
  pruneShortsLinks(document);

  const observer = new MutationObserver((mutations) => {
    if (mutations.some((mutation) => mutation.addedNodes.length > 0)) {
      schedulePrune();
    }
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
}

function main(): void {
  if (redirectIfShortsRoute()) {
    return;
  }

  installHistoryGuards();

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startPruning, {
      once: true,
    });
  } else {
    startPruning();
  }

  globalThis.addEventListener("popstate", () => {
    if (!redirectIfShortsRoute()) {
      schedulePrune();
    }
  });

  document.addEventListener(
    "yt-navigate-finish",
    () => {
      if (!redirectIfShortsRoute()) {
        schedulePrune();
      }
    },
    true,
  );
}

main();

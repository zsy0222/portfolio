// The September Next export stores its page segments as public text files.
// On Vercel the RSC transport headers select the current site's server instead.
(() => {
  const fetchOriginal = window.fetch.bind(window);
  window.fetch = (input, options) => {
    const req = input instanceof Request ? input : null;
    const method = (options?.method || req?.method || 'GET').toUpperCase();
    const url = new URL(req?.url || input, document.baseURI);
    if (method !== 'GET' || url.origin !== location.origin ||
        !/^\/versions\/classic\/(?:[^/]+\/)*(?:__next\.[^/]+|index)\.txt$/.test(url.pathname))
      return fetchOriginal(input, options);
    const headers = new Headers(options?.headers || req?.headers);
    for (const key of Array.from(headers.keys()))
      if (key === 'rsc' || key === 'next-url' || key.startsWith('next-router-')) headers.delete(key);
    return fetchOriginal(input, {...options, headers});
  };
})();

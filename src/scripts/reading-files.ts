// An open tab may outlive a deployment. Retry the stable URL only for a retired version.
export async function readingFile(path: string, signal = AbortSignal.timeout(10000)) {
  const version = document.body.dataset.readings;
  if (version) {
    const response = await fetch('/reading-data/' + version + path, { signal });
    if (response.status !== 404) return response;
  }
  return fetch(path === '/quick.json' ? '/deck.json' : path, { signal });
}

import api from '../config/api';

const partSize = 8 * 1024 * 1024;

export async function uploadFile(file, user, folder, progress, signal) {
  if (file.size <= partSize) {
    const body = new FormData();
    body.append('file', file);
    return (await api.post('/files/upload', body, {
      signal, headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: e => e.total && progress(Math.round(100 * e.loaded / e.total))
    })).data.fileId;
  }

  // Verify the selected contents before reusing a saved upload, with bounded memory.
  const hashes = [];
  for (let offset = 0; offset < file.size; offset += partSize) {
    signal.throwIfAborted();
    const bytes = await file.slice(offset, offset + partSize).arrayBuffer();
    hashes.push(...new Uint8Array(await window.crypto.subtle.digest('SHA-256', bytes)));
  }
  const key = JSON.stringify(['upload', user, folder, file.name, hashes]);
  const saved = localStorage.getItem(key);
  let state;
  if (saved) {
    try {
      state = (await api.get('/files/upload/' + saved + '/progress', { signal })).data;
    } catch (err) {
      if (err.response?.status !== 404) throw err;
    }
  }
  if (!state) {
    state = (await api.post('/files/upload/start', {
      fileName: file.name, totalSize: file.size
    }, { signal })).data;
    localStorage.setItem(key, state.uploadId);
  }
  const { chunkSize, uploadId } = state;
  while (!state.fileId) {
    const start = state.nextIndex * chunkSize;
    progress(Math.floor(start * 100 / file.size));
    state = (await api.put('/files/upload/' + uploadId + '/' + state.nextIndex,
      file.slice(start, start + chunkSize), {
        signal, headers: { 'Content-Type': 'application/octet-stream' }
      })).data;
  }
  localStorage.removeItem(key);
  progress(100);
  return state.fileId;
}

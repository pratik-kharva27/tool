import { SharedFolders, FolderReaders, ManageFile } from '../components/Library';
import { uploadFile } from '../services/upload';
import { useAuthStore } from '../store/authStore';
import React, { useState, useEffect, useRef } from 'react';
import api from '../config/api';
import { Upload, Download, Trash2, File, FileText, Image, Film, FolderOpen, Search } from 'lucide-react';

const FILE_ICONS = {
  'image/': Image,
  'video/': Film,
  'text/': FileText,
  default: File,
};

function getFileIcon(mimeType) {
  if (!mimeType) return File;
  for (const [prefix, icon] of Object.entries(FILE_ICONS)) {
    if (prefix !== 'default' && mimeType.startsWith(prefix)) return icon;
  }
  return File;
}

function formatSize(bytes) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  let size = bytes;
  while (size >= 1024 && i < units.length - 1) { size /= 1024; i++; }
  return `${size.toFixed(1)} ${units[i]}`;
}

export default function FileManager() {
  const [managed,manage]=useState('');
  const [shared,showShared]=useState(false);
  const [folders, setFolders] = useState([]);
  const [view, setView] = useState('');
  const [folderName, setFolderName] = useState('');
  const bin = view === 'bin';
  const [usage, setUsage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [search, setSearch] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const locationRef = useRef(view);
  locationRef.current = view;
  const userId = useAuthStore(state => state.user?.id);
  const transfer = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    manage('');
    setPreview(null);
    fetchFiles();
  }, [view]);

  const fetchFiles = async () => {
    try {
      const location = locationRef.current;
      const { data } = await api.get('/files', { params: location === 'bin' ? { bin: true } : { folder: location || undefined } });
      if (locationRef.current !== location) return;
      setFolders(data.folders);
      setFiles(data.files);
      setUsage(data.usage);
    } catch (err) {
      setError('Could not load your files. Refresh to try again.');
    }
  };

  const handleUpload = async (fileList) => {
    if (transfer.current || bin || !fileList || fileList.length === 0) return;

    const MAX_SIZE = 500 * 1024 * 1024; // 500MB
    for (const file of fileList) {
      if (file.size > MAX_SIZE) {
        alert(`File "${file.name}" exceeds the 500MB limit.`);
        return;
      }
    }

    setError('');
    setUploading(true);

    for (const file of fileList) {
      const controller = new AbortController();
      transfer.current = controller;
      setUploadProgress(0);
      try {
        const id = await uploadFile(file, userId, view, setUploadProgress, controller.signal);
        if (view) {
          try {
            await api.patch('/files/' + id + '/folder', { folderId: view });
          } catch {
            setError('Uploaded to All files. Move the file to your folder to finish.');
          }
        }
      } catch (err) {
        const reason = controller.signal.aborted ? 'Upload stopped.' :
          err.response?.data?.error || 'Upload interrupted.';
        setError(reason + ' Select the same file again to retry. Large files resume from the last saved part.');
        break;
      }
    }
    transfer.current = null;
    setUploading(false);
    setUploadProgress(0);
    fetchFiles();
  };

  const handleDownload = async (fileId, fileName) => {
    try {
      const response = await api.get(`/files/${fileId}/download`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError('Could not download this file. Please try again.');
    }
  };

  const handleDelete = async (fileId) => {
    if (!window.confirm(bin ? 'Permanently delete this file? This cannot be undone.' : 'Move this file to the recycle bin?')) return;
    try {
      await api.delete(`/files/${fileId}`, { params: { permanent: bin } });
      setPreview(null);
      await fetchFiles();
    } catch (err) {
      setError('Could not delete this file. Check your permissions.');
    }
  };

  async function change(request) {
    setError('');
    try {
      await request();
      setPreview(null);
      setFolderName('');
      await fetchFiles();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update your files. Please try again.');
    }
  }

  async function showPreview(file) {
    setError('');
    try {
      const { data } = await api.get('/files/' + file.id + '/download', {
        responseType: 'text', transformResponse: [text => text],
      });
      setPreview({ name: file.original_name, text: data });
    } catch {
      setError('Preview unavailable. Try downloading the file.');
    }
  }

  const filteredFiles = files.filter((f) =>
    f.original_name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Files</h1>
        <button
          disabled={bin || uploading}
          onClick={() => fileInputRef.current?.click()}
          className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg flex items-center gap-2 transition-colors"
        >
          <Upload className="w-4 h-4" /> Upload
        </button>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => { handleUpload(Array.from(e.target.files)); e.target.value = ""; }}
        />
      </div>

      <div className="flex flex-wrap items-center gap-3 text-sm">
        <select className="rounded-lg bg-dark-700 p-2" aria-label="File location" value={view} onChange={e => { setView(e.target.value); setSearch(''); }}>
          <option value="">All files</option>
          {folders.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
          <option value="bin">Recycle bin</option>
        </select>
        {view && !bin && <button onClick={() => {
          if (window.confirm('Remove this folder? Its files will stay in All files.')) {
            change(async () => { await api.delete('/files/folders/' + view); setView(''); });
          }
        }}>Remove folder</button>}
        {!bin && <form className="flex gap-2" onSubmit={e => {
          e.preventDefault();
          change(() => api.post('/files/folders', { name: folderName }));
        }}>
          <input className="w-40 rounded-lg bg-dark-700 p-2" placeholder="Folder name" maxLength={100} required value={folderName} onChange={e => setFolderName(e.target.value)} />
          <button disabled={!folderName.trim()}>Create folder</button>
        </form>}
      </div>
      <button className="text-primary-400" onClick={()=>showShared(!shared)}>{shared?'Hide shared folders':'Shared with me'}</button>
      {shared && <SharedFolders />}
      {view && !bin && <FolderReaders key={view} id={view} />}
      {!bin && files.filter(f=>f.id===managed).map(file=><ManageFile key={file.id} file={file} close={()=>manage('')} refresh={async()=>{setPreview(null);await fetchFiles();}} />)}
      {bin && <p className="text-sm">Files here still use space until permanently deleted.</p>}
      {error && <p role="alert" className="text-red-400">{error}</p>}
      {usage && <p className="text-sm text-dark-300">{usage.count} {usage.count === 1 ? 'file' : 'files'} &middot; {formatSize(usage.bytes)} used</p>}
      {preview && <section className="rounded-xl bg-dark-800 p-4">
        <div className="flex justify-between gap-3">
          <h2 className="break-all">{preview.name}</h2>
          <button onClick={() => setPreview(null)}>Close preview</button>
        </div>
        <pre className="mt-4 max-h-64 overflow-auto whitespace-pre-wrap break-words text-sm">{preview.text || 'This file is empty.'}</pre>
      </section>}

      {/* Upload progress */}
      {uploading && (
        <div className="bg-dark-800 rounded-xl border border-dark-700 p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-dark-300">Uploading...</span><button onClick={() => transfer.current?.abort()}>Stop upload</button>
            <span className="text-sm text-primary-400">{uploadProgress}%</span>
          </div>
          <div className="w-full h-2 bg-dark-700 rounded-full overflow-hidden">
            <div className="h-full bg-primary-500 rounded-full transition-all" style={{ width: `${uploadProgress}%` }} />
          </div>
        </div>
      )}

      {/* Drop zone */}
      {!bin && <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); handleUpload(e.dataTransfer.files); }}
        className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
          dragOver ? 'border-primary-500 bg-primary-500/5' : 'border-dark-600'
        }`}
      >
        <FolderOpen className="w-10 h-10 text-dark-400 mx-auto mb-3" />
        <p className="text-dark-300">Drag & drop files here, or click Upload</p>
        <p className="text-dark-500 text-sm mt-1">Max 500MB per file</p>
      </div>}

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search files..."
          className="w-full pl-10 pr-4 py-2 bg-dark-800 border border-dark-700 rounded-lg text-sm text-dark-200 focus:outline-none focus:border-primary-500"
        />
      </div>

      {/* File list */}
      <div className="bg-dark-800 rounded-xl border border-dark-700 overflow-x-auto">
        {filteredFiles.length === 0 ? (
          <div className="p-8 text-center text-dark-400">{search ? 'No matching files.' : 'Your files will appear here.'}</div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-dark-700">
                <th className="text-left px-4 py-3 text-xs font-medium text-dark-400 uppercase">Name</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-dark-400 uppercase">Size</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-dark-400 uppercase">Date</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-dark-400 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredFiles.map((file) => {
                const Icon = getFileIcon(file.mime_type);
                return (
                  <tr key={file.id} className="border-b border-dark-700/50 hover:bg-dark-700/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Icon className="w-5 h-5 text-dark-400" />
                        <span className="text-sm text-dark-200">{file.original_name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-dark-400">{formatSize(file.size_bytes)}</td>
                    <td className="px-4 py-3 text-sm text-dark-400">{new Date(file.created_at).toLocaleDateString()}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        {bin ? <button onClick={() => change(() => api.post('/files/' + file.id + '/restore'))}>Restore</button> : <>
                        <button className="text-xs text-primary-400" onClick={()=>manage(file.id)}>Links and versions</button>
                        {folders.length > 0 && <select className="max-w-32 bg-dark-700 p-1 text-sm" aria-label="Move to folder" value={file.folder_id || ''}
                          onChange={e => change(() => api.patch('/files/' + file.id + '/folder', { folderId: e.target.value }))}>
                          <option value="">No folder</option>
                          {folders.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                        </select>}
                        {file.size_bytes <= 262144 && /^(text\/|application\/json)/.test(file.mime_type || '') &&
                          <button onClick={() => showPreview(file)} className="text-xs text-primary-400">Preview</button>}
                        <button aria-label="Download" onClick={() => handleDownload(file.id, file.original_name)} className="p-1.5 text-dark-400 hover:text-primary-400 rounded">
                          <Download className="w-4 h-4" />
                        </button>
                        </>}
                        <button aria-label={bin ? 'Delete permanently' : 'Move to recycle bin'} onClick={() => handleDelete(file.id)} className="p-1.5 text-dark-400 hover:text-red-400 rounded">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

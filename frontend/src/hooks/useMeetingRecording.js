import { useEffect, useRef, useState } from 'react';
import api from '../config/api';

import { uploadFile } from '../services/upload';
import { useAuthStore } from '../store/authStore';
export function useMeetingRecording(meetingId, socket) {
  const [archive,setArchive] = useState(false);
  const owner=useAuthStore(s=>s.user?.id);
  const current = useRef(null);
  const [phase, setPhase] = useState('idle');
  const [notice, setNotice] = useState('');
  const [announced, setAnnounced] = useState(false);

  useEffect(() => {
    const update = ({ active }) => setAnnounced(active);
    const stop = () => current.current?.stop();
    socket?.on('meeting:recording', update);
    socket?.on('disconnect', stop);
    return () => {
      socket?.off('meeting:recording', update);
      socket?.off('disconnect', stop);
      stop();
    };
  }, [socket, meetingId]);

  async function toggle() {
    if (phase === 'saving') return;
    if (current.current) return current.current.stop();
    if (!socket?.connected || !window.MediaRecorder || !navigator.mediaDevices?.getDisplayMedia) {
      setNotice('Recording requires a connected meeting and browser capture support.');
      return;
    }
    if (!window.confirm('Get permission from everyone first. Select this meeting tab and enable tab audio. Your microphone is excluded. The recording downloads locally when stopped or at 200 MB.')) return;

    if (archive && !window.confirm('Has everyone agreed to saving this recording in your account on the server?')) return;
    const endpoint = '/meetings/' + meetingId + '/recording';
    let stream, recorder, recordingId, cancelled = false, failed = false, bytes = 0;
    const chunks = [];
    const job = {
      stop() {
        cancelled = true;
        if (recorder?.state === 'recording') recorder.stop();
        stream?.getTracks().forEach(track => track.stop());
      },
    };
    current.current = job;
    setPhase('starting');
    setNotice('');
    async function finish() {
      job.stop();
      if (current.current !== job) return;
      current.current = null;
      setPhase('idle');
      let saved = false, file;
      if (!failed && bytes) {
        try {
          const type = recorder.mimeType || chunks[0].type;
          const link = document.createElement('a');
          link.href = URL.createObjectURL(new Blob(chunks, { type }));
          link.download = 'meeting-' + recordingId + (type.includes('mp4') ? '.mp4' : '.webm');
          link.click();
          if (archive) file = new File(chunks,link.download,{type});
          setTimeout(() => URL.revokeObjectURL(link.href), 60000);
          saved = true;
        } catch { setNotice('Could not download the recording.'); }
      }
      if (recordingId) {
        setNotice(saved ? 'Recording download requested.' : 'No recording was saved.');
        try {
          await api.post(endpoint, { action: saved ? 'stop' : 'fail', recordingId, bytes });
        } catch { setNotice('Could not sync recording status. Check your downloads.'); return; }
        if (file && saved && owner === useAuthStore.getState().user?.id) {
          setPhase('saving');
          try {
            await uploadFile(file,owner,'',progress=>setNotice('Saving recording '+progress+'%'),new AbortController().signal);
            setNotice('Saved to your recording library.');
          } catch {setNotice('Server copy failed. Upload the downloaded file in Files with its original name to retry.');}
          finally {setPhase('idle');}
        }
      }
    }
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      if (cancelled) return finish();
      const video = stream.getVideoTracks()[0];
      if (video.getSettings?.().displaySurface && video.getSettings().displaySurface !== 'browser') {
        setNotice('Choose the meeting tab to record.');
        return finish();
      }
      video.onended = job.stop;
      recorder = new MediaRecorder(stream);
      recordingId = (await api.post(endpoint, { action: 'start' })).data.recordingId;
      if (cancelled || video.readyState === 'ended') return finish();
      recorder.ondataavailable = ({ data }) => {
        if (data.size) chunks.push(data);
        bytes += data.size;
        if (bytes >= 200000000) job.stop();
      };
      recorder.onerror = () => { failed = true; job.stop(); };
      recorder.onstop = finish;
      recorder.start(1000);
      setPhase('recording');
    } catch (error) {
      failed = true;
      setNotice(error.response?.data?.error || 'Recording cancelled or unavailable.');
      await finish();
    }
  }
  return { archive, setArchive, toggle, phase, notice, announced };
}

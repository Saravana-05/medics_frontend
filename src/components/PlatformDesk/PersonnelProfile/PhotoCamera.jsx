import { useEffect, useRef, useState } from "react";
import { Action } from "./controls";

export default function PhotoCamera({ disabled, onCapture, onError, children }) {
  const dialog = useRef(null);
  const video = useRef(null);
  const stream = useRef(null);
  const editCapture = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => () => stream.current?.getTracks().forEach((track) => track.stop()), []);

  const close = () => {
    dialog.current.close();
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    video.current.srcObject = null;
    setReady(false);
  };

  const open = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      onError("Camera access requires a supported browser and a secure connection. You can upload a photo instead.");
      return;
    }
    const currentDialog = dialog.current;
    editCapture.current = onCapture;
    currentDialog.showModal();
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      if (!currentDialog.isConnected || !currentDialog.open) {
        media.getTracks().forEach((track) => track.stop());
        return;
      }
      stream.current = media;
      video.current.srcObject = media;
    } catch {
      if (currentDialog.isConnected && currentDialog.open) {
        close();
        onError("Camera unavailable. Check browser permissions or upload a photo.");
      }
    }
  };

  const capture = () => {
    const camera = video.current;
    if (!camera.videoWidth || !camera.videoHeight) return;
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 640 / Math.max(camera.videoWidth, camera.videoHeight));
    canvas.width = Math.round(camera.videoWidth * scale);
    canvas.height = Math.round(camera.videoHeight * scale);
    canvas.getContext("2d").drawImage(camera, 0, 0, canvas.width, canvas.height);
    editCapture.current(canvas.toDataURL("image/jpeg", 0.85));
    close();
  };

  return (
    <>
      <Action disabled={disabled} onClick={open}>{children}</Action>
      <dialog ref={dialog} aria-label="Camera preview" onCancel={(event) => { event.preventDefault(); close(); }}
        className="m-auto w-[min(92vw,28rem)] rounded bg-white p-3 shadow-xl backdrop:bg-slate-950/40">
        <video ref={video} autoPlay playsInline muted onLoadedData={() => setReady(true)}
          className="aspect-video w-full rounded bg-slate-900 object-contain" />
        <div className="mt-2 flex justify-end gap-2">
          <Action onClick={close}>Cancel</Action>
          <Action disabled={!ready} onClick={capture} primary>Capture photo</Action>
        </div>
      </dialog>
    </>
  );
}

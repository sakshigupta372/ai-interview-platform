"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import Image from "next/image";
import { Video, VideoOff, Mic, MicOff } from "lucide-react";
import { loadCoach, sampleCoach, cameraWarning } from "@/lib/cameraCoach";

const PHOTO = "/landing/jojo.png";
const CAMERA_PREF = "nexus_camera";

/**
 * Video-call tiles for the interview room: the interviewer's photo beside the
 * candidate's own camera. The photo is a still image (it glows
 * while she speaks), so nothing can lag behind the voice.
 * The camera starts with the interview unless the candidate turned it off, and
 * is torn down when the panel unmounts. Video never leaves the browser.
 */
export default function VideoCallPanel({ interviewer, isSpeaking, isListening, thinking, label = "You", onCameraSample }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const requestRef = useRef(0); // bumped to cancel a camera request still in flight
  const onSampleRef = useRef(onCameraSample);
  const [cameraOn, setCameraOn] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");
  const [coach, setCoach] = useState(null);

  useEffect(() => { onSampleRef.current = onCameraSample; });

  const stopCamera = useCallback(() => {
    requestRef.current += 1;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const startCamera = useCallback(async () => {
    const request = ++requestRef.current;
    setError("");
    setStarting(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      // The interview ended while the browser was still asking for permission.
      if (request !== requestRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        try { await videoRef.current.play(); } catch {}
      }
      setCameraOn(true);
    } catch {
      if (request !== requestRef.current) return;
      setError("Allow camera access, then try again.");
      setCameraOn(false);
    } finally {
      setStarting(false);
    }
  }, []);

  const remember = (value) => {
    try { localStorage.setItem(CAMERA_PREF, value); } catch {}
  };
  const turnOn = () => {
    remember("on");
    startCamera();
  };
  const turnOff = () => {
    remember("off");
    stopCamera();
    setCameraOn(false);
  };

  // Start with the interview; tear down when it ends or the page is left.
  useEffect(() => {
    let wanted = true;
    try { wanted = localStorage.getItem(CAMERA_PREF) !== "off"; } catch {}
    if (wanted) startCamera();
    return () => stopCamera();
  }, [startCamera, stopCamera]);

  useEffect(() => {
    if (!cameraOn) { setCoach(null); return; }
    let stop = false;
    let busy = false;
    const tick = async () => {
      const video = videoRef.current;
      if (stop || busy || !video) return;
      busy = true;
      try {
        const engine = await loadCoach();
        if (stop) return;
        const next = await sampleCoach(engine, video, performance.now());
        if (!stop && next.ready) {
          setCoach(next);
          onSampleRef.current?.(next);
        }
      } catch {
        if (!stop) setCoach(null);
      } finally {
        busy = false;
      }
    };
    const timer = window.setInterval(tick, 1400);
    tick();
    return () => { stop = true; window.clearInterval(timer); };
  }, [cameraOn]);

  const status = isSpeaking ? "Speaking…" : thinking ? "Thinking…" : isListening ? "Listening to you" : "Waiting for your answer";
  const warning = coach ? cameraWarning(coach) : "";

  return (
    <div className="rm-tiles">
      <div className={isSpeaking ? "rm-stage speaking" : "rm-stage"}>
        {/* A blurred copy fills the sides, so her face is never cropped. */}
        <Image src={PHOTO} alt="" fill sizes="400px" className="rm-backdrop" aria-hidden="true" />
        <Image src={PHOTO} alt={`${interviewer}, an AI interviewer`} fill preload sizes="(max-width: 960px) 100vw, 900px" className="rm-photo" />

        <div className="rm-name">
          <b>{interviewer} · AI</b>
          <span aria-live="polite">
            {isSpeaking && <i className="rm-wave" aria-hidden="true"><u /><u /><u /><u /></i>}
            {status}
          </span>
        </div>
      </div>

      <div className={isListening ? "rm-self listening" : "rm-self"}>
        <video ref={videoRef} autoPlay playsInline muted style={{ display: cameraOn ? "block" : "none" }} />
        {!cameraOn && (
          <div className="rm-self-off">
            <div className="rm-self-initial" aria-hidden="true">{(label || "You").trim().charAt(0).toUpperCase()}</div>
            <button type="button" onClick={turnOn} disabled={starting}>
              <Video size={13} /> {starting ? "Starting…" : "Turn on camera"}
            </button>
            {error && <small>{error}</small>}
          </div>
        )}
        {cameraOn && (
          <button type="button" className="rm-cam-off" onClick={turnOff} aria-label="Turn off camera" title="Turn off camera">
            <VideoOff size={14} />
          </button>
        )}
        {cameraOn && coach && (
          <div className={warning ? "rm-coach" : "rm-coach ok"} role="status">{warning || "Looking good"}</div>
        )}
        <span className="rm-self-name">
          {isListening ? <Mic size={11} /> : <MicOff size={11} />} {label}
        </span>
      </div>
    </div>
  );
}

"use client";
import { useEffect, useState } from "react";

// Two pre-rendered loops of the interviewer. Both keep playing and we cross-fade
// between them, so switching never waits for a video to load. The mouth movement
// is not synced to the words.
const IDLE = "/avatar/idle.mp4";
const TALKING = "/avatar/talking.mp4";

const layer = {
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%",
  objectFit: "cover",
};

/** Shows `fallback` if the videos can't be loaded. */
export default function VideoAvatar({ isSpeaking, name, fallback }) {
  const [talking, setTalking] = useState(false);
  const [failed, setFailed] = useState(false);

  // The voice plays sentence by sentence, so wait a moment before going idle to
  // avoid flickering in the gaps.
  useEffect(() => {
    const timer = setTimeout(() => setTalking(isSpeaking), isSpeaking ? 0 : 500);
    return () => clearTimeout(timer);
  }, [isSpeaking]);

  if (failed) return fallback;

  const video = (src, visible) => (
    <video
      src={src}
      poster="/avatar/poster.png"
      autoPlay
      loop
      muted
      playsInline
      preload="auto"
      aria-hidden="true"
      onError={() => setFailed(true)}
      style={{ ...layer, opacity: visible ? 1 : 0, transition: "opacity 0.25s" }}
    />
  );

  return (
    <div style={layer} role="img" aria-label={`${name || "AI interviewer"} (AI-generated video)`}>
      {video(IDLE, !talking)}
      {video(TALKING, talking)}
    </div>
  );
}

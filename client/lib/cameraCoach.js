"use client";

const VISION_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.17/+esm";
const WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.17/wasm";
const FACE_MODEL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const POSE_MODEL = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

let pending = null;

async function createLandmarkers(vision, files, delegate) {
  const face = await vision.FaceLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: FACE_MODEL, delegate },
    runningMode: "VIDEO",
    numFaces: 2, // two, so we can tell when someone else is in the frame
  });
  const pose = await vision.PoseLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: POSE_MODEL, delegate },
    runningMode: "VIDEO",
    numPoses: 1,
  });
  return { face, pose, mode: "landmark" };
}

async function load() {
  try {
    const vision = await import(/* webpackIgnore: true */ VISION_URL);
    const files = await vision.FilesetResolver.forVisionTasks(WASM);
    try {
      return await createLandmarkers(vision, files, "GPU");
    } catch {
      return await createLandmarkers(vision, files, "CPU");
    }
  } catch {
    if (typeof window !== "undefined" && window.FaceDetector) {
      return { detector: new window.FaceDetector({ fastMode: true, maxDetectedFaces: 2 }), mode: "box" };
    }
    return { mode: "none" };
  }
}

export function loadCoach() {
  if (!pending) pending = load();
  return pending;
}

function lookingAtCamera(lm) {
  const iris = lm[468];
  const outer = lm[33];
  const inner = lm[133];
  const nose = lm[1];
  if (!iris || !outer || !inner) return false;
  const span = inner.x - outer.x || 0.001;
  const ratio = (iris.x - outer.x) / span;
  const eyesCentered = ratio > 0.32 && ratio < 0.68;
  const mid = (outer.x + inner.x) / 2;
  const headStraight = Math.abs((nose?.x ?? mid) - mid) < 0.045;
  return eyesCentered && headStraight;
}

function postureFromPose(lm) {
  const left = lm[11];
  const right = lm[12];
  const nose = lm[0];
  if (!left || !right || (left.visibility ?? 1) < 0.35 || (right.visibility ?? 1) < 0.35) {
    return { ok: false, text: "Shoulders out of frame" };
  }
  if (Math.abs(left.y - right.y) > 0.08) return { ok: false, text: "Level your shoulders" };
  if (nose && Math.min(left.y, right.y) - nose.y < 0.1) return { ok: false, text: "Sit taller" };
  return { ok: true, text: "Upright" };
}

function fromBox(face, video) {
  const box = face.boundingBox || face;
  const vw = video.videoWidth || 1;
  const vh = video.videoHeight || 1;
  const cx = (box.x + box.width / 2) / vw;
  const cy = (box.y + box.height / 2) / vh;
  const size = box.height / vh;
  const eyeOk = Math.abs(cx - 0.5) < 0.14 && Math.abs(cy - 0.4) < 0.18;
  const postureOk = cy < 0.58 && size > 0.2 && size < 0.7;
  return {
    eye: eyeOk ? "On camera" : "Look at the lens",
    posture: postureOk ? "Upright" : cy >= 0.58 ? "Sit taller" : "Move a little back",
    eyeOk,
    postureOk,
    ready: true,
  };
}

// The candidate is the biggest face in the picture.
function biggestFace(faces) {
  const height = (lm) => Math.abs((lm[152]?.y ?? 0) - (lm[10]?.y ?? 0));
  return faces.reduce((best, lm) => (height(lm) > height(best) ? lm : best), faces[0]);
}

export async function sampleCoach(engine, video, now) {
  if (!engine || engine.mode === "none" || video.readyState < 2) {
    return { eye: "Starting", posture: "Starting", eyeOk: false, postureOk: false, ready: false };
  }
  if (engine.mode === "box") {
    const faces = await engine.detector.detect(video);
    if (!faces?.length) return { eye: "No face", posture: "No face", eyeOk: false, postureOk: false, faces: 0, ready: true };
    const area = (f) => (f.boundingBox?.width || 0) * (f.boundingBox?.height || 0);
    const main = faces.reduce((best, f) => (area(f) > area(best) ? f : best), faces[0]);
    return { ...fromBox(main, video), faces: faces.length };
  }
  const faceRes = engine.face.detectForVideo(video, now);
  const poseRes = engine.pose.detectForVideo(video, now + 1);
  const found = faceRes?.faceLandmarks || [];
  const face = found.length ? biggestFace(found) : null;
  const pose = poseRes?.landmarks?.[0];
  if (!face) {
    return { eye: "No face", posture: pose ? postureFromPose(pose).text : "No face", eyeOk: false, postureOk: false, faces: 0, ready: true };
  }
  const eyeOk = lookingAtCamera(face);
  const post = pose ? postureFromPose(pose) : { ok: face[1].y < 0.7, text: face[1].y < 0.7 ? "Upright" : "Sit taller" };
  return { eye: eyeOk ? "On camera" : "Look at the lens", posture: post.text, eyeOk, postureOk: post.ok, faces: found.length, ready: true };
}

/** The one thing to tell the candidate right now, or "" when all is well. */
export function cameraWarning(sample) {
  if (sample.faces === 0) return "I can't see you";
  if (sample.faces > 1) return "Someone else is in the frame";
  if (!sample.eyeOk) return "Look at the camera";
  if (!sample.postureOk) return sample.posture === "Upright" ? "Sit straight" : sample.posture;
  return "";
}

export function addCameraSample(stats, sample) {
  return {
    total: stats.total + 1,
    eye: stats.eye + (sample.eyeOk ? 1 : 0),
    posture: stats.posture + (sample.postureOk ? 1 : 0),
    others: stats.others + (sample.faces > 1 ? 1 : 0),
  };
}

/** Percentages for the report; null if the camera was on too briefly to judge. */
export function cameraResult(stats) {
  if (!stats || stats.total < 10) return null;
  const percent = (n) => Math.round((n / stats.total) * 100);
  return { eyeContact: percent(stats.eye), posture: percent(stats.posture), someoneElse: stats.others >= 3 };
}

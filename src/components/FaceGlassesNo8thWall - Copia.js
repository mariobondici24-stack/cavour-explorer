// src/components/FaceGlassesNo8thWall.jsx
import React, { useRef, useEffect, useState } from 'react';
import ARPreviewModal from './ARPreviewModal';
import './ARPreviewModal.css';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { FaceMesh } from '@mediapipe/face_mesh';
import { Camera } from '@mediapipe/camera_utils';

const GLASSES_MODEL_URL = '/models/glasses.glb';

function Glasses({ worldLandmarks }) {
  const groupRef = useRef();
  const { scene: model, nodes, materials } = useGLTF(GLASSES_MODEL_URL);
  const { camera } = useThree();
  const originalWidth = useRef(1);

  // Normalizza e misura appena caricato
  useEffect(() => {
    if (!model) return;
    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3(); box.getSize(size);
    const s = 1 / Math.max(size.x, size.y, size.z);
    model.scale.setScalar(s);

    const box2 = new THREE.Box3().setFromObject(model);
    const size2 = new THREE.Vector3(); box2.getSize(size2);
    originalWidth.current = size2.x;
    
    console.log('GLB caricato, width:', originalWidth.current);
  }, [model]);

  useFrame(() => {
    if (!model || !worldLandmarks) return;

    const L = worldLandmarks[33];
    const R = worldLandmarks[263];
    const N = worldLandmarks[1];

    // Posizione: punta del naso
    groupRef.current.position.set(N.x, -N.y, -N.z);

    // Scala basata sulla distanza 3D tra occhi
    const dx = R.x - L.x, dy = R.y - L.y, dz = R.z - L.z;
    const eyeDist = Math.hypot(dx, dy, dz);
    groupRef.current.scale.setScalar(eyeDist / originalWidth.current);

    // Yaw attorno a Y
    const yaw = Math.atan2(dx, dz);
    groupRef.current.rotation.set(0, yaw, 0);
  });

  return model ? <primitive ref={groupRef} object={model} /> : null;
}

export default function FaceGlassesNo8thWall() {
  const containerRef        = useRef();
  const videoRef            = useRef();
  const glRef               = useRef();
  const [worldLandmarks, setWorldLandmarks] = useState(null);
  const [snapshotUrl, setSnapshotUrl]       = useState(null);

  // Fullscreen container
  useEffect(() => {
    Object.assign(containerRef.current.style, {
      position: 'fixed', top: 0, left: 0,
      width: '100vw', height: '100vh',
      zIndex: 9999, overflow: 'hidden', background: '#000'
    });
  }, []);

  // Avvia camera + FaceMesh
  useEffect(() => {
    navigator.mediaDevices.getUserMedia({ video: true })
      .then(stream => {
        const vid = videoRef.current;
        vid.srcObject = stream;
        vid.play();

        const fm = new FaceMesh({
          locateFile: file => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`
        });
        fm.setOptions({
          maxNumFaces: 1,
          refineLandmarks: true,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5
        });
        fm.onResults(res => {
          if (res.multiFaceWorldLandmarks?.[0]) {
            setWorldLandmarks(res.multiFaceWorldLandmarks[0]);
          }
        });

        vid.onloadedmetadata = () => {
          new Camera(vid, {
            onFrame: async () => await fm.send({ image: vid }),
            width: vid.videoWidth,
            height: vid.videoHeight
          }).start();
        };
      })
      .catch(console.error);
  }, []);

  // Cattura snapshot
  const handleCapture = () => {
    console.log('handleCapture');
    const vid = videoRef.current;
    const gl  = glRef.current;
    if (!vid || !gl) {
      console.warn('Nessun video o WebGL context');
      return;
    }

    const vw = vid.videoWidth, vh = vid.videoHeight;
    const c  = document.createElement('canvas');
    c.width = vw; c.height = vh;
    const ctx = c.getContext('2d');

    // Mirror video
    ctx.translate(vw, 0); ctx.scale(-1, 1);
    ctx.drawImage(vid, 0, 0, vw, vh);

    // Draw WebGL canvas
    ctx.drawImage(gl.domElement, 0, 0, vw, vh);

    setSnapshotUrl(c.toDataURL('image/png'));
    console.log('Snapshot URL length:', c.toDataURL().length);
  };

  return (
    <div ref={containerRef}>
      <video
        ref={videoRef}
        style={{
          position:'absolute', top:0, left:0,
          width:'100%', height:'100%',
          objectFit:'cover', transform:'scaleX(-1)'
        }}
        muted playsInline
      />
      {worldLandmarks && (
        <Canvas
          gl={{ alpha:true, antialias:true, preserveDrawingBuffer:true }}
          onCreated={({ gl, scene }) => {
            gl.setClearColor(0,0);
            scene.background = null;
            glRef.current = gl;
          }}
          style={{
            position:'absolute', top:0, left:0,
            width:'100%', height:'100%',
            pointerEvents:'none', transform:'scaleX(-1)'
          }}
          camera={{ position:[0,0,0], fov:60 }}
        >
          <ambientLight intensity={0.6}/>
          <directionalLight position={[0,10,5]} intensity={0.8}/>
          <Glasses worldLandmarks={worldLandmarks}/>
          <OrbitControls enableZoom={false}/>
        </Canvas>
      )}
      <button
        onClick={handleCapture}
        style={{
          position:'absolute', bottom:140, left:'50%',
          transform:'translateX(-50%)',
          padding:'12px 20px',
          fontSize:'1rem',
          background:'#fff', border:'2px solid #333', borderRadius:'8px',
          zIndex:10, cursor:'pointer'
        }}
      >📸</button>
      {snapshotUrl && (
        <ARPreviewModal
          src={snapshotUrl}
          onClose={() => setSnapshotUrl(null)}
          onDownload={() => {
            const a = document.createElement('a');
            a.href = snapshotUrl;
            a.download = 'snapshot.png';
            a.click();
          }}
          onShare={async () => {
            const res = await fetch(snapshotUrl);
            const blob = await res.blob();
            const file = new File([blob], 'snapshot.png', { type: blob.type });
            if (navigator.canShare?.({ files: [file] })) {
              try { await navigator.share({ files: [file], title:'AR' }); return; }
              catch(e){console.error(e);}
            }
            if (navigator.share) {
              try{ await navigator.share({ url:snapshotUrl, title:'AR' }); return; }
              catch(e){console.error(e);}
            }
            window.open(snapshotUrl, '_blank');
          }}
        />
      )}
    </div>
  );
}

useGLTF.preload(GLASSES_MODEL_URL);

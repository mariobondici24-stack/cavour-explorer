// src/components/MindARFaceGlasses.jsx
import React, { useRef, useEffect } from 'react';
import * as THREE from 'three';
import { MindARThree } from 'mind-ar/dist/mindar-face-three.prod.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import './MindARFaceGlasses.css'; // vedremo sotto

export default function MindARFaceGlasses({ onSnapshot }) {
  const containerRef = useRef();
  const rendererRef  = useRef();

  useEffect(() => {
    let engine;
    (async () => {
      engine = new MindARThree({
        container:  containerRef.current,
        uiScanning: false,
        uiLoading:  false,
      });
      const { renderer, scene, camera } = engine;
      rendererRef.current = renderer;

      // luce
      scene.add(new THREE.HemisphereLight(0xffffff, 0x444444));
      const dir = new THREE.DirectionalLight(0xffffff, 0.8);
      dir.position.set(0, 1, 0);
      scene.add(dir);

      // face anchor + modello
      const anchor = engine.addFaceAnchor(0);
      new GLTFLoader().load('/models/glasses.glb', gltf => {
        const model = gltf.scene;
        model.scale.set(0.15, 0.15, 0.15);
        anchor.group.add(model);
      });

      await engine.start();
      renderer.setAnimationLoop(() => renderer.render(scene, camera));
    })();

    return () => engine?.stop();
  }, []);

  const handleSnapshot = () => {
    const canvas = rendererRef.current.domElement;
    const dataURL = canvas.toDataURL('image/png');
    onSnapshot(dataURL);
  };

  return (
    <div className="ar-container" ref={containerRef}>
      <button className="ar-capture-btn" onClick={handleSnapshot}>📸</button>
    </div>
  );
}

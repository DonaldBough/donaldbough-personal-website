import { BlendMode, MaterialBlending, RenderPipeline, Vector3 } from 'three/webgpu';
import { pass, mrt, output, emissive, rtt, uniform, vec4 } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { createVolumetricFog } from './volumetricFog.js';
import { isTouchDevice } from './device.js';

export function createPost(renderer, scene, camera, flashlight, windowLight) {
  const pipeline = new RenderPipeline(renderer);
  const scenePass = pass(scene, camera);
  scenePass.setMRT(mrt({ output, emissive }).setBlendMode('emissive', new BlendMode(MaterialBlending)));

  const sceneColor = scenePass.getTextureNode('output');
  const emissiveNode = scenePass.getTextureNode('emissive');

  // Bloom bright emission without blurring the lit scene color.
  const bloomPass = bloom(emissiveNode, 0.34, 0.49, 0.68);
  const sceneWithBloom = sceneColor.add(bloomPass);
  pipeline.outputNode = sceneWithBloom;

  // RTT renders through an orthographic quad camera, so the fog shader cannot use
  // three's built-in camera uniforms. These are copied from the scene camera each frame.
  const fogCamera = {
    position: uniform(new Vector3()),
    right: uniform(new Vector3(1, 0, 0)),
    up: uniform(new Vector3(0, 1, 0)),
    forward: uniform(new Vector3(0, 0, -1)),
    projectionX: uniform(1),
    projectionY: uniform(1),
  };

  function updateFogCamera() {
    camera.updateMatrixWorld(true);
    fogCamera.position.value.setFromMatrixPosition(camera.matrixWorld);
    fogCamera.right.value.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
    fogCamera.up.value.setFromMatrixColumn(camera.matrixWorld, 1).normalize();
    camera.getWorldDirection(fogCamera.forward.value);
    fogCamera.projectionX.value = camera.projectionMatrix.elements[0];
    fogCamera.projectionY.value = camera.projectionMatrix.elements[5];
  }

  // The flashlight shadow map is created while the scene pass compiles, so attach
  // the volume pass only after that compilation has finished.
  function enableVolumetricFog() {
    const nativeWebGPU = renderer.backend.isWebGPUBackend;
    const fogSteps = nativeWebGPU ? (isTouchDevice ? 30 : 36) : (isTouchDevice ? 28 : 32);
    // Low-resolution fog needs less jitter or the dither becomes visible inside narrow shafts.
    const fogNode = createVolumetricFog(scenePass, flashlight, fogCamera, fogSteps, isTouchDevice ? 0.24 : 0.52, windowLight);
    const fog = rtt(fogNode, null, null, { resolutionScale: isTouchDevice ? 0.36 : 0.5 });
    pipeline.outputNode = vec4(sceneWithBloom.rgb.mul(fog.a).add(fog.rgb), sceneWithBloom.a);
    pipeline.needsUpdate = true;
  }

  return { pipeline, scenePass, enableVolumetricFog, updateFogCamera };
}

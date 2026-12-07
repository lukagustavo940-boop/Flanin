import * as THREE from 'three';

export interface WorldCurveUniforms {
  uCurveX: { value: number };
  uCurveY: { value: number };
}

export function createWorldCurveUniforms(): WorldCurveUniforms {
  return {
    uCurveX: { value: 0.0008 },
    uCurveY: { value: -0.00025 },
  };
}

/**
 * Injects Subway Surfers-style horizon bending into any MeshStandardMaterial / MeshPhysicalMaterial
 * while keeping all PBR lighting, shadows, and environment reflections intact.
 */
export function applyWorldCurve<T extends THREE.Material>(
  material: T,
  uniforms: WorldCurveUniforms,
  keySuffix = 'v1',
): T {
  material.customProgramCacheKey = () => `subway_curve_${keySuffix}`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uCurveX = uniforms.uCurveX;
    shader.uniforms.uCurveY = uniforms.uCurveY;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uCurveX;
        uniform float uCurveY;`,
      )
      .replace(
        '#include <project_vertex>',
        `vec4 mvPosition = vec4( transformed, 1.0 );
        #ifdef USE_BATCHING
          mvPosition = batchingMatrix * mvPosition;
        #endif
        #ifdef USE_INSTANCING
          mvPosition = instanceMatrix * mvPosition;
        #endif
        vec4 cwPos = modelMatrix * mvPosition;
        float cDist = max(0.0, -cwPos.z);
        float cSq = cDist * cDist;
        cwPos.x += cSq * uCurveX;
        cwPos.y += cSq * uCurveY;
        mvPosition = viewMatrix * cwPos;
        gl_Position = projectionMatrix * mvPosition;`,
      );
  };
  return material;
}

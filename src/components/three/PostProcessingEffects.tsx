import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';

export function PostProcessingEffects() {
  return (
    <EffectComposer enableNormalPass={false}>
      <Bloom
        intensity={1.5}
        luminanceThreshold={0.4}
        luminanceSmoothing={0.9}
        mipmapBlur
        radius={0.5}
      />
      <Vignette
        offset={0.3}
        darkness={0.7}
        blendFunction={BlendFunction.NORMAL}
      />
    </EffectComposer>
  );
}

/* Breakwater cinematic post-processing — vendored, no runtime network, no build.
 *
 * Classic script: load after vendor/three.min.js. Exposes globalThis.BWPost.
 *
 *   const post = BWPost.supported(renderer) ? BWPost.create(renderer) : null;
 *   // after every renderer.setSize(...):
 *   post?.setSize();
 *   // every frame, instead of renderer.render(scene, camera):
 *   if (post && post.enabled) post.render(scene, camera, overlay, elapsedSeconds);
 *   else { renderer.render(scene, camera); overlay?.(); }
 *
 * `overlay` is an optional function run after the main scene and before the
 * post passes while the HDR target is still bound (the arena uses it for the
 * first-person viewmodel so both layers share the grade). Do not clear colour
 * in the overlay; clearDepth is fine.
 *
 * The scene is rendered to a linear half-float HDR target, bloom is extracted
 * and blurred at half resolution, and one composite pass applies ACES filmic
 * tone mapping, a subtle warm/cool grade, contrast, saturation, vignette, fine
 * animated grain and the linear→sRGB encode. Scene materials are therefore
 * rendered with renderer.toneMapping suppressed (three does this automatically
 * for render targets) and must not add their own tone mapping/output encode.
 * The pipeline is intentionally invisible to sandbox tests: supports() needs a
 * real WebGL2 renderer with color-buffer-float support, so stubbed renderers
 * get null and callers keep the direct-render path.
 *
 * API:
 *   BWPost.supported(renderer) -> boolean
 *   BWPost.create(renderer, options?) -> {render, setSize, setQuality, enabled,
 *        setOption(name,value), options, dispose, isBWPost}
 *   options: exposure, bloom, threshold, knee, vignette, grain, saturation,
 *            contrast, msaa, bloomScale, enabled
 */
(function (root) {
  'use strict';
  const T = root.THREE;
  if (!T) return;

  const VERT = `
    varying vec2 vUv;
    void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
  `;
  const FRAG_BRIGHT = `
    uniform sampler2D tDiffuse; uniform vec2 texel; uniform float threshold; uniform float knee;
    varying vec2 vUv;
    vec3 tap(vec2 o){ return texture2D(tDiffuse, vUv + o * texel).rgb; }
    void main(){
      vec3 c = (tap(vec2(-0.5,-0.5)) + tap(vec2(0.5,-0.5)) + tap(vec2(-0.5,0.5)) + tap(vec2(0.5,0.5))) * 0.25;
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      float soft = clamp((l - threshold + knee) / max(2.0 * knee, 0.0001), 0.0, 1.0);
      soft = soft * soft * (3.0 - 2.0 * soft);
      gl_FragColor = vec4(c * soft, 1.0);
    }
  `;
  const FRAG_BLUR = `
    uniform sampler2D tDiffuse; uniform vec2 direction;
    varying vec2 vUv;
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb * 0.2270270270;
      c += (texture2D(tDiffuse, vUv + direction * 1.3846153846).rgb + texture2D(tDiffuse, vUv - direction * 1.3846153846).rgb) * 0.3162162162;
      c += (texture2D(tDiffuse, vUv + direction * 3.2307692308).rgb + texture2D(tDiffuse, vUv - direction * 3.2307692308).rgb) * 0.0702702703;
      gl_FragColor = vec4(c, 1.0);
    }
  `;
  const FRAG_COMPOSITE = `
    uniform sampler2D tScene; uniform sampler2D tBloom;
    uniform float time, exposure, bloom, vignette, grain, saturation, contrast;
    varying vec2 vUv;
    vec3 aces(vec3 x){
      // Narkowicz ACES filmic approximation.
      return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
    }
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    vec3 encodeSRGB(vec3 c){
      return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
    }
    void main(){
      vec2 uv = vUv;
      vec3 scene = texture2D(tScene, uv).rgb;
      vec3 glow = texture2D(tBloom, uv).rgb;
      vec3 col = (scene + glow * bloom) * exposure;
      col = aces(col);
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(l), col, saturation);
      col = (col - 0.5) * contrast + 0.5;
      // Subtle sunlit Ribera grade: cool, lifted shadows and warm highlights.
      vec3 cool = vec3(-0.004, 0.003, 0.012);
      vec3 warm = vec3(0.014, 0.006, -0.008);
      col += mix(cool, warm, smoothstep(0.02, 0.85, l));
      vec2 q = uv - 0.5;
      float v = smoothstep(0.28, 0.92, length(q * vec2(1.05, 0.95)) * 1.42);
      col *= 1.0 - vignette * v;
      float n = hash(gl_FragCoord.xy + vec2(time * 43.7, time * 29.3)) - 0.5;
      col += n * grain * (0.35 + 0.65 * (1.0 - l));
      col = clamp(col, 0.0, 1.0);
      gl_FragColor = vec4(encodeSRGB(col), 1.0);
    }
  `;

  function supported(renderer) {
    if (!renderer || !T.WebGLRenderTarget) return false;
    const caps = renderer.capabilities;
    if (!caps || !caps.isWebGL2) return false;
    if (typeof renderer.setRenderTarget !== 'function' || typeof renderer.render !== 'function') return false;
    let floatBuffer = false;
    try {
      floatBuffer = !!(renderer.extensions && renderer.extensions.has &&
        (renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float')));
    } catch (error) { floatBuffer = false; }
    return floatBuffer;
  }

  function create(renderer, input) {
    if (!supported(renderer)) return null;
    const options = Object.assign({
      exposure: 0.95, bloom: 0.30, threshold: 0.95, knee: 0.40,
      vignette: 0.30, grain: 0.016, saturation: 1.055, contrast: 1.035,
      msaa: 2, bloomScale: 0.25, enabled: true
    }, input || {});
    let width = 1, height = 1, enabled = options.enabled !== false;

    function target(w, h, depth) {
      const rt = new T.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), {
        type: T.HalfFloatType, format: T.RGBAFormat,
        minFilter: T.LinearFilter, magFilter: T.LinearFilter,
        depthBuffer: !!depth, stencilBuffer: false
      });
      rt.texture.colorSpace = T.LinearSRGBColorSpace;
      rt.texture.generateMipmaps = false;
      if (depth && options.msaa > 1 && 'samples' in rt) rt.samples = options.msaa;
      return rt;
    }
    let sceneRT, bloomA, bloomB, materials = [], geometry;
    function build() {
      disposeTargets();
      sceneRT = target(width, height, true);
      const bw = Math.max(1, Math.round(width * options.bloomScale));
      const bh = Math.max(1, Math.round(height * options.bloomScale));
      bloomA = target(bw, bh, false);
      bloomB = target(bw, bh, false);
    }
    function disposeTargets() {
      for (const rt of [sceneRT, bloomA, bloomB]) if (rt) rt.dispose();
    }
    function material(fragment, uniforms) {
      const mat = new T.ShaderMaterial({
        vertexShader: VERT, fragmentShader: fragment, uniforms,
        depthTest: false, depthWrite: false, toneMapped: false
      });
      materials.push(mat);
      return mat;
    }
    const bright = material(FRAG_BRIGHT, {
      tDiffuse: { value: null }, texel: { value: new T.Vector2(1, 1) },
      threshold: { value: options.threshold }, knee: { value: options.knee }
    });
    const blur = material(FRAG_BLUR, { tDiffuse: { value: null }, direction: { value: new T.Vector2(1, 1) } });
    const composite = material(FRAG_COMPOSITE, {
      tScene: { value: null }, tBloom: { value: null }, time: { value: 0 },
      exposure: { value: options.exposure }, bloom: { value: options.bloom },
      vignette: { value: options.vignette }, grain: { value: options.grain },
      saturation: { value: options.saturation }, contrast: { value: options.contrast }
    });
    geometry = new T.PlaneGeometry(2, 2);
    const quad = new T.Mesh(geometry, composite);
    quad.frustumCulled = false;
    const quadScene = new T.Scene();
    quadScene.add(quad);
    const quadCamera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    build();

    function drawingSize() {
      const size = renderer.getDrawingBufferSize ? renderer.getDrawingBufferSize(new T.Vector2()) : null;
      if (size && size.x > 0 && size.y > 0) return size;
      return new T.Vector2(renderer.domElement ? renderer.domElement.width : 1, renderer.domElement ? renderer.domElement.height : 1);
    }
    function setSize() {
      const size = drawingSize();
      const w = Math.max(1, Math.round(size.x)), h = Math.max(1, Math.round(size.y));
      if (w !== width || h !== height) {
        width = w; height = h; build();
      }
      if (sceneRT) {
        bright.uniforms.texel.value.set(1 / width, 1 / height);
        blur.uniforms.direction.value.set(1 / Math.max(1, Math.round(width * options.bloomScale)), 0);
      }
    }
    function pass(material, texture, targetRT) {
      quad.material = material;
      if (texture && material.uniforms.tDiffuse) material.uniforms.tDiffuse.value = texture;
      renderer.setRenderTarget(targetRT);
      renderer.render(quadScene, quadCamera);
    }
    function render(scene, camera, overlay, time) {
      if (!enabled) {
        renderer.setRenderTarget(null);
        renderer.autoClear = true;
        renderer.render(scene, camera);
        if (overlay) overlay();
        return;
      }
      if (!sceneRT) build();
      const previousAuto = renderer.autoClear;
      renderer.autoClear = true;
      // Main scene and optional overlay both go into the linear HDR target,
      // so the viewmodel shares bloom, tonemapping, grade, vignette and grain.
      renderer.setRenderTarget(sceneRT);
      renderer.render(scene, camera);
      if (overlay) overlay();
      // Bloom extraction at half resolution, then separable blur.
      bright.uniforms.threshold.value = options.threshold;
      bright.uniforms.knee.value = options.knee;
      pass(bright, sceneRT.texture, bloomA);
      blur.uniforms.direction.value.set(1 / Math.max(1, Math.round(width * options.bloomScale)), 0);
      pass(blur, bloomA.texture, bloomB);
      blur.uniforms.direction.value.set(0, 1 / Math.max(1, Math.round(height * options.bloomScale)));
      pass(blur, bloomB.texture, bloomA);
      // Composite to the screen.
      composite.uniforms.tScene.value = sceneRT.texture;
      composite.uniforms.tBloom.value = bloomA.texture;
      composite.uniforms.time.value = Number.isFinite(time) ? time : 0;
      composite.uniforms.exposure.value = options.exposure;
      composite.uniforms.bloom.value = options.bloom;
      composite.uniforms.vignette.value = options.vignette;
      composite.uniforms.grain.value = options.grain;
      composite.uniforms.saturation.value = options.saturation;
      composite.uniforms.contrast.value = options.contrast;
      quad.material = composite;
      renderer.setRenderTarget(null);
      renderer.render(quadScene, quadCamera);
      renderer.autoClear = previousAuto;
    }
    function setQuality(value) { enabled = value !== 'low' && value !== false; }
    function setOption(name, value) {
      if (!(name in options)) return;
      const rebuild = (name === 'msaa' || name === 'bloomScale') && options[name] !== value;
      options[name] = value;
      if (rebuild) build();
    }
    function dispose() {
      disposeTargets();
      for (const mat of materials) mat.dispose();
      if (geometry) geometry.dispose();
      materials = []; geometry = null; sceneRT = bloomA = bloomB = null;
    }
    setSize();
    return {
      isBWPost: true, render, setSize, setQuality, setOption, dispose,
      options,
      get enabled() { return enabled; },
      set enabled(value) { enabled = !!value; }
    };
  }

  root.BWPost = { supported, create };
})(typeof globalThis !== 'undefined' ? globalThis : this);

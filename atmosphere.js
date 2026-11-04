// A lightweight WebGL atmosphere over the low-poly canvas.
// If WebGL is unavailable, scene.js retains its Canvas lighting fallback.
window.createAtmosphere = function (canvas) {
  const gl = canvas.getContext('webgl', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    powerPreference: 'low-power',
  });
  if (!gl) return null;
  const vertex = `attribute vec2 position;
    void main(){gl_Position=vec4(position,0.0,1.0);}`;
  const fragment = `#ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    uniform vec2 resolution;
    uniform vec2 viewport;
    uniform float time;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
    }
    float fbm(vec2 p){
      float v=0.0,a=0.5;
      for(int i=0;i<4;i++){v+=a*noise(p);p=mat2(.8,-.6,.6,.8)*p*2.03+3.1;a*=.5;}
      return v;
    }
    void main(){
      // Match the scene's cover transform so light stays attached to the moon.
      vec2 pixel=vec2(gl_FragCoord.x,resolution.y-gl_FragCoord.y)/resolution*viewport;
      float scale=max(viewport.x/1600.0,viewport.y/1000.0);
      vec2 offset=(viewport-vec2(1600.0,1000.0)*scale)*vec2(.68,.45);
      vec2 p=(pixel-offset)/scale/1000.0;
      vec2 moon=vec2(1.176,.205);
      vec2 ray=p-moon;
      float distanceToMoon=length(ray);
      float angle=atan(ray.x,max(ray.y,.025));
      // Low-frequency cloud cover: broad light, with no narrow angular stripes.
      float clouds=fbm(vec2(angle*2.0+time*.004,1.2+time*.003));
      // GLSL pow is undefined for negative bases, including a square on some GPUs.
      float angularDistance=(angle+.18)/.88;
      float direction=exp(-angularDistance*angularDistance);
      float reach=smoothstep(.02,.32,ray.y)*exp(-distanceToMoon*1.8);
      float light=direction*reach*(.035+clouds*.055);
      // Wide, feathered mist banks drift at different speeds through the valley.
      float mistA=fbm(p*vec2(1.5,3.0)+vec2(-time*.008,time*.002));
      float mistB=fbm(p*vec2(2.2,4.0)+vec2(time*.005+4.0,-time*.001));
      float valleyDistance=(p.y-.65)/.22;
      float valley=exp(-valleyDistance*valleyDistance);
      float fog=valley*(mistA*.045+mistB*.025);
      float halo=exp(-distanceToMoon*distanceToMoon*9.0)*.045;
      float alpha=clamp(light+fog+halo,0.0,.12);
      vec3 tint=mix(vec3(.66,.65,.88),vec3(.72,.81,1.0),exp(-distanceToMoon*2.0));
      // Match the context's alpha convention for consistent browser compositing.
      gl_FragColor=vec4(tint*alpha,alpha);
    }`;
  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }
  const vs = compile(gl.VERTEX_SHADER, vertex),
    fs = compile(gl.FRAGMENT_SHADER, fragment);
  if (!vs || !fs) return null;
  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW,
  );
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const uniforms = Object.fromEntries(
    ['resolution', 'viewport', 'time'].map((name) => [
      name,
      gl.getUniformLocation(program, name),
    ]),
  );
  let lost = false,
    lastRenderTime = -1,
    lastWidth = 0,
    lastHeight = 0;
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    lost = true;
    canvas.style.display = 'none';
  });
  return {
    render(time) {
      if (lost || gl.isContextLost()) return false;
      if (
        innerWidth === lastWidth &&
        innerHeight === lastHeight &&
        time - lastRenderTime < 1 / 30
      )
        return true;
      lastRenderTime = time;
      lastWidth = innerWidth;
      lastHeight = innerHeight;
      // Soft fog needs no full-resolution framebuffer. Bound fragment cost on large displays.
      const ratio = Math.min(1, 900 / innerWidth, 600 / innerHeight);
      const width = Math.max(1, Math.round(innerWidth * ratio)),
        height = Math.max(1, Math.round(innerHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      gl.uniform2f(uniforms.resolution, width, height);
      gl.uniform2f(uniforms.viewport, innerWidth, innerHeight);
      gl.uniform1f(uniforms.time, time);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      return true;
    },
  };
};

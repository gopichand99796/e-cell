import * as T from "three";

// One instanced draw, in camera space. Project both endpoints at different
// depths so each glint stretches along its own perspective motion vector.
export function travelPass() {
  const scene = new T.Scene(),
    lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const buffer = new T.WebGLRenderTarget(1, 1, { type: T.UnsignedByteType });
  const uniforms = {
    image: { value: buffer.texture },
    bloom: { value: 0 },
    speed: { value: 0 },
    progress: { value: 0 },
    destination: { value: new T.Vector3() },
    aspect: { value: 1 },
    impact: { value: 0 },
    reveal: { value: 0 },
    width: { value: 1 },
  };
  const surface = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: `varying vec2 vUv;
    void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `
    varying vec2 vUv;
    uniform sampler2D image;
    uniform float bloom,speed,aspect,impact,reveal,progress;
    uniform vec3 destination;
    // A narrow wake enters from below the lens and converges on the
    // projected sculpture. Only the portion behind the moving tip is lit.
    float arc(float t){
      return min(aspect,1.)*(-.32*t+.11*sin(4.6*t)*t);
    }
    void main(){
      vec2 d=vUv-.5;
      float edge=smoothstep(.19,.68,length(d));
      float r=length(d*vec2(aspect,1.));
      vec4 c=texture2D(image,vUv);
      if(speed>.01 && edge>.01){
        vec2 stepUV=d*speed*edge*.016;
        c=(c*2.+texture2D(image,vUv-stepUV)+texture2D(image,vUv-2.*stepUV))*.25;
      }
      float haze=speed*edge*.048;
      float wave=exp(-85.*abs(r-impact*.56))*sin(impact*3.14159);
      float flare=sin(reveal*3.14159)*exp(-r*r/(.008+reveal*.48));
      float light=haze+wave*.32+flare*.48;
      if(progress>0. && impact<.65){
        vec2 uv=(d-destination.xy*.5)*vec2(aspect,1.);
        float tip=1.-progress;
        float t=-uv.y/.47;
        float tail=t-tip;
        float x=uv.x-arc(t);
        float h=length(uv-vec2(arc(tip),-.47*tip));
        float fade=smoothstep(0.,.045,progress)*(1.-smoothstep(0.,.65,impact));
        float wake=smoothstep(-.006,.008,tail)*(1.-smoothstep(.02,.54,tail));
        float core=exp(-abs(x)*560.)*wake+exp(-h*160.);
        float strand=x-.012*sin(tail*21.-progress*9.)*smoothstep(0.,.23,tail);
        float aura=exp(-abs(x)*55.)*wake+.82*exp(-h*29.);
        // Two fine threads wind around the core and meet at its tip.
        float weave=.024*sin(tail*25.-progress*12.)*smoothstep(0.,.19,tail);
        float threads=exp(-abs(abs(x)-abs(weave))*680.)*wake;
        float glint=pow(max(0.,cos(88.*tail+progress*20.)),12.);
        c.rgb+=fade*vec3(1.,.61,.18)*threads*(.28+glint*.9);
        c.rgb+=fade*(vec3(1.,.41,.055)*(aura*.48+wake*exp(-abs(strand)*820.))
                    +vec3(1.,.82,.43)*core*3.);
        c.a=clamp(c.a+fade*(core+aura),0.,1.);
      }
      vec3 amber=vec3(1.,.48,.085);
      vec3 gold=mix(vec3(1.,.51,.105),vec3(1.,.93,.68),exp(-r*r*3.));
      c.rgb+=amber*light;
      c.a=clamp(c.a+light,0.,1.);
      gl_FragColor=mix(c,vec4(gold,1.),bloom);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    }),
  );
  scene.add(surface);
  const geometry = new T.InstancedBufferGeometry();
  const quad = new T.PlaneGeometry(1, 1);
  geometry.index = quad.index;
  geometry.setAttribute("position", quad.attributes.position);
  const seeds = new Float32Array(4 * 380);
  for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
  geometry.setAttribute("seed", new T.InstancedBufferAttribute(seeds, 4));
  const streaks = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      forceSinglePass: true,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      attribute vec4 seed;
      uniform float speed,progress,aspect,width,bloom;
      varying float opacity;
      varying vec2 cell;
      void main(){
        float angle=seed.x*6.283185;
        vec2 dir=vec2(cos(angle),sin(angle));
        float z=1.-fract(seed.y+progress*(1.3+seed.z*.65));
        float depth=.13+z;
        float radius=(.13+.65*seed.w)/depth;
        float tail=depth+(.002+.23*speed*(.18+seed.z))*(.5-position.y);
        vec2 pos=dir*(.13+.65*seed.w)/tail;
        pos+=vec2(-dir.y,dir.x)*position.x*(2.+seed.w*3.)/width;
        gl_Position=vec4(pos,0.,1.);
        cell=position.xy;
        opacity=(.45+seed.z*.75)*smoothstep(.22,.75,radius)*smoothstep(0.,.15,z)
          *(1.-smoothstep(.8,1.,z))*(speed+.25*bloom);
      }`,
      fragmentShader: `
      varying float opacity;
      varying vec2 cell;
      void main(){
        vec3 tint=mix(vec3(1.,.49,.09),vec3(1.,.96,.82),cell.y+.5);
        float a=(1.-abs(cell.x)*2.)*smoothstep(-.5,.44,cell.y);
        gl_FragColor=vec4(tint,a*opacity);
      }`,
    }),
  );
  streaks.frustumCulled = false;
  scene.add(streaks);
  const size = new T.Vector2();
  return {
    draw(
      renderer: T.WebGLRenderer,
      world: T.Scene,
      camera: T.PerspectiveCamera,
      v: { bloom: number; speed: number; travelProgress: number; impact: number; reveal: number },
      mobile: boolean,
      destination: T.Vector3,
    ) {
      renderer.getDrawingBufferSize(size);
      const factor = Math.min(1, (mobile ? 960 : 1800) / Math.max(size.x, size.y));
      buffer.setSize(Math.round(size.x * factor), Math.round(size.y * factor));
      uniforms.aspect.value = camera.aspect;
      uniforms.width.value = size.x;
      uniforms.speed.value = v.speed;
      uniforms.bloom.value = v.bloom;
      uniforms.progress.value = v.travelProgress;
      uniforms.destination.value.copy(destination).project(camera);
      uniforms.impact.value = v.impact;
      uniforms.reveal.value = v.reveal;
      geometry.instanceCount = mobile ? 155 : 380;
      renderer.setRenderTarget(buffer);
      renderer.render(world, camera);
      renderer.setRenderTarget(null);
      renderer.render(scene, lens);
    },
    dispose() {
      buffer.dispose();
      quad.dispose();
      geometry.dispose();
      surface.geometry.dispose();
      surface.material.dispose();
      streaks.material.dispose();
    },
  };
}

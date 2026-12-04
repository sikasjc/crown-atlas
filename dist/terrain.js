import { extent, heightAt, plateauAt } from './terrain-geography.js';
import { makeLandTexture, routesFor } from './terrain-illustration.js';
import { addRelief } from './terrain-relief.js';

export { heightAt, biomeAt, roadPoint } from './terrain-geography.js';

export function createTerrain(THREE,scene,sites,roads) {
  const routes=routesFor(sites,roads),texture=makeLandTexture(THREE,sites,routes);
  const geometry=new THREE.PlaneGeometry(extent.east-extent.west,extent.south-extent.north,Math.round((extent.east-extent.west)/1.15),Math.round((extent.south-extent.north)/1.15));
  geometry.rotateX(-Math.PI/2);
  // The chart is no longer centred on the origin since it grew northward.
  geometry.translate((extent.east+extent.west)/2,0,(extent.south+extent.north)/2);
  const positions=geometry.getAttribute('position'),rock=new Float32Array(positions.count);
  for(let i=0;i<positions.count;i++) {
    const x=positions.getX(i),z=positions.getZ(i);
    positions.setY(i,heightAt(x,z));
    rock[i]=plateauAt(x,z)?.rock || 0;
  }
  geometry.setAttribute('scarp',new THREE.BufferAttribute(rock,1));
  geometry.computeBoundingSphere();
  const material=new THREE.MeshBasicMaterial({map:texture});
  // The blue-green waterways retain their chart ink when snow covers the warmer land pigments.
  const snow={value:0},clock={value:0},gloom={value:0};
  material.onBeforeCompile=shader=>{
    shader.uniforms.atlasSnow=snow;shader.uniforms.atlasTime=clock;shader.uniforms.atlasGloom=gloom;
    shader.vertexShader='attribute float scarp;\nvarying vec2 atlasRock;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\natlasRock = vec2(position.y, scarp);');
    shader.fragmentShader='uniform float atlasSnow;\nuniform float atlasTime;\nuniform float atlasGloom;\nvarying vec2 atlasRock;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float strata = .5 + .5*cos(atlasRock.x*6.9 + .52*sin(vMapUv.x*321.0 + vMapUv.y*217.0));
      diffuseColor.rgb *= mix(vec3(1.), vec3(.55,.49,.47), atlasRock.y*(.47 + .45*strata));
      float landInk = smoothstep(-0.015, 0.07, sampledDiffuseColor.r - sampledDiffuseColor.b);
      float wash = sin(vMapUv.x*213.0 + sin(vMapUv.y*88.0)) * sin(vMapUv.y*173.0);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.87,.87,.79), atlasSnow * landInk * (.57 + wash*.14));
      // Chart-ink wavelets drift down the river and across the sea; they never touch the land pigments.
      vec2 league = vMapUv * vec2(${(extent.east-extent.west).toFixed(1)}, ${(extent.south-extent.north).toFixed(1)});
      float water = 1. - landInk;
      float swell = sin(league.y*2.3 + sin(league.x*.62 + atlasTime*.42)*1.7 + atlasTime*1.05);
      float broken = sin(league.x*1.37 - atlasTime*.31 + sin(league.y*.83)*2.1);
      float crest = smoothstep(.9, 1., swell) * smoothstep(.15, .85, broken);
      float trough = smoothstep(.9, 1., -swell) * smoothstep(.15, .85, -broken);
      diffuseColor.rgb += water * (crest*.085 - trough*.05);
      // Slow cloud shadows cross the whole chart and thicken under heavy weather.
      vec2 sky = league*.021 + vec2(atlasTime*.011, atlasTime*.006);
      float cloud = sin(sky.x*3.1 + sin(sky.y*2.3)*1.6) * sin(sky.y*2.7 + sin(sky.x*1.9 + 1.3)*1.4);
      cloud += .5*sin(sky.x*6.3 + 2.1)*sin(sky.y*5.4 + sin(sky.x*4.)*.8);
      diffuseColor.rgb *= 1. - smoothstep(.25, 1.1, cloud) * (.07 + .09*atlasGloom);
    `);
  };
  const ground=new THREE.Mesh(geometry,material);
  ground.name='王国地表';
  const group=new THREE.Group();group.add(ground);
  const changeSeason=addRelief(THREE,group,sites,routes,texture);
  scene.add(group);
  let lastSeason='春季',lastWeather='晴天';
  const shade=new THREE.Color(),light=new THREE.Color();
  function update(season='春季',weather='晴天',time=0) {
    clock.value=time;
    changeSeason.sway(time,weather==='雷电'||weather==='暴雨'?1:weather==='晴天'?.3:.55);
    if(season===lastSeason && weather===lastWeather)return;
    if(season!==lastSeason)changeSeason(season);
    const colors={'春季':'#ffffff','夏季':'#f7ffed','秋季':'#ffead2','冬季':'#ffffff'};
    shade.set(colors[season]||'#ffffff');
    light.set(weather==='晴天'?'#ffffff':weather==='雷电'?'#ccd4dd':weather==='暴雨'?'#d5dee1':'#e9e9e4');
    material.color.copy(shade).multiply(light);
    snow.value=season==='冬季'?1:0;gloom.value=weather==='晴天'?0:weather==='阴天'||weather==='细雨'?.6:1;
    lastSeason=season;lastWeather=weather;
  }
  return {ground,update};
}

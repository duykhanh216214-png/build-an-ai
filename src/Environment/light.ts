import * as T from "three";
const loader = new T.TextureLoader();
const maps = new Map<string, T.Texture>();
// UV0 is deliberately read before the repeat transform of the tiled PBR maps.
export function baked(base: T.Material, name: string, kind = "flat") {
  const m = base.clone() as T.MeshStandardMaterial;
  if (!maps.has(name))
    maps.set(name, loader.load("./surfaces/light-" + name + ".webp"));
  m.customProgramCacheKey = () => "workshop02/" + kind;
  m.onBeforeCompile = (s) => {
    s.uniforms.contact = { value: maps.get(name) };
    s.vertexShader =
      "varying vec2 roomUV; varying vec3 roomPos;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n roomUV=uv; roomPos=(modelMatrix*vec4(position,1.)).xyz;",
      );
    s.fragmentShader =
      "uniform sampler2D contact; varying vec2 roomUV; varying vec3 roomPos;\n" +
      s.fragmentShader;
    if (kind === "wall")
      s.fragmentShader = s.fragmentShader.replace(
        "#include <map_fragment>",
        `#include <map_fragment>
 float luma=dot(diffuseColor.rgb,vec3(.32,.59,.09));
 float paintWork=smoothstep(.014,.092,luma+.024*sin(roomPos.y*1100.));
 // Leave exposed brick on the side walls. The edge follows the mortar and chips in the albedo.
 float band=smoothstep(2.06,2.21,roomPos.y+.57*(luma-.16));
 if(abs(roomPos.x)>3.999)paintWork*=1.-.96*band;
 if(roomPos.y>3.09)paintWork*=.06;

 vec3 ivory=vec3(.81,.78,.7)*(.29+2.75*luma);
 vec3 coat=roomPos.y>1.56?ivory:vec3(.054,.24,.273)*(.41+2.4*luma);
 if(abs(roomPos.y-1.535)<.051||abs(roomPos.y-1.66)<.014)coat=vec3(.98,.27,.038);
 if(roomPos.y<3.25)diffuseColor.rgb=mix(diffuseColor.rgb,coat,.91*paintWork);
 `,
      );
    if (kind === "floor") {
      s.fragmentShader = s.fragmentShader.replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
        // Polishing by traffic, with a slower spatial scale than the normal tile.
        float mottling=texture2D(roughnessMap,roomUV*.81+.1).g;
        float lane=1.-smoothstep(.07,.48,abs(abs(roomPos.x)-1.36));
        roughnessFactor=clamp(roughnessFactor+.39*(mottling-.62)-.12*lane,.23,.94);
      `,
      );
    }
    const reflect =
      kind === "floor"
        ? `
 // Intersect the reflected eye ray with the mullioned west window and three ceiling fixtures.
 vec3 wr=reflect(normalize(roomPos-cameraPosition),inverseTransformDirection(normal,viewMatrix));
 vec3 win=roomPos+wr*(-4.-roomPos.x)/min(-.001,wr.x);
 float weight=smoothstep(.0,.35,-wr.x)*(1.-smoothstep(1.75,2.53,abs(win.z)))*(1.-smoothstep(.72,1.45,abs(win.y-2.16)));
 float frame=smoothstep(.0,.19,abs(fract(win.z/.54+.5)-.5));
 vec3 roof=roomPos+wr*(3.09/max(wr.y,.001));
 float spot=(1.-smoothstep(.8,1.75,abs(roof.x)))*(1.-smoothstep(.1,.62,abs(mod(roof.z+.76,2.45)-1.225)))*(1.-smoothstep(3.,4.,abs(roof.z)));
 // Muted lower paint stripe, projected across polished areas.
 float side=4.-sign(wr.x)*roomPos.x;
 vec3 lateral=roomPos+wr*side/max(abs(wr.x),.001);
 float stripe=(1.-smoothstep(.02,.28,abs(lateral.y-1.55)))*(1.-smoothstep(3.5,4.,abs(lateral.z)));
 outgoingLight+=vec3(.24,.075,.014)*stripe*pow(1.-roughnessFactor,2.);
 outgoingLight+=vec3(.62,.8,1.)*(weight*(.064+frame*.23)+.175*spot)*(1.-roughnessFactor);
 `
        : "";
    s.fragmentShader = s.fragmentShader.replace(
      "#include <opaque_fragment>",
      reflect +
        `
 float occ=texture2D(contact,roomUV).r;
 outgoingLight*=mix(vec3(.145,.16,.185),vec3(1.03),occ);
 #include <opaque_fragment>`,
    );
  };
  return m;
}

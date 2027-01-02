// Ce que « Le réseau » utilise de Three.js, et rien d'autre (npm run build:trois)
export {
  WebGLRenderer, WebGLRenderTarget, Scene, PerspectiveCamera, OrthographicCamera, Group, Mesh, Raycaster, Ray, Plane,
  BufferGeometry, BufferAttribute, InstancedBufferGeometry, InstancedBufferAttribute, BoxGeometry, CylinderGeometry, CircleGeometry, PlaneGeometry, RingGeometry, TorusGeometry, SphereGeometry, LatheGeometry, TubeGeometry, CatmullRomCurve3, CurvePath, LineCurve3, QuadraticBezierCurve3,
  ShaderMaterial, CanvasTexture, DataTexture, DepthTexture, DepthFormat, UnsignedIntType, DataUtils, Color, Vector2, Vector3, Vector4, Matrix3, Matrix4, Quaternion, Euler, Box3, Sphere, MathUtils,
  GLSL3, HalfFloatType, FloatType, UnsignedByteType, RGBAFormat, RedFormat, NearestFilter, LinearFilter, LinearMipmapLinearFilter, ClampToEdgeWrapping, RepeatWrapping,
  NoColorSpace, SRGBColorSpace, LinearSRGBColorSpace, NoToneMapping, NoBlending, NormalBlending, AdditiveBlending, CustomBlending, OneFactor, OneMinusSrcAlphaFactor, DoubleSide, BackSide, FrontSide, REVISION
} from 'three';
export { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

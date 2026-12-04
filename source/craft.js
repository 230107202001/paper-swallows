import * as THREE from 'three';

export function seededRandom(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let value = Math.imul(seed ^ seed >>> 15, 1 | seed);
    value ^= value + Math.imul(value ^ value >>> 7, 61 | value);
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
  };
}

function makeStock(renderer) {
  const size = 384;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const rand = seededRandom(718544);
  const cloud = context.createImageData(size, size);
  for (let i = 0; i < cloud.data.length; i += 4) {
    const x = i / 4 % size;
    const y = (i / (4 * size)) | 0;
    const fleck = 248 + 2.2 * Math.sin(x * .16 + Math.sin(y * .10)) + 2.1 * Math.sin(y * .10 + x * .13) + (rand() - .5) * 8;
    cloud.data.set([fleck, fleck, fleck - 1, 255], i);
  }
  context.putImageData(cloud, 0, 0);
  context.lineCap = 'round';
  for (let i = 0; i < 6000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const length = 1 + rand() * 6.6;
    const angle = -1 + (rand() - .5) * 2.8;
    context.strokeStyle = i % 4 === 0 ? 'rgba(255,255,250,.34)' : 'rgba(130,118,105,.17)';
    context.lineWidth = .35 + rand() * .66;
    context.beginPath();
    context.moveTo(x, y);
    context.quadraticCurveTo(x + length * .39, y + (rand() - .5) * 1.1, x + Math.cos(angle) * length, y + Math.sin(angle) * length);
    context.stroke();
  }
  const norm = document.createElement('canvas');
  norm.width = norm.height = size;
  const nctx = norm.getContext('2d');
  const heights = context.getImageData(0, 0, size, size).data;
  const normals = nctx.createImageData(size, size);
  const valueAt = (x, y) => heights[((y + size) % size * size + (x + size) % size) * 4];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (valueAt(x - 1, y) - valueAt(x + 1, y)) / 45;
      const dy = (valueAt(x, y + 1) - valueAt(x, y - 1)) / 45;
      const inv = 1 / Math.hypot(dx, dy, 1);
      normals.data.set([128 + dx * inv * 127, 128 + dy * inv * 127, 128 + inv * 127, 255], (y * size + x) * 4);
    }
  }
  nctx.putImageData(normals, 0, 0);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const normalMap = new THREE.CanvasTexture(norm);
  for (const texture of [map, normalMap]) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  }
  return { map, normalMap };
}

export function polygon(points) {
  const shape = new THREE.Shape();
  for (const [index, [x, y]] of points.entries()) {
    if (index === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

export function createCraft(renderer) {
  const stock = makeStock(renderer);
  const mats = new Map();
  const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
  function mat(color, options = {}) {
    const key = color + ':' + JSON.stringify(options);
    if (!mats.has(key)) {
      mats.set(key, new THREE.MeshStandardMaterial({
        color,
        roughness: .91,
        metalness: 0,
        map: stock.map,
        normalMap: stock.normalMap,
        normalScale: new THREE.Vector2(.27, .27),
        ...options,
      }));
    }
    return mats.get(key);
  }
  function add(parent, geometry, color, x = 0, y = 0, z = 0, cast = true) {
    const mesh = new THREE.Mesh(geometry, typeof color === 'string' || typeof color === 'number' ? mat(color) : color);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function group(parent, x = 0, y = 0, z = 0) {
    const result = new THREE.Group();
    result.position.set(x, y, z);
    parent.add(result);
    return result;
  }
  function box(parent, w, h, d, x, y, z, color, cast = true) {
    const result = add(parent, boxGeometry, color, x, y, z, cast);
    result.scale.set(w, h, d);
    return result;
  }
  function prism(parent, points, depth, color, cut = color, cast = true) {
    const geo = new THREE.ExtrudeGeometry(polygon(points), { depth, bevelEnabled: false });
    geo.translate(0, 0, -depth / 2);
    return add(parent, geo, [mat(color), mat(cut)], 0, 0, 0, cast);
  }
  return { mat, add, group, box, prism, paper: stock };
}

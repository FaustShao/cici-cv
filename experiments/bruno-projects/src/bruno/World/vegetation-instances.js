import { InstancedMesh } from 'three/webgpu'

// Three emits the matrix buffer length in both the color and shadow shaders.
// Use matching capacities across the two exhibits while drawing the exact instance count.
export function vegetationInstances(geometry, material, count) {
    const capacity = Math.max(1, Math.ceil(count / 128)) * 128
    const mesh = new InstancedMesh(geometry, material, capacity)
    mesh.count = count
    return mesh
}

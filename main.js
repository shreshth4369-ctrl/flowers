const canvas = document.getElementById("canvas");
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));

const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-1,1,1,-1,0,1);
const geometry = new THREE.PlaneGeometry(2,2);

const rt1 = new THREE.WebGLRenderTarget(innerWidth, innerHeight);
const rt2 = new THREE.WebGLRenderTarget(innerWidth, innerHeight);

renderer.setRenderTarget(rt1);
renderer.clear();
renderer.setRenderTarget(rt2);
renderer.clear();
renderer.setRenderTarget(null);

const uniforms = {
    u_ratio: { value: innerWidth / innerHeight },
    u_clean: { value: 1 },
    u_texture: { value: rt1.texture },
    u_flower_count: { value: 0 },
    u_flower_pos: { value: Array.from({length:64}, ()=> new THREE.Vector2(0.5,0.5)) },
    u_flower_rand: { value: Array.from({length:64}, ()=> new THREE.Vector2(0,0)) },
    u_flower_age: { value: new Float32Array(64) }
};

const material = new THREE.ShaderMaterial({
    vertexShader: vertexShader.textContent,
    fragmentShader: fragmentShader.textContent,
    uniforms
});

const quad = new THREE.Mesh(geometry, material);
scene.add(quad);

let write = rt2, read = rt1;

// manage flowers on CPU so they persist
const flowers = [];
const MAX_FLOWERS = 64;

// click
window.addEventListener("click", e=>{
    const r = canvas.getBoundingClientRect();
    const pos = new THREE.Vector2((e.clientX-r.left)/r.width, 1-(e.clientY-r.top)/r.height);
    const rand = new THREE.Vector2(Math.random(), Math.random());
    // push new flower
    flowers.push({ pos, rand, age: 0 });
    if (flowers.length > MAX_FLOWERS) flowers.shift();
    // copy into uniforms arrays
    uniforms.u_flower_count.value = flowers.length;
    for (let i = 0; i < flowers.length; i++) {
        uniforms.u_flower_pos.value[i] = flowers[i].pos;
        uniforms.u_flower_rand.value[i] = flowers[i].rand;
        uniforms.u_flower_age.value[i] = flowers[i].age;
    }
});

// clean
document.querySelector(".clean-btn").onclick = ()=>{
    uniforms.u_clean.value = 0;
    setTimeout(()=>uniforms.u_clean.value=1,50);
};

// loop
function animate(){
    requestAnimationFrame(animate);
    // advance flower ages
    for (let i = 0; i < flowers.length; i++) {
        flowers[i].age = Math.min(flowers[i].age + 0.02, 1);
        uniforms.u_flower_age.value[i] = flowers[i].age;
    }

    uniforms.u_texture.value = read.texture;
    renderer.setRenderTarget(write);
    renderer.render(scene,camera);
    renderer.setRenderTarget(null);
    renderer.render(scene,camera);

    [read,write] = [write,read];
}
animate();
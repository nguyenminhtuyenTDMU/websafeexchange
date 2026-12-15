// Cảnh 3D trang giới thiệu: một két kính (ví Safe) đi qua bốn bước bàn giao.
// 0 Tạo giao dịch: ví còn module lạ và guard, chìa của người bán quay quanh két.
// 1 Chuẩn bị ví: cửa hậu bị gỡ, hợp đồng ký quỹ gắn vào làm module duy nhất.
// 2 Nạp tiền: tiền người mua nằm trong hợp đồng, két đóng băng (khóa nonce).
// 3 Hoàn tất: chìa người bán rời đi, chìa người mua cắm vào, hợp đồng tự gỡ, két sáng xanh.
import { useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Float, Html, Lightformer, MeshTransmissionMaterial, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { CircleCheck, TriangleAlert } from "lucide-react";

export type Stage = 0 | 1 | 2 | 3;

const RIM = ["#64748b", "#d97706", "#0ea5e9", "#16a34a"];
const CORE = ["#e11d48", "#f59e0b", "#38bdf8", "#22c55e"];
const damp = THREE.MathUtils.damp;
// Canvas trong suốt: kính cần một nền sáng để khúc xạ, nếu không sẽ thành khối tối
const GLASS_BG = new THREE.Color("#f1f6ff");

type Target = { pos: [number, number, number]; scale: number; opacity: number };

/** Đưa một nhóm tới vị trí, tỉ lệ và độ mờ đích một cách mượt; độ mờ áp cho mọi vật liệu bên trong. */
function useTween(get: () => Target, still: boolean) {
  const ref = useRef<THREE.Group>(null);
  const opacity = useRef(get().opacity);
  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    const t = get();
    const k = still ? 1e3 : 3.2;
    g.position.set(damp(g.position.x, t.pos[0], k, dt), damp(g.position.y, t.pos[1], k, dt), damp(g.position.z, t.pos[2], k, dt));
    const s = damp(g.scale.x, t.scale, k, dt);
    g.scale.setScalar(Math.max(s, 0.0001));
    opacity.current = damp(opacity.current, t.opacity, k, dt);
    g.visible = opacity.current > 0.02;
    g.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | undefined;
      if (m && "opacity" in m) { m.transparent = true; m.opacity = opacity.current * ((m.userData.base as number) ?? 1); }
    });
  });
  return ref;
}

function Key({ color }: { color: string }) {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color, metalness: 0.75, roughness: 0.25 }), [color]);
  return (
    <group rotation={[0, 0, Math.PI / 2]}>
      <mesh material={mat} position={[0, 0.42, 0]}><torusGeometry args={[0.17, 0.055, 16, 40]} /></mesh>
      <mesh material={mat}><cylinderGeometry args={[0.038, 0.038, 0.66, 16]} /></mesh>
      <mesh material={mat} position={[0.07, -0.22, 0]}><boxGeometry args={[0.1, 0.06, 0.05]} /></mesh>
      <mesh material={mat} position={[0.06, -0.31, 0]}><boxGeometry args={[0.08, 0.05, 0.05]} /></mesh>
    </group>
  );
}

function Tag({ children, tone = "neutral", show = true, stamp = false }: { children: React.ReactNode; tone?: "neutral" | "bad" | "good" | "blue"; show?: boolean; stamp?: boolean }) {
  return (
    <Html center zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
      <span className={`vault-tag vault-tag--${tone}${stamp ? " vault-tag--stamp" : ""}`} style={{ opacity: show ? 1 : 0 }}>{children}</span>
    </Html>
  );
}

function Vault({ stage, still }: { stage: Stage; still: boolean }) {
  const root = useRef<THREE.Group>(null);
  const orbit = useRef<THREE.Group>(null);
  const dial = useRef<THREE.Group>(null);
  const shell = useRef<THREE.Group>(null);
  const rimMat = useMemo(() => new THREE.MeshBasicMaterial({ color: RIM[0], transparent: true, opacity: 0.45, side: THREE.BackSide, depthWrite: false }), []);
  const coreMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: CORE[0], emissiveIntensity: 1.4, roughness: 0.2, metalness: 0.1, flatShading: true }), []);
  const frostMat = useMemo(() => { const m = new THREE.MeshBasicMaterial({ color: "#bae6fd", transparent: true, opacity: 0, depthWrite: false }); return m; }, []);
  const light = useRef<THREE.PointLight>(null);
  const tmp = useMemo(() => new THREE.Color(), []);

  const guard = useTween(() => ({ pos: [0, 0, 0], scale: stage === 0 ? 1 : 0.6, opacity: stage === 0 ? 1 : 0 }), still);
  const foreign = useTween(() => (stage === 0 ? { pos: [1.36, 0.55, 0.3], scale: 1, opacity: 1 } : { pos: [3.4, 1.6, -0.6], scale: 0.4, opacity: 0 }), still);
  const escrow = useTween(() => (stage === 1 || stage === 2 ? { pos: [0, 1.48, 0], scale: 1, opacity: 1 } : stage === 0 ? { pos: [0, 3.2, 0], scale: 0.8, opacity: 0 } : { pos: [0, 3.1, 0], scale: 0.8, opacity: 0 }), still);
  const coin = useTween(() => (stage === 2 ? { pos: [0, 1.86, 0], scale: 1, opacity: 1 } : stage === 3 ? { pos: [-3.3, 1.2, 0.4], scale: 0.6, opacity: 0 } : { pos: [2.6, 2.6, 0.6], scale: 0.6, opacity: 0 }), still);
  const sellerKeys = useTween(() => ({ pos: stage === 3 ? [-3.6, -0.4, 0] : [0, 0, 0], scale: 1, opacity: stage === 3 ? 0 : 1 }), still);
  const buyerKey = useTween(() => (stage === 3 ? { pos: [0, -0.02, 1.62], scale: 1, opacity: 1 } : { pos: [2.2, -1.0, 0.7], scale: 0.9, opacity: stage === 2 ? 1 : 0.55 }), still);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    if (root.current && !still) root.current.rotation.y = Math.sin(t * 0.25) * 0.32 - 0.18;
    if (orbit.current && !still) orbit.current.rotation.y += dt * 0.6;
    if (dial.current) dial.current.rotation.z = damp(dial.current.rotation.z, stage >= 2 ? Math.PI * 1.5 : 0, 2.4, dt);
    if (shell.current && !still) shell.current.rotation.x = Math.sin(t * 0.6) * 0.04;
    tmp.set(RIM[stage]); rimMat.color.lerp(tmp, Math.min(1, dt * 3));
    tmp.set(CORE[stage]); coreMat.emissive.lerp(tmp, Math.min(1, dt * 3));
    if (light.current) light.current.color.copy(coreMat.emissive);
    frostMat.opacity = damp(frostMat.opacity, stage === 2 ? 0.22 : 0, 3, dt);
  });

  return (
    <group ref={root} rotation={[0.12, -0.18, 0]}>
      <Float speed={still ? 0 : 1.2} rotationIntensity={0} floatIntensity={still ? 0 : 0.35}>
        {/* két kính */}
        <group ref={shell}>
          <RoundedBox args={[2.3, 2.3, 2.3]} radius={0.22} smoothness={6}>
            <MeshTransmissionMaterial backside samples={16} resolution={768} transmission={1} thickness={0.9} roughness={0}
              ior={1.35} chromaticAberration={0.02} anisotropy={0.2} distortion={0.08} distortionScale={0.4} temporalDistortion={0}
              color="#eef4ff" attenuationColor="#a9c8ff" attenuationDistance={3.2} background={GLASS_BG} />
          </RoundedBox>
          {/* viền két: lớp vỏ mỏng phía sau, đổi màu theo trạng thái */}
          <RoundedBox args={[2.5, 2.5, 2.5]} radius={0.3} smoothness={6} material={rimMat} />
          <mesh material={frostMat}><boxGeometry args={[2.36, 2.36, 2.36]} /></mesh>
        </group>

        {/* kết luận của két: tên trạng thái, không chỉ dựa vào màu */}
        <group position={[0, -1.62, 0.6]}>
          <Tag tone="bad" stamp show={stage === 0}><TriangleAlert size={14} aria-hidden />2 backdoors</Tag>
        </group>
        <group position={[0, -1.62, 0.6]}>
          <Tag tone="good" stamp show={stage === 3}><CircleCheck size={14} aria-hidden />CLEAN WALLET</Tag>
        </group>

        {/* lõi: trạng thái của ví */}
        <mesh material={coreMat}><icosahedronGeometry args={[0.5, 0]} /></mesh>
        <mesh rotation={[0.4, 0.3, 0]}><icosahedronGeometry args={[0.78, 1]} /><meshBasicMaterial color="#1d4ed8" wireframe transparent opacity={0.22} /></mesh>
        <pointLight ref={light} intensity={6} distance={4} decay={2} />

        {/* cửa két và núm khóa */}
        <group position={[0, 0, 1.17]}>
          <mesh><torusGeometry args={[0.62, 0.05, 20, 64]} /><meshStandardMaterial color="#f8fafc" metalness={0.9} roughness={0.18} /></mesh>
          <group ref={dial}>
            <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.11, 0.11, 0.1, 32]} /><meshStandardMaterial color="#e2e8f0" metalness={0.3} roughness={0.25} /></mesh>
            <mesh><torusGeometry args={[0.34, 0.03, 12, 48]} /><meshStandardMaterial color="#e2e8f0" metalness={0.3} roughness={0.25} /></mesh>
            {Array.from({ length: 6 }).map((_, i) => (
              <mesh key={i} rotation={[0, 0, (i * Math.PI) / 3]} position={[Math.cos((i * Math.PI) / 3) * 0.3, Math.sin((i * Math.PI) / 3) * 0.3, 0]}>
                <boxGeometry args={[0.5, 0.045, 0.045]} /><meshStandardMaterial color="#1e3a8a" metalness={0.6} roughness={0.3} />
              </mesh>
            ))}
          </group>
        </group>

        {/* guard: vòng chặn quanh két */}
        <group ref={guard}>
          <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1.9, 0.03, 12, 120]} /><meshStandardMaterial color="#e11d48" emissive="#e11d48" emissiveIntensity={0.6} depthWrite={false} /></mesh>
          <group position={[-1.6, 0.2, 0.8]}><Tag tone="bad" show={stage === 0}>Guard</Tag></group>
        </group>

        {/* module lạ: cửa hậu gắn bên hông */}
        <group ref={foreign}>
          <RoundedBox args={[0.42, 0.42, 0.42]} radius={0.06}><meshStandardMaterial color="#9f1239" metalness={0.4} roughness={0.35} /></RoundedBox>
          <group position={[-0.1, 0.45, 0]}><Tag tone="bad" show={stage === 0}>Foreign module</Tag></group>
        </group>

        {/* hợp đồng ký quỹ: module duy nhất trong lúc giao dịch */}
        <group ref={escrow}>
          <RoundedBox args={[1.0, 0.2, 1.0]} radius={0.06}><meshPhysicalMaterial color="#2563eb" metalness={0.2} roughness={0.15} clearcoat={1} transmission={0.25} /></RoundedBox>
          <group position={[-1.05, 0.02, 0]}><Tag tone="blue" show={stage === 1 || stage === 2}>Escrow contract</Tag></group>
        </group>

        {/* tiền của người mua */}
        <group ref={coin}>
          <mesh rotation={[0, 0, 0]}><octahedronGeometry args={[0.24, 0]} /><meshStandardMaterial color="#6366f1" metalness={0.7} roughness={0.2} emissive="#4338ca" emissiveIntensity={0.5} /></mesh>
          <group position={[0.75, 0.12, 0]}><Tag tone="blue" show={stage === 2}>Buyer's payment</Tag></group>
        </group>
      </Float>

      {/* chìa của người bán quay quanh két */}
      <group ref={sellerKeys}>
        <group ref={orbit}>
          <group position={[2.0, 0.55, 0]} rotation={[0, 0, 0.3]}>
            <Key color="#b45309" />
            <group position={[0.35, -0.5, 0]}><Tag show={stage !== 3}>Seller keys</Tag></group>
          </group>
          <group position={[-1.7, -0.7, 1.0]} rotation={[0, 0.6, -0.2]}><Key color="#b45309" /></group>
        </group>
      </group>

      {/* chìa của người mua */}
      <group ref={buyerKey}>
        <group rotation={[0, Math.PI / 2, 0]}><Key color="#1d4ed8" /></group>
        <group position={[0, -0.5, 0]}><Tag tone={stage === 3 ? "good" : "neutral"}>{stage === 3 ? "Buyer is the only owner" : "Buyer key"}</Tag></group>
      </group>
    </group>
  );
}

/** Màn hẹp (điện thoại): lùi máy ảnh để cả két và nhãn nằm trong khung. */
function FitCamera() {
  const { camera, size } = useThree();
  useFrame(() => {
    const aspect = size.width / size.height;
    const z = aspect < 0.9 ? 8.2 / Math.max(aspect, 0.55) * 0.9 : aspect < 1.25 ? 8.4 : 8.2;
    if (Math.abs(camera.position.z - z) > 0.01) { camera.position.z = z; camera.updateProjectionMatrix(); }
  });
  return null;
}

/** Báo cho trang biết cảnh đã vẽ xong vài khung hình đầu (shader đã biên dịch) để thay ảnh giữ chỗ. */
function Ready({ onReady }: { onReady?: () => void }) {
  const frames = useRef(0);
  useFrame(() => {
    if (frames.current < 0) return;
    if (++frames.current >= 3) { frames.current = -1; onReady?.(); }
  });
  return null;
}

/** active = false: trang chủ đang bị ẩn, ngừng vẽ nhưng giữ nguyên ngữ cảnh WebGL để quay lại hiện ngay. */
export default function VaultScene({ stage, still, active = true, onReady }: { stage: Stage; still: boolean; active?: boolean; onReady?: () => void }) {
  return (
    <Canvas dpr={[1, 1.75]} camera={{ position: [0, 0.4, 8.2], fov: 34 }} gl={{ antialias: true, alpha: true }}
      frameloop={active ? "always" : "never"} aria-hidden>
      <ambientLight intensity={0.7} />
      <directionalLight position={[4, 6, 5]} intensity={1.8} />
      <directionalLight position={[-5, -2, -4]} intensity={0.6} color="#93c5fd" />
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={3} position={[0, 4, 3]} scale={[8, 2, 1]} />
        <Lightformer form="rect" intensity={2} color="#bfdbfe" position={[-5, 0, 2]} rotation-y={Math.PI / 2} scale={[6, 3, 1]} />
        <Lightformer form="rect" intensity={2} position={[5, 1, -2]} rotation-y={-Math.PI / 2} scale={[6, 3, 1]} />
        <Lightformer form="ring" intensity={1.5} color="#e0f2fe" position={[0, 0, -6]} scale={4} />
      </Environment>
      <Ready onReady={onReady} />
      <FitCamera />
      <Vault stage={stage} still={still} />
    </Canvas>
  );
}

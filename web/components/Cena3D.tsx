"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export type Botao = {
  href: string;
  n: string;
  titulo: string;
  sub: string;
  cor: string;
  texto: string;
};

const FONTE = '"Bricolage Grotesque", system-ui, sans-serif';
const TAMANHO_CAIXA = 2.6;
const ESPESSURA_CAIXA = 0.95;
const ESCALA_AREA_RENDER = 1.2;

function criarRotulo(botao: Botao) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 768;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const textura = new THREE.CanvasTexture(canvas);
  textura.colorSpace = THREE.SRGBColorSpace;

  const desenhar = () => {
    ctx.clearRect(0, 0, 768, 768);
    ctx.strokeStyle = botao.texto;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(24, 24, 720, 720, 42);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = botao.texto;
    ctx.globalAlpha = 0.12;
    ctx.beginPath();
    ctx.roundRect(52, 48, 132, 72, 32);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = botao.texto;
    ctx.textAlign = "left";
    ctx.font = `700 42px ${FONTE}`;
    ctx.fillText(botao.n, 74, 96);
    ctx.font = "800 84px " + FONTE;
    ctx.fillText(botao.titulo, 58, 600, 650);
    ctx.font = `400 42px ${FONTE}`;
    ctx.fillText(botao.sub, 60, 666, 640);
    ctx.textAlign = "right";
    ctx.font = `600 104px ${FONTE}`;
    ctx.fillText("→", 704, 118);
    textura.needsUpdate = true;
  };

  desenhar();
  void document.fonts.ready.then(desenhar);
  return textura;
}

export default function Cena3D({ botoes }: { botoes: Botao[] }) {
  const caixa = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [semWebGL, setSemWebGL] = useState(false);

  useEffect(() => {
    const el = caixa.current;
    if (!el) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setSemWebGL(true);
      return;
    }

    const dom = renderer.domElement;
    const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    dom.style.touchAction = "pan-y";
    el.appendChild(dom);

    const cena = new THREE.Scene();
    const fov = 35;
    const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100);
    const cameraBase = new THREE.Vector3();
    const cameraTarget = new THREE.Vector3();
    const cameraLookTarget = new THREE.Vector3();
    let cameraDistance = 0;
    let cameraAzimuth = 0;
    let cameraElevation = 0;
    let arrastando = false;
    let arrastou = false;
    let ultimoX = 0;
    let ultimoY = 0;
    let ignorarCliqueAte = 0;

    cena.add(new THREE.HemisphereLight(0xc8d4ff, 0x080c16, 1.7));
    const luzPrincipal = new THREE.DirectionalLight(0xe4eaff, 2.8);
    luzPrincipal.position.set(4, 8, 6);
    luzPrincipal.castShadow = true;
    luzPrincipal.shadow.mapSize.set(1024, 1024);
    Object.assign(luzPrincipal.shadow.camera, {
      left: -10,
      right: 10,
      top: 10,
      bottom: -10,
    });
    const luzAzul = new THREE.PointLight(0x637bff, 22, 32);
    luzAzul.position.set(-8, 4, 7);
    const luzVerde = new THREE.PointLight(0x2de2c5, 15, 28);
    luzVerde.position.set(8, -3, 5);
    cena.add(luzPrincipal, luzAzul, luzVerde);

    const chao = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 60),
      new THREE.ShadowMaterial({ opacity: 0.28 }),
    );
    chao.rotation.x = -Math.PI / 2;
    chao.receiveShadow = true;
    const grade = new THREE.GridHelper(60, 60, 0x6577b7, 0x34446f);
    const matGrade = grade.material as THREE.Material;
    matGrade.transparent = true;
    matGrade.opacity = 0.2;
    cena.add(chao, grade);

    const particulas = new Float32Array(150 * 3);
    for (let i = 0; i < particulas.length; i += 3) {
      particulas[i] = (Math.random() - 0.5) * 38;
      particulas[i + 1] = (Math.random() - 0.35) * 18;
      particulas[i + 2] = -4 - Math.random() * 18;
    }
    const particulasGeo = new THREE.BufferGeometry();
    particulasGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(particulas, 3),
    );
    const particulasMat = new THREE.PointsMaterial({
      color: 0xa9b8ff,
      size: 0.055,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const poeira = new THREE.Points(particulasGeo, particulasMat);
    cena.add(poeira);

    const geo = new RoundedBoxGeometry(
      TAMANHO_CAIXA,
      TAMANHO_CAIXA,
      ESPESSURA_CAIXA,
      7,
      0.4,
    );
    const plano = new THREE.PlaneGeometry(TAMANHO_CAIXA, TAMANHO_CAIXA);
    const blocos = botoes.map((botao, i) => {
      const grupo = new THREE.Group();
      const corpo = new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({
          color: botao.cor,
          roughness: 0.26,
          metalness: 0.3,
          emissive: botao.cor,
          emissiveIntensity: 0.16,
        }),
      );
      corpo.castShadow = true;
      const textura = criarRotulo(botao);
      const rotulo = new THREE.Mesh(
        plano,
        new THREE.MeshBasicMaterial({
          map: textura,
          transparent: true,
        }),
      );
      rotulo.position.z = ESPESSURA_CAIXA / 2 + 0.002;
      grupo.add(corpo, rotulo);
      grupo.userData = { href: botao.href, i, hover: 0, x: 0, y: 0 };
      cena.add(grupo);
      return grupo;
    });

    const ajustar = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h) return;
      const margemX = (w * (ESCALA_AREA_RENDER - 1)) / 2;
      const margemY = (h * (ESCALA_AREA_RENDER - 1)) / 2;
      renderer.setSize(w * ESCALA_AREA_RENDER, h * ESCALA_AREA_RENDER);
      dom.style.position = "absolute";
      dom.style.left = `${-margemX}px`;
      dom.style.top = `${-margemY}px`;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();

      const cols = botoes.length;
      const linhas = Math.ceil(botoes.length / cols);
      const passo = TAMANHO_CAIXA + 0.3;
      blocos.forEach((grupo, i) => {
        grupo.userData.x = ((i % cols) - (cols - 1) / 2) * passo;
        grupo.userData.y =
          ((linhas - 1) / 2 - Math.floor(i / cols)) * passo;
      });
      const chaoY =
        ((linhas - 1) / 2 - (linhas - 1)) * passo -
        TAMANHO_CAIXA / 2 -
        0.35;
      chao.position.y = chaoY;
      grade.position.y = chaoY + 0.002;

      const meia = Math.tan(THREE.MathUtils.degToRad(fov / 2));
      const largura = (cols * passo) / 2 + 0.17;
      const altura = (linhas * passo) / 2 + 0.43;
      const distanciaBase = Math.max(
        largura / (meia * camera.aspect),
        altura / meia,
      );
      const distancia = (distanciaBase * 1.08 + 0.09) * ESCALA_AREA_RENDER;
      cameraBase.set(0, 1.04 * ESCALA_AREA_RENDER, distancia);
      cameraDistance = cameraBase.length();
      cameraElevation = Math.atan2(cameraBase.y, cameraBase.z);
      camera.position.copy(cameraBase);
      camera.lookAt(0, 0, 0);
    };

    const obs = new ResizeObserver(ajustar);
    obs.observe(el);
    ajustar();

    const ray = new THREE.Raycaster();
    const ponteiro = new THREE.Vector2(9, 9);
    const parallax = new THREE.Vector2();
    const achar = () => {
      ray.setFromCamera(ponteiro, camera);
      const hit = ray.intersectObjects(blocos, true)[0];
      let objeto: THREE.Object3D | null = hit ? hit.object : null;
      while (objeto && !blocos.includes(objeto as THREE.Group)) {
        objeto = objeto.parent;
      }
      return objeto as THREE.Group | null;
    };
    const sair = () => {
      ponteiro.set(9, 9);
      parallax.set(0, 0);
    };
    const mover = (event: PointerEvent) => {
      if (arrastando) {
        const deltaX = event.clientX - ultimoX;
        const deltaY = event.clientY - ultimoY;
        if (Math.abs(deltaX) + Math.abs(deltaY) > 2) arrastou = true;
        cameraAzimuth -= deltaX * 0.006;
        cameraElevation = THREE.MathUtils.clamp(
          cameraElevation + deltaY * 0.004,
          -0.12,
          0.7,
        );
        ultimoX = event.clientX;
        ultimoY = event.clientY;
      }

      const rect = dom.getBoundingClientRect();
      ponteiro.set(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1,
      );
      parallax.copy(ponteiro);
    };
    const iniciarArraste = (event: PointerEvent) => {
      if (event.button !== 0) return;
      arrastando = true;
      arrastou = false;
      ultimoX = event.clientX;
      ultimoY = event.clientY;
      dom.setPointerCapture(event.pointerId);
      mover(event);
    };
    const terminarArraste = (event: PointerEvent) => {
      if (!arrastando) return;
      arrastando = false;
      if (arrastou) ignorarCliqueAte = performance.now() + 200;
      if (dom.hasPointerCapture(event.pointerId)) {
        dom.releasePointerCapture(event.pointerId);
      }
      if (event.type === "pointercancel") sair();
    };
    const zoom = (event: WheelEvent) => {
      event.preventDefault();
      const base = cameraBase.length();
      cameraDistance = THREE.MathUtils.clamp(
        cameraDistance * Math.exp(event.deltaY * 0.001),
        base * 0.72,
        base * 1.4,
      );
    };
    const clicar = () => {
      if (performance.now() < ignorarCliqueAte) return;
      const grupo = achar();
      if (grupo) router.push(grupo.userData.href);
    };
    dom.addEventListener("pointermove", mover);
    dom.addEventListener("pointerdown", iniciarArraste);
    dom.addEventListener("pointerup", terminarArraste);
    dom.addEventListener("pointercancel", terminarArraste);
    dom.addEventListener("pointerleave", sair);
    dom.addEventListener("wheel", zoom, { passive: false });
    dom.addEventListener("click", clicar);

    const inicio = performance.now();
    let raf = 0;
    const animar = () => {
      raf = requestAnimationFrame(animar);
      const tempo = (performance.now() - inicio) / 1000;
      const sob = achar();
      const movimentoCamera = reduzir ? 0 : 1;
      const deriva = reduzir ? 0 : Math.sin(tempo * 0.22) * 0.025;
      const parallaxX = parallax.x * movimentoCamera;
      const parallaxY = parallax.y * movimentoCamera;
      cameraTarget.set(
        cameraDistance *
          Math.sin(cameraAzimuth + deriva) *
          Math.cos(cameraElevation) +
          parallaxX * 0.85,
        cameraDistance * Math.sin(cameraElevation) - parallaxY * 0.45,
        cameraDistance *
          Math.cos(cameraAzimuth + deriva) *
          Math.cos(cameraElevation),
      );
      camera.position.lerp(cameraTarget, reduzir ? 1 : 0.045);
      cameraLookTarget.set(parallaxX * 0.16, -parallaxY * 0.1, 0);
      camera.lookAt(cameraLookTarget);
      poeira.rotation.y = reduzir ? 0 : tempo * 0.012;
      poeira.rotation.x = reduzir ? 0 : Math.sin(tempo * 0.1) * 0.02;
      dom.style.cursor = arrastando ? "grabbing" : sob ? "pointer" : "grab";
      blocos.forEach((grupo, i) => {
        const dados = grupo.userData;
        const quente = grupo === sob;
        dados.hover += ((quente ? 1 : 0) - dados.hover) * 0.12;
        const flutua = reduzir ? 0 : Math.sin(tempo * 0.9 + i * 1.3) * 0.043;
        grupo.position.set(
          dados.x,
          dados.y + flutua + dados.hover * 0.104,
          dados.hover * 0.3,
        );
        grupo.scale.setScalar(1 + dados.hover * 0.06);
        grupo.rotation.x +=
          (0.15 - (quente ? ponteiro.y * 0.1 : 0) - grupo.rotation.x) * 0.1;
        grupo.rotation.y +=
          (-0.35 +
            dados.hover * 0.3 +
            (quente ? ponteiro.x * 0.1 : 0) -
            grupo.rotation.y) *
          0.1;
      });
      renderer.render(cena, camera);
    };
    animar();

    return () => {
      cancelAnimationFrame(raf);
      obs.disconnect();
      dom.removeEventListener("pointermove", mover);
      dom.removeEventListener("pointerdown", iniciarArraste);
      dom.removeEventListener("pointerup", terminarArraste);
      dom.removeEventListener("pointercancel", terminarArraste);
      dom.removeEventListener("pointerleave", sair);
      dom.removeEventListener("wheel", zoom);
      dom.removeEventListener("click", clicar);
      blocos.forEach((grupo) =>
        grupo.traverse((objeto) => {
          if (objeto instanceof THREE.Mesh) {
            const material = objeto.material as THREE.MeshBasicMaterial;
            material.map?.dispose();
            material.dispose();
          }
        }),
      );
      geo.dispose();
      plano.dispose();
      particulasGeo.dispose();
      particulasMat.dispose();
      chao.geometry.dispose();
      (chao.material as THREE.Material).dispose();
      grade.geometry.dispose();
      matGrade.dispose();
      renderer.dispose();
      dom.remove();
    };
  }, [botoes, router]);

  return (
    <>
      {!semWebGL && (
        <>
          <div
            ref={caixa}
            aria-hidden
            className="relative h-[495px] w-full overflow-visible md:h-[495px]"
          />
          <p className="mt-14 text-center text-xs text-ink/55">
            Arraste para mover a câmera · use a roda do mouse para aproximar
          </p>
        </>
      )}
      <nav
        aria-label="Páginas do portfólio"
        className={
          semWebGL
            ? "flex flex-wrap gap-4 py-8"
            : "sr-only focus-within:not-sr-only focus-within:flex focus-within:gap-4 focus-within:py-4"
        }
      >
        {botoes.map((botao) => (
          <Link
            key={botao.href}
            href={botao.href}
            className="rounded-md bg-ink px-4 py-2 font-semibold text-paper"
          >
            {botao.titulo}
          </Link>
        ))}
      </nav>
    </>
  );
}

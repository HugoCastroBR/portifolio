'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export type Botao = {
  href: string;
  n: string;
  titulo: string;
  sub: string;
  cor: string;
  texto: string;
};

const FONTE = '"Bricolage Grotesque", system-ui, sans-serif';
const TAMANHO_CAIXA = 6;
const ESPESSURA_CAIXA = 2.2;

function criarRotulo(botao: Botao) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 768;
  const ctx = canvas.getContext('2d');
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
    ctx.textAlign = 'left';
    ctx.font = `700 42px ${FONTE}`;
    ctx.fillText(botao.n, 74, 96);
    ctx.font = '800 84px ' + FONTE;
    ctx.fillText(botao.titulo, 58, 600, 650);
    ctx.font = `400 42px ${FONTE}`;
    ctx.fillText(botao.sub, 60, 666, 640);
    ctx.textAlign = 'right';
    ctx.font = `600 104px ${FONTE}`;
    ctx.fillText('→', 704, 118);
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
    const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    dom.style.touchAction = 'pan-y';
    el.appendChild(dom);

    const cena = new THREE.Scene();
    const fov = 35;
    const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100);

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
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();

      const cols = Math.min(botoes.length, 2);
      const linhas = Math.ceil(botoes.length / cols);
      const passo = TAMANHO_CAIXA + 0.7;
      blocos.forEach((grupo, i) => {
        grupo.userData.x = ((i % cols) - (cols - 1) / 2) * passo;
        grupo.userData.y =
          ((linhas - 1) / 2 - Math.floor(i / cols)) * passo +
          (i % 2 ? -0.3 : 0);
      });
      const chaoY =
        ((linhas - 1) / 2 - (linhas - 1)) * passo -
        TAMANHO_CAIXA / 2 -
        0.8;
      chao.position.y = chaoY;
      grade.position.y = chaoY + 0.002;

      const meia = Math.tan(THREE.MathUtils.degToRad(fov / 2));
      const largura = (cols * passo) / 2 + 0.4;
      const altura = (linhas * passo) / 2 + 1;
      const distanciaBase = Math.max(
        largura / (meia * camera.aspect),
        altura / meia,
      );
      const distancia =
        distanciaBase * (camera.aspect < 1 ? 1.02 : 0.9) + 0.2;
      camera.position.set(0, 2.4, distancia);
      camera.lookAt(0, 0, 0);
    };

    const obs = new ResizeObserver(ajustar);
    obs.observe(el);
    ajustar();

    const ray = new THREE.Raycaster();
    const ponteiro = new THREE.Vector2(9, 9);
    const achar = () => {
      ray.setFromCamera(ponteiro, camera);
      const hit = ray.intersectObjects(blocos, true)[0];
      let objeto: THREE.Object3D | null = hit ? hit.object : null;
      while (objeto && !blocos.includes(objeto as THREE.Group)) {
        objeto = objeto.parent;
      }
      return objeto as THREE.Group | null;
    };
    const mover = (event: PointerEvent) => {
      const rect = dom.getBoundingClientRect();
      ponteiro.set(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1,
      );
    };
    const sair = () => ponteiro.set(9, 9);
    const clicar = () => {
      const grupo = achar();
      if (grupo) router.push(grupo.userData.href);
    };
    dom.addEventListener('pointermove', mover);
    dom.addEventListener('pointerdown', mover);
    dom.addEventListener('pointerleave', sair);
    dom.addEventListener('click', clicar);

    const inicio = performance.now();
    let raf = 0;
    const animar = () => {
      raf = requestAnimationFrame(animar);
      const tempo = (performance.now() - inicio) / 1000;
      const sob = achar();
      dom.style.cursor = sob ? 'pointer' : 'default';
      blocos.forEach((grupo, i) => {
        const dados = grupo.userData;
        const quente = grupo === sob;
        dados.hover += ((quente ? 1 : 0) - dados.hover) * 0.12;
        const flutua = reduzir ? 0 : Math.sin(tempo * 0.9 + i * 1.3) * 0.1;
        grupo.position.set(
          dados.x,
          dados.y + flutua + dados.hover * 0.25,
          dados.hover * 0.7,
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
      dom.removeEventListener('pointermove', mover);
      dom.removeEventListener('pointerdown', mover);
      dom.removeEventListener('pointerleave', sair);
      dom.removeEventListener('click', clicar);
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
        <div ref={caixa} aria-hidden className="h-[1120px] w-full md:h-[1120px]" />
      )}
      <nav
        aria-label="Páginas do portfólio"
        className={
          semWebGL
            ? 'flex flex-wrap gap-4 py-8'
            : 'sr-only focus-within:not-sr-only focus-within:flex focus-within:gap-4 focus-within:py-4'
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

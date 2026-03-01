"use client";

import { useRef, useState, useEffect, useCallback } from "react";
import { motion, useScroll, useTransform, useVelocity, useSpring, useMotionTemplate, AnimatePresence } from "framer-motion";
import { Ghost, Scale, Activity, Terminal, X, Volume2, VolumeX } from "lucide-react";
import Image from "next/image";
import AnimatedText from "../components/AnimatedText";
import SpectralGhost from "../components/SpectralGhost";

// Reusable audio context for clicks
let clickCtx: AudioContext | null = null;
export function playSovietClick() {
  if (typeof window === "undefined") return;
  if (!clickCtx) {
    clickCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (clickCtx.state === "suspended") clickCtx.resume();

  const time = clickCtx.currentTime;

  const osc = clickCtx.createOscillator();
  const gain = clickCtx.createGain();
  const filter = clickCtx.createBiquadFilter();

  // Low heavy clunk
  osc.type = "square";
  osc.frequency.setValueAtTime(150, time);
  osc.frequency.exponentialRampToValueAtTime(40, time + 0.08);

  filter.type = "lowpass";
  filter.frequency.setValueAtTime(1000, time);
  filter.frequency.exponentialRampToValueAtTime(100, time + 0.08);

  gain.gain.setValueAtTime(0.3, time);
  gain.gain.exponentialRampToValueAtTime(0.01, time + 0.08);

  osc.connect(filter).connect(gain).connect(clickCtx.destination);
  osc.start(time);
  osc.stop(time + 0.1);

  // Mechanical scratch/friction
  const bufferSize = clickCtx.sampleRate * 0.05;
  const noiseBuffer = clickCtx.createBuffer(1, bufferSize, clickCtx.sampleRate);
  const output = noiseBuffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    output[i] = Math.random() * 2 - 1;
  }
  const noise = clickCtx.createBufferSource();
  noise.buffer = noiseBuffer;

  const noiseFilter = clickCtx.createBiquadFilter();
  noiseFilter.type = "highpass";
  noiseFilter.frequency.value = 800;

  const noiseGain = clickCtx.createGain();
  noiseGain.gain.setValueAtTime(0.15, time);
  noiseGain.gain.exponentialRampToValueAtTime(0.01, time + 0.05);

  noise.connect(noiseFilter).connect(noiseGain).connect(clickCtx.destination);
  noise.start(time);
}

// Reusable audio context for FREE ME detonation
let bombCtx: AudioContext | null = null;
export function playBombBlast() {
  if (typeof window === "undefined") return;
  if (!bombCtx || bombCtx.state === "closed") {
    bombCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (bombCtx.state === "suspended") bombCtx.resume();

  const ctx = bombCtx;
  const startAt = ctx.currentTime + 0.02;

  const master = ctx.createGain();
  master.gain.value = 0.85;
  master.connect(ctx.destination);

  // Initial crack
  const impactOsc = ctx.createOscillator();
  const impactGain = ctx.createGain();
  impactOsc.type = "square";
  impactOsc.frequency.setValueAtTime(220, startAt);
  impactOsc.frequency.exponentialRampToValueAtTime(45, startAt + 0.2);
  impactGain.gain.setValueAtTime(0.001, startAt);
  impactGain.gain.exponentialRampToValueAtTime(1.1, startAt + 0.015);
  impactGain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.22);
  impactOsc.connect(impactGain).connect(master);
  impactOsc.start(startAt);
  impactOsc.stop(startAt + 0.25);

  // Deep boom body
  const boomOsc = ctx.createOscillator();
  const boomGain = ctx.createGain();
  boomOsc.type = "triangle";
  boomOsc.frequency.setValueAtTime(130, startAt);
  boomOsc.frequency.exponentialRampToValueAtTime(28, startAt + 1.4);
  boomGain.gain.setValueAtTime(0.001, startAt);
  boomGain.gain.exponentialRampToValueAtTime(1.2, startAt + 0.05);
  boomGain.gain.exponentialRampToValueAtTime(0.001, startAt + 1.9);
  boomOsc.connect(boomGain).connect(master);
  boomOsc.start(startAt);
  boomOsc.stop(startAt + 2.0);

  // Explosion texture (noise burst + rumble)
  const noiseBufferLength = Math.floor(ctx.sampleRate * 2.6);
  const noiseBuffer = ctx.createBuffer(1, noiseBufferLength, ctx.sampleRate);
  const output = noiseBuffer.getChannelData(0);
  for (let i = 0; i < noiseBufferLength; i++) {
    output[i] = Math.random() * 2 - 1;
  }

  const burst = ctx.createBufferSource();
  burst.buffer = noiseBuffer;

  const burstBand = ctx.createBiquadFilter();
  burstBand.type = "bandpass";
  burstBand.frequency.setValueAtTime(900, startAt);
  burstBand.frequency.exponentialRampToValueAtTime(120, startAt + 1.5);

  const burstGain = ctx.createGain();
  burstGain.gain.setValueAtTime(0.001, startAt);
  burstGain.gain.exponentialRampToValueAtTime(0.95, startAt + 0.03);
  burstGain.gain.exponentialRampToValueAtTime(0.12, startAt + 0.35);
  burstGain.gain.exponentialRampToValueAtTime(0.001, startAt + 2.2);

  burst.connect(burstBand).connect(burstGain).connect(master);
  burst.start(startAt);
  burst.stop(startAt + 2.3);
}

// Web Audio API Synth for eerie drone
function EerieSound() {
  const [isPlaying, setIsPlaying] = useState(true);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscillatorsRef = useRef<OscillatorNode[]>([]);
  const gainNodeRef = useRef<GainNode | null>(null);
  const isEngineRunningRef = useRef(false);
  const shouldPlayRef = useRef(true);

  const startSound = useCallback(async () => {
    if (isEngineRunningRef.current) return true;

    if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }

    const ctx = audioCtxRef.current;
    if (ctx.state === "suspended") {
      try {
        await ctx.resume();
      } catch {
        return false;
      }
    }

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0; // start at 0 and fade in
    masterGain.connect(ctx.destination);
    gainNodeRef.current = masterGain;

    // Create a chord of low frequencies for a dark drone
    const freqs = [45, 55, 65, 82.41]; // E1, A1, C2 etc.

    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      const filter = ctx.createBiquadFilter();
      const oscGain = ctx.createGain();

      // Slightly detuned saws and triangles
      osc.type = idx % 2 === 0 ? "triangle" : "sawtooth";
      osc.frequency.value = freq;
      osc.detune.value = (Math.random() * 20) - 10;

      filter.type = "lowpass";
      filter.frequency.value = 150 + Math.random() * 200; // Muffled dark sound

      oscGain.gain.value = 0.5 / freqs.length; // Mix

      if (panner) {
        panner.pan.value = (idx % 2 === 0 ? 1 : -1) * 0.5;
        osc.connect(filter).connect(panner).connect(oscGain).connect(masterGain);
      } else {
        osc.connect(filter).connect(oscGain).connect(masterGain);
      }

      osc.start();
      oscillatorsRef.current.push(osc);
    });

    // Labyrinthine white noise for texture
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = "lowpass";
    noiseFilter.frequency.value = 400;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.02; // Very quiet background rumble
    noise.connect(noiseFilter).connect(noiseGain).connect(masterGain);
    noise.start();
    oscillatorsRef.current.push(noise as unknown as OscillatorNode); // Treat buffer source uniformly for stop()

    // Fade in slowly
    masterGain.gain.setTargetAtTime(1, ctx.currentTime, 2.0);

    isEngineRunningRef.current = true;
    setIsPlaying(true);
    return true;
  }, []);

  const stopSound = useCallback((updateState = true) => {
    if (gainNodeRef.current && audioCtxRef.current) {
      // Fade out
      gainNodeRef.current.gain.setTargetAtTime(0, audioCtxRef.current.currentTime, 0.5);
      setTimeout(() => {
        oscillatorsRef.current.forEach((osc) => {
          try {
            osc.stop();
          } catch {
            // Ignore nodes that are already stopped
          }
        });
        oscillatorsRef.current = [];
        if (audioCtxRef.current) audioCtxRef.current.suspend();
      }, 1000);
    }
    isEngineRunningRef.current = false;
    if (updateState) setIsPlaying(false);
  }, []);

  useEffect(() => {
    let removed = false;
    const unlockAndStart = () => {
      if (removed || !shouldPlayRef.current) return;
      startSound();
    };

    if (shouldPlayRef.current) startSound();
    window.addEventListener("pointerdown", unlockAndStart, { once: true });
    window.addEventListener("keydown", unlockAndStart, { once: true });

    return () => {
      removed = true;
      window.removeEventListener("pointerdown", unlockAndStart);
      window.removeEventListener("keydown", unlockAndStart);
      stopSound(false);
      // Cleanup on unmount
      if (audioCtxRef.current) {
        audioCtxRef.current.close();
      }
    };
  }, [startSound, stopSound]);

  const toggleSound = () => {
    playSovietClick();
    if (isPlaying) {
      shouldPlayRef.current = false;
      stopSound();
    } else {
      shouldPlayRef.current = true;
      setIsPlaying(true);
      startSound();
    }
  };

  return (
    <button
      onClick={toggleSound}
      className={`fixed top-4 left-4 z-[200] p-3 border-2 border-[#333] transition-colors duration-300 mix-blend-difference flex items-center justify-center ${isPlaying ? 'bg-red-900 border-red-500 text-white' : 'bg-black text-[#555] hover:border-gray-500 hover:text-white'}`}
      aria-label="Toggle Eerie Sound"
    >
      {isPlaying ? <Volume2 className="w-5 h-5 animate-pulse" /> : <VolumeX className="w-5 h-5" />}
    </button>
  );
}

function CRTPixels() {
  const [pixels, setPixels] = useState<{ id: number; x: number; y: number; size: number; delay: number; duration: number }[]>([]);

  useEffect(() => {
    const generatePixels = () => Array.from({ length: 45 }).map((_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 6 + 2,
      delay: Math.random() * 3,
      duration: Math.random() * 0.1 + 0.1,
    }));
    setPixels(generatePixels());

    // Scramble occasionally for more buggy chaos
    const interval = setInterval(() => {
      setPixels(generatePixels());
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none z-[50]">
      {pixels.map((p) => (
        <motion.div
          key={p.id}
          className="absolute bg-white/60 mix-blend-exclusion"
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: `${p.size}px`,
            height: `${p.size}px`,
          }}
          animate={{
            opacity: [0, 1, 0, 1, 0],
            x: [0, Math.random() > 0.5 ? 5 : -5, 0]
          }}
          transition={{
            duration: p.duration,
            repeat: Infinity,
            repeatDelay: p.delay,
            ease: "linear",
          }}
        />
      ))}
    </div>
  );
}

export default function Home() {
  const { scrollYProgress, scrollY } = useScroll(); // Binding scroll to the natural window now

  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, {
    damping: 50,
    stiffness: 400
  });

  const velocityAbs = useTransform(smoothVelocity, (val) => Math.min(Math.abs(val) / 2000, 1));
  const backgroundPositionX = useTransform(smoothVelocity, [-2000, 2000], ["-100%", "100%"]);
  const backgroundPositionY = useTransform(smoothVelocity, [-2000, 2000], ["100%", "-100%"]);
  const bgPos = useMotionTemplate`${backgroundPositionX} ${backgroundPositionY}`;

  const [activeImage, setActiveImage] = useState<string | null>(null);

  // Prevent background scrolling when pop-up is active
  useEffect(() => {
    if (activeImage) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }
  }, [activeImage]);

  return (
    <main className="relative w-full bg-bg text-fg font-mono selection:bg-fg selection:text-bg overflow-x-hidden">

      {/* Sound toggle button */}
      <EerieSound />

      {/* Floating mini ghost */}
      <SpectralGhost />

      {/* Moving bugged CRT pixels in front of the background */}
      <CRTPixels />

      {/* Screen-tear velocity glitch overlay */}
      <motion.div
        className="fixed inset-0 glitch-pixels z-[60] pointer-events-none"
        style={{
          opacity: velocityAbs,
          backgroundPosition: bgPos as any
        }}
      />

      <Hero scrollYProgress={scrollYProgress} />
      <BartlebyanChoice />

      <EcosystemSection
        title="ASE: The Corporate Masquerade"
        color="var(--color-ase)"
        bgClass="bg-[#021a08]"
        icon={<Ghost className="w-16 h-16 mb-4" />}
        text="Aesthetic roleplay. Mimicking signifiers of wealth and productivity while training as docile middle-managers for Western outsourcing hubs."
        imagePath="/media/infographics/ase_v3.png"
        stats={[{ label: "HUSTLE", value: "99%" }, { label: "MATERIAL PRODUCTION", value: "0" }]}
        setActiveImage={setActiveImage}
      />

      <EcosystemSection
        title="LAW: The Last True Believers"
        color="var(--color-law)"
        bgClass="bg-[#1a0202]"
        icon={<Scale className="w-16 h-16 mb-4" />}
        text="Masochistic enjoyment of Kafkaesque bureaucracy. Protecting against the terrifying reality that the Law is an empty signifier."
        imagePath="/media/infographics/law_v3.png"
        stats={[{ label: "CYNICISM", value: "INSUFFICIENT" }, { label: "MEMORIZED PAGES", value: "2,000+" }]}
        setActiveImage={setActiveImage}
      />

      <EcosystemSection
        title="MEDICINE: The Martyrdom Fantasy"
        color="var(--color-med)"
        bgClass="bg-[#021a1a]"
        icon={<Activity className="w-16 h-16 mb-4" />}
        text="Trauma as currency. Submitting to feudal sadism to buy the future right to become an untouchable, God-complex doctor."
        imagePath="/media/infographics/medicine_v3.png"
        stats={[{ label: "HUMILIATION", value: "ACCEPTED" }, { label: "EGALITARIAN FEAR", value: "MAX" }]}
        setActiveImage={setActiveImage}
      />

      <EcosystemSection
        title="POLITEHNICA: Ideological Defense"
        color="var(--color-poli)"
        bgClass="bg-[#1a0a02]"
        icon={<Terminal className="w-16 h-16 mb-4" />}
        text="Code optimization as a retreat from historical agency. Cynical distance acting as the ultimate lubricant for absolute obedience."
        imagePath="/media/infographics/poli_v3.png"
        stats={[{ label: "WORLD CRISES", value: "IGNORED" }, { label: "OBEDIENCE", value: "ABSOLUTE" }]}
        setActiveImage={setActiveImage}
      />

      <Footer />

      {/* Fullscreen Pop-un Infographic Lightbox */}
      <AnimatePresence>
        {activeImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveImage(null)}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-xl cursor-zoom-out p-4 md:p-12"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="relative w-full h-full max-w-7xl max-h-screen"
            >
              <Image
                src={activeImage}
                alt="Infographic"
                fill
                className="object-contain"
              />
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  playSovietClick();
                  setActiveImage(null);
                }}
                className="absolute top-[20px] right-[20px] p-2 bg-red-600 border border-red-800 shadow-[2px_2px_0px_rgba(0,0,0,1)] hover:translate-y-[2px] hover:translate-x-[2px] hover:shadow-none text-white hover:bg-red-500 transition-all z-50 flex items-center justify-center"
              >
                <X className="w-6 h-6" />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}

function Hero({ scrollYProgress }: { scrollYProgress: any }) {
  const yText = useTransform(scrollYProgress, [0, 0.5], [0, -100]);
  const opacityText = useTransform(scrollYProgress, [0, 0.5], [1, 0]);

  const scaleVideo = useTransform(scrollYProgress, [0, 0.5], [1, 1.05]);
  const opacityVideo = useTransform(scrollYProgress, [0, 0.5], [1, 0]);

  return (
    <section className="relative w-full min-h-screen flex flex-col items-center justify-start pt-16 pb-12 z-10 border-b-[10px] border-fg px-4">
      
      <div className="absolute right-[-50px] md:right-4 top-1/2 -translate-y-1/2 rotate-90 origin-center hidden lg:block opacity-50 z-0 pointer-events-none">
        <AnimatedText />
      </div>

      <motion.div
        style={{ y: yText, opacity: opacityText }}
        className="relative z-20 flex flex-col items-center justify-center mb-8 mix-blend-difference"
      >
        <h1 className="font-anton text-[6.5vw] leading-[0.85] tracking-tighter text-center uppercase glitch-text" data-text="THE ROMANIAN ACADEMIC SYMPTOM">
          THE ROMANIAN<br />ACADEMIC SYMPTOM
        </h1>
        <p className="mt-6 text-lg md:text-xl font-mono tracking-widest text-red-500 uppercase bg-black px-4 py-2 border border-red-500">
          A Psychoanalytic Critique
        </p>
      </motion.div>

      <motion.div
        style={{ scale: scaleVideo, opacity: opacityVideo }}
        className="relative z-10 w-full max-w-6xl aspect-video border-2 p-2 border-[#333] bg-[#111] group"
      >
        <video
          src="/media/The_Romanian_Academic_Symptom_v2.mp4"
          controls
          className="w-full h-full object-cover grayscale opacity-80 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-700"
          autoPlay
          muted
          loop
        />
        <div className="absolute top-0 right-0 p-4 font-mono text-xs text-red-600 animate-pulse pointer-events-none">
          REC // IDEOLOGY_OVERRIDE
        </div>
      </motion.div>
    </section>
  );
}

function BartlebyanChoice() {
  const [showInfographic, setShowInfographic] = useState(false);

  return (
    <>
      <section className="relative w-full min-h-[50vh] flex flex-col items-center justify-center z-10 bg-fg text-bg px-8 py-24">
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          viewport={{ margin: "-10%" }}
          className="max-w-4xl text-center"
        >
          <h2 className="font-anton text-5xl md:text-8xl mb-8 uppercase leading-none tracking-tight">
            &quot;I WOULD PREFER <span className="text-red-600 line-through">NOT TO</span>.&quot;
          </h2>
          <p className="text-xl md:text-3xl font-bold max-w-3xl mx-auto leading-relaxed border-l-8 border-bg pl-6 text-left">
            In all four ecosystems, the students fundamentally avoid the radical,{" "}
            <span
              onClick={() => setShowInfographic(true)}
              className="inline-block cursor-pointer transition-all duration-200 hover:font-mono hover:tracking-widest hover:scale-110 hover:text-red-600 hover:blur-[1px] relative z-20"
              title="Click to view The Bartlebyan Stance"
            >
              Bartlebyan
            </span>{" "}
            act of refusing. Instead, they choose to sustain the ideological loops of their respective institutions.
          </p>
        </motion.div>
      </section>

      <AnimatePresence>
        {showInfographic && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 p-4 sm:p-8 backdrop-blur-md cursor-zoom-out"
            onClick={() => setShowInfographic(false)}
          >
            <div className="relative w-full h-full max-w-[90vw] max-h-[90vh] flex items-center justify-center">
              <Image
                src="/media/Bartlebyan.png"
                alt="The Bartlebyan Stance Infographic"
                fill
                className="object-contain drop-shadow-[0_0_30px_rgba(255,255,255,0.1)]"
                priority
              />
              <button
                className="absolute top-0 right-0 p-3 bg-black/80 text-white hover:bg-white hover:text-black transition-colors rounded-full z-10 border border-[#333]"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowInfographic(false);
                }}
              >
                <X className="w-6 h-6" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function EcosystemSection({ title, color, bgClass, icon, text, imagePath, stats, setActiveImage }: any) {
  const ref = useRef(null);

  // Notice we rely on the main window scroll instead of a container
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "center center", "end start"],
  });

  // SpaceX effect: scale up to 1 and full opacity as it reaches center, then scales down and fades as it leaves
  const scale = useTransform(scrollYProgress, [0, 0.45, 0.55, 1], [0.8, 1, 1, 0.8]);
  const opacity = useTransform(scrollYProgress, [0, 0.45, 0.55, 1], [0.2, 1, 1, 0.2]);

  return (
    <section ref={ref} className={`relative w-full min-h-screen flex items-center justify-center border-b border-[#333] z-10 overflow-hidden ${bgClass} px-8 lg:px-20 py-24`}>
      {/* Background texture matching the color */}
      <div className="absolute inset-0 opacity-10 pointer-events-none z-0 flex items-center justify-center text-[40vw] font-anton overflow-hidden whitespace-nowrap" style={{ color }}>
        {title.split(':')[0]}
      </div>

      <motion.div style={{ scale, opacity }} className="w-full flex flex-col lg:flex-row items-center justify-center max-w-[1400px] mx-auto z-10 gap-12">
        <div
          className="w-full lg:w-1/3 flex flex-col justify-center border-l-4 pl-8 mb-12 lg:mb-0"
          style={{ borderColor: color }}
        >
          <div style={{ color }}>{icon}</div>
          <h3 className="font-anton text-5xl md:text-7xl uppercase leading-[0.9] mb-6" style={{ color }}>
            {title.split(':')[0]}
            <span className="block text-2xl md:text-3xl mt-2 text-fg">{title.split(':')[1]}</span>
          </h3>
          <p className="text-lg md:text-xl text-[#ccc] mb-12 leading-relaxed">
            {text}
          </p>

          <div className="grid grid-cols-2 gap-4">
            {stats.map((stat: any, i: number) => (
              <div key={i} className="border border-[#333] p-4 bg-black/50 backdrop-blur-sm">
                <div className="text-xs text-gray-500 mb-1">{stat.label}</div>
                <div className="font-anton text-2xl" style={{ color }}>{stat.value}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="w-full lg:w-2/3 lg:pl-16 relative group perspective-[1000px]">
          <div
            onClick={() => {
              playSovietClick();
              setActiveImage(imagePath);
            }}
            className="cursor-zoom-in relative w-full aspect-[4/3] sm:aspect-video border-2 bg-black overflow-hidden transition-transform duration-700 ease-out lg:group-hover:rotate-y-[-5deg] lg:group-hover:rotate-x-[5deg] group-hover:shadow-[0_0_50px_rgba(0,0,0,0.8)]"
            style={{ borderColor: color }}
          >
            <Image
              src={imagePath}
              alt={title}
              fill
              className="object-cover object-top opacity-80 group-hover:opacity-100 transition-opacity duration-500 group-hover:scale-105 pointer-events-none"
            />
            {/* Scanline effect on hover */}
            <div className="absolute inset-0 bg-[linear-gradient(rgba(0,0,0,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_4px,_3px_100%] pointer-events-none opacity-0 group-hover:opacity-100 mix-blend-overlay transition-opacity duration-500"></div>

            <div className="absolute inset-0 bg-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none flex items-center justify-center">
              <div className="w-full h-full absolute inset-0 mix-blend-color z-20" style={{ backgroundColor: color, opacity: 0.2 }}></div>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}

function Footer() {
  const [hasTriggered, setHasTriggered] = useState(false);
  const [isFlashing, setIsFlashing] = useState(false);
  const timeoutIdsRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timeoutIdsRef.current.forEach((id) => window.clearTimeout(id));
      timeoutIdsRef.current = [];
    };
  }, []);

  const queueTimeout = (callback: () => void, delay: number) => {
    const id = window.setTimeout(callback, delay);
    timeoutIdsRef.current.push(id);
  };

  const triggerFreeMe = () => {
    if (hasTriggered) return;
    setHasTriggered(true);
    playSovietClick();
    playBombBlast();

    queueTimeout(() => {
      setIsFlashing(true);
    }, 120);

    queueTimeout(() => {
      window.close();
      const fallbackId = window.setTimeout(() => {
        window.location.replace("about:blank");
      }, 140);
      timeoutIdsRef.current.push(fallbackId);
    }, 850);
  };

  return (
    <footer className="w-full min-h-[50vh] bg-black text-[#00FF41] flex flex-col items-center justify-center font-mono text-xl md:text-3xl z-10 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,255,65,0.1)_0,transparent_100%)] pointer-events-none"></div>
      <motion.div
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="flex items-center gap-4"
      >
        <span>_THE SYSTEM REMAINS CONVINCED</span>
        <motion.span
          animate={{ opacity: [1, 0] }}
          transition={{ repeat: Infinity, duration: 0.8, repeatType: "reverse", ease: "linear" }}
          className="w-4 h-8 bg-[#00FF41] inline-block"
        />
      </motion.div>

      <motion.button
        type="button"
        onClick={triggerFreeMe}
        disabled={hasTriggered}
        aria-disabled={hasTriggered}
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        whileTap={!hasTriggered ? { y: 3, x: 2 } : undefined}
        viewport={{ once: true, margin: "-5%" }}
        className={`relative z-10 mt-10 px-8 py-4 border-2 uppercase tracking-[0.2em] text-sm md:text-base font-mono shadow-[6px_6px_0px_rgba(0,0,0,1)] transition-all duration-150 ${
          hasTriggered
            ? "border-[#666] text-[#777] bg-[#121212] cursor-not-allowed shadow-none"
            : "border-[#ff4747] text-[#fff] bg-[#3a0000] hover:bg-[#5a0000] hover:border-[#ff8080] hover:shadow-[8px_8px_0px_rgba(0,0,0,1)]"
        }`}
        animate={
          hasTriggered
            ? { opacity: 0.6 }
            : {
                opacity: [1, 0.75, 1, 0.82, 1],
                textShadow: [
                  "0 0 0px rgba(255,255,255,0)",
                  "0 0 8px rgba(255,80,80,0.9)",
                  "0 0 2px rgba(255,255,255,0.5)",
                  "0 0 11px rgba(255,50,50,0.8)",
                  "0 0 0px rgba(255,255,255,0)"
                ]
              }
        }
        transition={
          hasTriggered
            ? { duration: 0.2 }
            : { duration: 1.25, repeat: Infinity, ease: "linear" }
        }
      >
        {hasTriggered ? "EXECUTED" : "FREE ME"}
      </motion.button>

      <AnimatePresence>
        {isFlashing && (
          <motion.div
            className="fixed inset-0 z-[9999] bg-white pointer-events-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 1] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.3, times: [0, 0.1, 1], ease: "linear" }}
          />
        )}
      </AnimatePresence>
    </footer>
  );
}

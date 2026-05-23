import { useEffect, useRef } from "react";

function AnimatedBackground({ variant = "hero" }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let animationId;
    let particles = [];

    const resize = () => {
      canvas.width = canvas.offsetWidth * window.devicePixelRatio;
      canvas.height = canvas.offsetHeight * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };
    resize();
    window.addEventListener("resize", resize);

    const colors = variant === "auth"
      ? ["#ff6b9d", "#c44bc4", "#6366f1", "#48dbfb", "#ff9ff3", "#f368e0"]
      : ["#ff6b9d", "#feca57", "#ff9ff3", "#48dbfb", "#ff6348", "#a29bfe", "#55efc4", "#fd79a8"];

    const emojis = ["🍦", "🍨", "🍧", "🍫", "🍓", "🥭", "🍪", "🌰", "🫐", "🥥", "🍃", "🌹"];

    // Create particles
    const w = canvas.offsetWidth;
    const h = canvas.offsetHeight;
    const count = variant === "auth" ? 25 : 35;

    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        size: Math.random() * 30 + 10,
        speedX: (Math.random() - 0.5) * 0.4,
        speedY: (Math.random() - 0.5) * 0.3 - 0.2,
        rotation: Math.random() * 360,
        rotSpeed: (Math.random() - 0.5) * 1.5,
        opacity: Math.random() * 0.15 + 0.05,
        color: colors[Math.floor(Math.random() * colors.length)],
        emoji: emojis[Math.floor(Math.random() * emojis.length)],
        type: Math.random() > 0.4 ? "orb" : "emoji",
        pulse: Math.random() * Math.PI * 2,
        pulseSpeed: Math.random() * 0.02 + 0.01
      });
    }

    const draw = () => {
      ctx.clearRect(0, 0, w, h);

      particles.forEach(p => {
        p.x += p.speedX;
        p.y += p.speedY;
        p.rotation += p.rotSpeed;
        p.pulse += p.pulseSpeed;

        // Wrap around
        if (p.x < -50) p.x = w + 50;
        if (p.x > w + 50) p.x = -50;
        if (p.y < -50) p.y = h + 50;
        if (p.y > h + 50) p.y = -50;

        const pulseFactor = 1 + Math.sin(p.pulse) * 0.2;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.globalAlpha = p.opacity * pulseFactor;

        if (p.type === "orb") {
          const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, p.size * pulseFactor);
          gradient.addColorStop(0, p.color);
          gradient.addColorStop(1, "transparent");
          ctx.fillStyle = gradient;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * pulseFactor, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.globalAlpha = p.opacity * 2.5 * pulseFactor;
          ctx.font = `${p.size * pulseFactor}px serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(p.emoji, 0, 0);
        }

        ctx.restore();
      });

      animationId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", resize);
    };
  }, [variant]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "absolute",
        top: 0, left: 0,
        width: "100%", height: "100%",
        pointerEvents: "none",
        zIndex: 0
      }}
    />
  );
}

export default AnimatedBackground;

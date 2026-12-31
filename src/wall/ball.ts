import picture from "./pictures/ball.webp";
import { FLIGHT } from "./sound";

/** A right answer: the taped ball hits the wall beside it, leaves a puff of chalk and drops to the ground. */
export function throwBall(target: Element | null) {
  if (!target || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const box = target.getBoundingClientRect();
  const x = Math.min(innerWidth - 50, Math.max(50, box.right - Math.min(60, box.width / 4) + Math.random() * 30));
  const y = Math.min(innerHeight - 90, Math.max(60, box.top + box.height / 2));
  const layer = document.createElement("div");
  layer.className = "ball-layer";
  layer.setAttribute("aria-hidden", "true");
  const ball = new Image(72, 72);
  ball.src = picture;
  const puff = document.createElement("i");
  puff.style.cssText = `left:${x}px;top:${y}px`;
  layer.append(puff, ball);
  document.body.append(layer);
  const at = (left: number, top: number, size: number, turn: number) => `translate(${left - 36}px, ${top - 36}px) scale(${size}) rotate(${turn}deg)`;
  const total = 1250;
  const hit = (FLIGHT * 1000) / total;
  puff.animate([{ opacity: 0, transform: "scale(.2)" }, { opacity: 0.95, transform: "scale(.7)", offset: 0.12 }, { opacity: 0, transform: "scale(1.7)" }], { duration: 750, delay: FLIGHT * 1000, fill: "both", easing: "ease-out" });
  ball.animate(
    [
      { transform: at(innerWidth * 0.55, innerHeight + 160, 3.4, 0), easing: "cubic-bezier(.2,.6,.5,1)" },
      { transform: at(x, y, 0.55, 300), offset: hit, easing: "cubic-bezier(.5,0,.9,.6)" },
      { transform: at(x + 26, innerHeight - 46, 0.8, 420), offset: 0.62, easing: "cubic-bezier(.2,.6,.5,1)" },
      { transform: at(x + 52, innerHeight - 100, 0.86, 520), offset: 0.78, easing: "cubic-bezier(.5,0,.8,.5)" },
      { transform: at(x + 84, innerHeight + 60, 0.98, 640) },
    ],
    { duration: total, fill: "both" },
  ).onfinish = () => layer.remove();
}

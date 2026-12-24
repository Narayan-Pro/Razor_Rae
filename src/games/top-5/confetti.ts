/** Paper in the team's colour falls over the stadium when all five are named. */
export function throwConfetti(stage: HTMLElement | null, colour: string) {
  if (!stage || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (let i = 0; i < 70; i++) {
    const paper = document.createElement("i");
    paper.className = "confetti";
    paper.style.background = [colour, "#e6b450", "#f0f4f8"][i % 3]!;
    paper.style.left = `${Math.random() * 100}%`;
    stage.append(paper);
    paper.animate(
      [
        { transform: "translateY(-2rem) rotate(0)" },
        { transform: `translate(${Math.random() * 160 - 80}px, 44rem) rotate(${Math.random() * 1400 - 700}deg)` },
      ],
      { duration: 1300 + Math.random() * 900, delay: Math.random() * 300, easing: "ease-in", fill: "both" },
    ).onfinish = () => paper.remove();
  }
}

// Puts the 3D ground behind the page. If a device cannot draw 3D, the page keeps its flat drawings.
import type { Arena, Frame, View } from "./three/arena";

let arena: Arena | undefined;

const isDay = () => document.documentElement.dataset.theme === "light";

/**
 * The part of the window that must show the title or the wicket. A page marks it with "arena-view".
 * Without a mark, the wicket stands beside the words on a wide screen, and under them on a phone.
 */
function frame(): Frame | undefined {
  // Top 5 has a ground of its own, which covers this one.
  if (document.querySelector(".match")) return undefined;
  const mark = document.querySelector(".arena-view");
  if (!mark) {
    return innerWidth > 1000
      ? { x: innerWidth * 0.76, y: innerHeight * 0.34, width: innerWidth * 0.22, height: innerHeight * 0.52 }
      : { x: 0, y: innerHeight * 0.62, width: innerWidth, height: innerHeight * 0.34 };
  }
  const box = mark.getBoundingClientRect();
  // A phone keyboard covers part of the page, so use only what is left above it.
  const view = window.visualViewport;
  const end = mark.classList.contains("arena-play") && view ? Math.min(box.bottom, view.offsetTop + view.height) : box.bottom;
  return { x: box.left, y: box.top, width: box.width, height: Math.max(90, end - box.top) };
}

export function openArena(view: View) {
  const canvas = document.createElement("canvas");
  canvas.className = "arena";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);
  import("./three/arena")
    .then(({ startArena }) => startArena(canvas, view, frame, isDay()))
    .then((made) => {
      arena = made;
      made.setDay(isDay());
      document.documentElement.classList.add("has-arena");
      new MutationObserver(() => made.setDay(isDay())).observe(document.documentElement, { attributeFilter: ["data-theme"] });
      // The graphics chip can be taken away, for example by another tab. The flat drawings take over.
      canvas.addEventListener("webglcontextlost", () => {
        document.documentElement.classList.remove("has-arena");
        arena = undefined;
        canvas.remove();
      });
    })
    .catch((error: unknown) => {
      console.warn("3D could not start", error);
      canvas.remove();
    });
}

/** The 3D ground, once it is ready. */
export const theArena = () => arena;

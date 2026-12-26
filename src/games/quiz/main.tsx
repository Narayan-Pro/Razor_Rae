import { createRoot } from "react-dom/client";
import { openArena } from "../../shared/backdrop";
import { Shell } from "../../shared/Shell";
import approved from "./questions.json";
import { Quiz } from "./Quiz";

openArena("wicket");
createRoot(document.getElementById("root")!).render(
  <Shell home="../">
    <Quiz questions={approved} />
  </Shell>,
);

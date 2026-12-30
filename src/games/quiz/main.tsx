import { createRoot } from "react-dom/client";
import { Shell } from "../../shared/Shell";
import approved from "./questions.json";
import { Quiz } from "./Quiz";

createRoot(document.getElementById("root")!).render(
  <Shell home="../">
    <Quiz questions={approved} />
  </Shell>,
);

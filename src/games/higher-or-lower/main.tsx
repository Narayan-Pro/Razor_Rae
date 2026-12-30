import { createRoot } from "react-dom/client";
import { Shell } from "../../shared/Shell";
import { HigherOrLower } from "./HigherOrLower";

createRoot(document.getElementById("root")!).render(
  <Shell home="../">
    <HigherOrLower />
  </Shell>,
);

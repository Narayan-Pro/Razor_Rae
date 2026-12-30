import { createRoot } from "react-dom/client";
import { Shell } from "../../shared/Shell";
import approved from "./headings.json";
import { Top5 } from "./Top5";

createRoot(document.getElementById("root")!).render(
  <Shell home="../">
    <Top5 headings={approved} />
  </Shell>,
);

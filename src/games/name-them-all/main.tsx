import { createRoot } from "react-dom/client";
import { Shell } from "../../shared/Shell";
import approved from "./conditions.json";
import { NameThemAll } from "./NameThemAll";

createRoot(document.getElementById("root")!).render(
  <Shell home="../">
    <NameThemAll conditions={approved} />
  </Shell>,
);
